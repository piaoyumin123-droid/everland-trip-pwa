import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { db, initDatabase, UPLOADS_DIR } from './db.ts';
import { fetchWeatherAndCity, searchPlaces } from './services.ts';
import type { MemberId } from '../src/types.ts';

initDatabase();

const app = new Hono();

// 将 base64 图片保存到 data/uploads/ 并返回访问路径
function saveBase64Image(base64Str: string, prefix: string): string | null {
  const match = base64Str.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (!match) return null;
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1].replace(/[^a-zA-Z0-9]/g, '');
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), Buffer.from(match[2], 'base64'));
  return `/uploads/${filename}`;
}

function removeUploadedFile(photoUrl?: string) {
  if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;
  const base = path.basename(photoUrl);
  if (base === 'welcome-meal.svg') return;
  const filePath = path.join(UPLOADS_DIR, base);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

function getBootstrapData() {
  const settingsRows = db
    .prepare('SELECT key, value FROM app_settings')
    .all() as Array<{ key: string; value: string }>;
  const settingsMap = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));

  const members = db
    .prepare("SELECT * FROM members ORDER BY CASE id WHEN 'me' THEN 0 ELSE 1 END")
    .all();

  const totalPokes = (
    db.prepare('SELECT COUNT(*) as cnt FROM pokes').get() as { cnt: number }
  ).cnt;
  const recentPokes = db
    .prepare('SELECT * FROM pokes ORDER BY id DESC LIMIT 5')
    .all();
  const latestPoke = recentPokes[0] ?? null;

  const mealsRaw = db
    .prepare('SELECT * FROM meal_posts ORDER BY id DESC')
    .all() as Array<Record<string, unknown>>;
  const commentsRaw = db
    .prepare('SELECT * FROM meal_comments ORDER BY id ASC')
    .all() as Array<Record<string, unknown> & { post_id: number }>;

  const commentsByPost = new Map<number, Array<Record<string, unknown>>>();
  for (const comment of commentsRaw) {
    const list = commentsByPost.get(comment.post_id) ?? [];
    list.push(comment);
    commentsByPost.set(comment.post_id, list);
  }

  const meals = mealsRaw.map((m) => ({
    ...m,
    comments: commentsByPost.get(Number(m.id)) ?? [],
  }));

  const sharedItemsRaw = db
    .prepare('SELECT * FROM shared_items ORDER BY completed ASC, id DESC')
    .all() as Array<Record<string, unknown>>;
  const sharedItems = sharedItemsRaw.map((item) => ({
    ...item,
    completed: Boolean(item.completed),
  }));

  const quotes = db
    .prepare('SELECT * FROM sweet_quotes ORDER BY id DESC')
    .all();

  const chronicles = db
    .prepare('SELECT * FROM chronicles ORDER BY event_date DESC, id DESC')
    .all();

  return {
    settings: {
      anniversary_date: settingsMap.anniversary_date || '2026-08-26',
      next_meet_date: settingsMap.next_meet_date || '2026-12-19',
      next_meet_label: settingsMap.next_meet_label || '下次见面',
    },
    members,
    pokeStats: {
      total: totalPokes,
      latest: latestPoke,
      recent: recentPokes,
    },
    meals,
    sharedItems,
    quotes,
    chronicles,
  };
}

// 1. 聚合启动接口
app.get('/api/bootstrap', (c) => {
  return c.json(getBootstrapData());
});

// 2. 更新纪念日与下次见面设置
app.patch('/api/settings', async (c) => {
  const body = (await c.req.json()) as Partial<{
    anniversary_date: string;
    next_meet_date: string;
    next_meet_label: string;
  }>;
  const upsert = db.prepare(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  if (body.anniversary_date) upsert.run('anniversary_date', body.anniversary_date);
  if (body.next_meet_date) upsert.run('next_meet_date', body.next_meet_date);
  if (typeof body.next_meet_label === 'string' && body.next_meet_label.trim()) {
    upsert.run('next_meet_label', body.next_meet_label.trim());
  }
  return c.json(getBootstrapData().settings);
});

// 3. 更新个人昵称与实时状态胶囊
app.patch('/api/members/:id/profile', async (c) => {
  const id = c.req.param('id') as MemberId;
  const body = (await c.req.json()) as Partial<{
    name: string;
    status: string;
    status_note: string;
  }>;
  const current = db.prepare('SELECT * FROM members WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!current) return c.json({ error: 'Member not found' }, 404);

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE members SET name = ?, status = ?, status_note = ?, updated_at = ? WHERE id = ?`
  ).run(
    body.name?.trim() || String(current.name),
    body.status?.trim() || String(current.status),
    typeof body.status_note === 'string' ? body.status_note.trim() : String(current.status_note),
    now,
    id
  );
  return c.json(db.prepare('SELECT * FROM members WHERE id = ?').get(id));
});

// 4. 更新位置并自动刷新 Open-Meteo 实时天气与时区
app.post('/api/members/:id/location', async (c) => {
  const id = c.req.param('id') as MemberId;
  const current = db.prepare('SELECT * FROM members WHERE id = ?').get(id) as
    | { city: string; timezone: string; lat: number; lng: number }
    | undefined;
  if (!current) return c.json({ error: 'Member not found' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as Partial<{
    lat: number;
    lng: number;
    city: string;
    timezone: string;
  }>;

  const lat = typeof body.lat === 'number' ? body.lat : current.lat;
  const lng = typeof body.lng === 'number' ? body.lng : current.lng;

  const weather = await fetchWeatherAndCity(lat, lng);
  const nextCity = body.city?.trim() || weather.city || current.city;
  const nextTimezone = body.timezone?.trim() || weather.timezone || current.timezone;
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE members
     SET city = ?, timezone = ?, lat = ?, lng = ?,
         temp = COALESCE(?, temp),
         weather_code = COALESCE(?, weather_code),
         is_day = ?,
         updated_at = ?
     WHERE id = ?`
  ).run(
    nextCity,
    nextTimezone,
    lat,
    lng,
    weather.temp,
    weather.weather_code,
    weather.is_day,
    now,
    id
  );

  return c.json(db.prepare('SELECT * FROM members WHERE id = ?').get(id));
});

// 5. 发送戳一戳
app.post('/api/pokes', async (c) => {
  const body = (await c.req.json()) as { fromId: MemberId; message?: string };
  const msg = body.message?.trim() || '想你了！';
  const now = new Date().toISOString();
  db.prepare('INSERT INTO pokes (from_id, message, created_at) VALUES (?, ?, ?)').run(
    body.fromId || 'me',
    msg,
    now
  );
  return c.json(getBootstrapData().pokeStats);
});

// 6. 地点搜索联想（高德/Photon 跨境双引擎）
app.get('/api/places/search', async (c) => {
  const q = c.req.query('q') || '';
  const latParam = c.req.query('lat');
  const lngParam = c.req.query('lng');
  const lat = latParam ? Number(latParam) : undefined;
  const lng = lngParam ? Number(lngParam) : undefined;
  const places = await searchPlaces(q, lat, lng);
  return c.json({ places });
});

// 7. 发布干饭打卡（支持 base64 JSON 图片压缩上传）
app.post('/api/meals', async (c) => {
  const body = (await c.req.json()) as {
    member_id: MemberId;
    photo_base64: string;
    caption?: string;
    place_name?: string;
    place_address?: string;
    lat?: number | null;
    lng?: number | null;
  };

  if (!body.photo_base64) {
    return c.json({ error: '请先选择一张美食照片' }, 400);
  }

  const photoUrl = saveBase64Image(body.photo_base64, 'meal');
  if (!photoUrl) {
    return c.json({ error: '不支持的图片格式' }, 400);
  }

  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO meal_posts (member_id, photo_url, caption, place_name, place_address, lat, lng, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      body.member_id || 'me',
      photoUrl,
      body.caption?.trim() || '',
      body.place_name?.trim() || '',
      body.place_address?.trim() || '',
      typeof body.lat === 'number' ? body.lat : null,
      typeof body.lng === 'number' ? body.lng : null,
      now
    );

  const created = db
    .prepare('SELECT * FROM meal_posts WHERE id = ?')
    .get(Number(res.lastInsertRowid)) as Record<string, unknown>;
  return c.json({ ...created, comments: [] }, 201);
});

app.delete('/api/meals/:id', (c) => {
  const id = Number(c.req.param('id'));
  const existing = db.prepare('SELECT photo_url FROM meal_posts WHERE id = ?').get(id) as
    | { photo_url: string }
    | undefined;
  if (existing?.photo_url?.startsWith('/uploads/')) {
    const filePath = path.join(UPLOADS_DIR, path.basename(existing.photo_url));
    if (fs.existsSync(filePath) && path.basename(filePath) !== 'welcome-meal.svg') {
      fs.unlinkSync(filePath);
    }
  }
  db.prepare('DELETE FROM meal_comments WHERE post_id = ?').run(id);
  db.prepare('DELETE FROM meal_posts WHERE id = ?').run(id);
  return c.json({ ok: true });
});

// 8. 干饭评论增删
app.post('/api/meals/:id/comments', async (c) => {
  const postId = Number(c.req.param('id'));
  const body = (await c.req.json()) as { member_id: MemberId; content: string };
  if (!body.content?.trim()) {
    return c.json({ error: '评论不能为空' }, 400);
  }
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO meal_comments (post_id, member_id, content, created_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(postId, body.member_id || 'me', body.content.trim(), now);
  const created = db
    .prepare('SELECT * FROM meal_comments WHERE id = ?')
    .get(Number(res.lastInsertRowid));
  return c.json(created, 201);
});

app.delete('/api/comments/:id', (c) => {
  const id = Number(c.req.param('id'));
  db.prepare('DELETE FROM meal_comments WHERE id = ?').run(id);
  return c.json({ ok: true });
});

// 9. 共享清单 CRUD
app.post('/api/items', async (c) => {
  const body = (await c.req.json()) as {
    category: string;
    title: string;
    note?: string;
    created_by: MemberId;
  };
  if (!body.title?.trim()) {
    return c.json({ error: '标题不能为空' }, 400);
  }
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO shared_items (category, title, note, completed, created_by, created_at)
       VALUES (?, ?, ?, 0, ?, ?)`
    )
    .run(body.category || 'wish', body.title.trim(), body.note?.trim() || '', body.created_by || 'me', now);
  const created = db
    .prepare('SELECT * FROM shared_items WHERE id = ?')
    .get(Number(res.lastInsertRowid)) as Record<string, unknown>;
  return c.json({ ...created, completed: Boolean(created.completed) }, 201);
});

app.patch('/api/items/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const body = (await c.req.json()) as Partial<{ completed: boolean; title: string; note: string }>;
  const current = db.prepare('SELECT * FROM shared_items WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!current) return c.json({ error: 'Item not found' }, 404);

  db.prepare(
    `UPDATE shared_items SET completed = ?, title = ?, note = ? WHERE id = ?`
  ).run(
    typeof body.completed === 'boolean' ? (body.completed ? 1 : 0) : Number(current.completed),
    body.title?.trim() || String(current.title),
    typeof body.note === 'string' ? body.note.trim() : String(current.note),
    id
  );
  const updated = db.prepare('SELECT * FROM shared_items WHERE id = ?').get(id) as Record<
    string,
    unknown
  >;
  return c.json({ ...updated, completed: Boolean(updated.completed) });
});

app.delete('/api/items/:id', (c) => {
  const id = Number(c.req.param('id'));
  db.prepare('DELETE FROM shared_items WHERE id = ?').run(id);
  return c.json({ ok: true });
});

// 10. 浪漫星语弹幕 CRUD
app.post('/api/quotes', async (c) => {
  const body = (await c.req.json()) as { speaker?: string; content: string };
  if (!body.content?.trim()) {
    return c.json({ error: '甜蜜对话内容不能为空' }, 400);
  }
  const now = new Date().toISOString();
  const speaker =
    body.speaker === 'me' || body.speaker === 'partner' || body.speaker === 'both'
      ? body.speaker
      : 'both';
  const res = db
    .prepare('INSERT INTO sweet_quotes (speaker, content, created_at) VALUES (?, ?, ?)')
    .run(speaker, body.content.trim(), now);
  const created = db
    .prepare('SELECT * FROM sweet_quotes WHERE id = ?')
    .get(Number(res.lastInsertRowid));
  return c.json(created, 201);
});

app.delete('/api/quotes/:id', (c) => {
  const id = Number(c.req.param('id'));
  db.prepare('DELETE FROM sweet_quotes WHERE id = ?').run(id);
  return c.json({ ok: true });
});

// 11. 披着更新日志皮的恋爱编年录 CRUD（支持照片与双方编辑）
app.post('/api/chronicles', async (c) => {
  const body = (await c.req.json()) as {
    version?: string;
    tag?: string;
    event_date?: string;
    title: string;
    content?: string;
    photo_base64?: string;
    created_by?: MemberId;
  };
  if (!body.title?.trim()) {
    return c.json({ error: '标题不能为空' }, 400);
  }
  const now = new Date().toISOString();
  const allowedTags = ['INIT', 'FEAT', 'FIX', 'MILESTONE'];
  const tag = allowedTags.includes(body.tag || '') ? body.tag! : 'FEAT';
  const version = body.version?.trim() || 'v1.0.1';
  const eventDate = body.event_date?.trim() || now.slice(0, 10);
  const photoUrl = body.photo_base64
    ? saveBase64Image(body.photo_base64, 'chronicle') || ''
    : '';

  const res = db
    .prepare(
      `INSERT INTO chronicles (version, tag, event_date, title, content, photo_url, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      version,
      tag,
      eventDate,
      body.title.trim(),
      body.content?.trim() || '',
      photoUrl,
      body.created_by || 'me',
      now
    );

  const created = db
    .prepare('SELECT * FROM chronicles WHERE id = ?')
    .get(Number(res.lastInsertRowid));
  return c.json(created, 201);
});

app.patch('/api/chronicles/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const current = db.prepare('SELECT * FROM chronicles WHERE id = ?').get(id) as
    | {
        version: string;
        tag: string;
        event_date: string;
        title: string;
        content: string;
        photo_url: string;
      }
    | undefined;
  if (!current) return c.json({ error: 'Chronicle not found' }, 404);

  const body = (await c.req.json()) as Partial<{
    version: string;
    tag: string;
    event_date: string;
    title: string;
    content: string;
    photo_base64: string;
    remove_photo: boolean;
  }>;

  const allowedTags = ['INIT', 'FEAT', 'FIX', 'MILESTONE'];
  const nextTag = body.tag && allowedTags.includes(body.tag) ? body.tag : current.tag;
  let nextPhotoUrl = current.photo_url || '';

  if (body.remove_photo) {
    removeUploadedFile(current.photo_url);
    nextPhotoUrl = '';
  } else if (body.photo_base64) {
    const saved = saveBase64Image(body.photo_base64, 'chronicle');
    if (saved) {
      removeUploadedFile(current.photo_url);
      nextPhotoUrl = saved;
    }
  }

  db.prepare(
    `UPDATE chronicles
     SET version = ?, tag = ?, event_date = ?, title = ?, content = ?, photo_url = ?
     WHERE id = ?`
  ).run(
    body.version?.trim() || current.version,
    nextTag,
    body.event_date?.trim() || current.event_date,
    body.title?.trim() || current.title,
    typeof body.content === 'string' ? body.content.trim() : current.content,
    nextPhotoUrl,
    id
  );

  return c.json(db.prepare('SELECT * FROM chronicles WHERE id = ?').get(id));
});

app.delete('/api/chronicles/:id', (c) => {
  const id = Number(c.req.param('id'));
  const existing = db.prepare('SELECT photo_url FROM chronicles WHERE id = ?').get(id) as
    | { photo_url?: string }
    | undefined;
  removeUploadedFile(existing?.photo_url);
  db.prepare('DELETE FROM chronicles WHERE id = ?').run(id);
  return c.json({ ok: true });
});

// 静态上传图片服务
app.use(
  '/uploads/*',
  serveStatic({
    root: './data',
  })
);

// 生产环境静态资源与 SPA 回退
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use('/*', serveStatic({ root: './dist' }));
  app.get('*', (c) => {
    const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
    return c.html(html);
  });
}

const port = Number(process.env.PORT || 3000);
console.log(`爱宝乐园 server listening on http://0.0.0.0:${port}`);
serve({
  fetch: app.fetch,
  port,
  hostname: '0.0.0.0',
});
