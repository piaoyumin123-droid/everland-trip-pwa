import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'aibao.db'));

// 初始化数据库表结构与默认双人种子数据
export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      timezone TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      temp REAL,
      weather_code INTEGER,
      is_day INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL,
      status_note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pokes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_id TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meal_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      place_name TEXT NOT NULL DEFAULT '',
      place_address TEXT NOT NULL DEFAULT '',
      lat REAL,
      lng REAL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meal_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      member_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shared_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sweet_quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      speaker TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chronicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT NOT NULL,
      tag TEXT NOT NULL,
      event_date TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // 向后兼容迁移：为已存在的 chronicles 表补充 photo_url 列
  const chronicleCols = db.prepare('PRAGMA table_info(chronicles)').all() as Array<{ name: string }>;
  if (!chronicleCols.some((c) => c.name === 'photo_url')) {
    db.exec("ALTER TABLE chronicles ADD COLUMN photo_url TEXT NOT NULL DEFAULT ''");
  }

  const now = new Date().toISOString();

  // 默认纪念日：2026-08-26，下次见面：2026-12-19
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)'
  );
  insertSetting.run('anniversary_date', '2026-08-26');
  insertSetting.run('next_meet_date', '2026-12-19');
  insertSetting.run('next_meet_label', '下次见面');

  // 默认双人档案：小朴（首尔）与爱宝（示例城市）
  const memberCount = db
    .prepare('SELECT COUNT(*) as cnt FROM members')
    .get() as { cnt: number };

  if (memberCount.cnt === 0) {
    const insertMember = db.prepare(`
      INSERT INTO members (id, name, city, timezone, lat, lng, temp, weather_code, is_day, status, status_note, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertMember.run(
      'me',
      '小朴',
      '首尔',
      'Asia/Seoul',
      37.5665,
      126.978,
      8.0,
      1,
      1,
      '想你了',
      '刚下课在回宿舍路上',
      now
    );
    insertMember.run(
      'partner',
      '爱宝',
      '示例城市',
      'Asia/Shanghai',
      22.817,
      108.3665,
      21.0,
      2,
      1,
      '干饭中',
      '今天吃得超香！',
      now
    );
  }

  // 预置 1 条示例拍立得打卡，方便首次打开预览排版
  const mealCount = db
    .prepare('SELECT COUNT(*) as cnt FROM meal_posts')
    .get() as { cnt: number };
  if (mealCount.cnt === 0) {
    // 写入一张温暖手账示例 SVG 图片到 uploads
    const sampleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FCE8D5"/>
          <stop offset="100%" stop-color="#F7D3BA"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg)"/>
      <circle cx="400" cy="300" r="175" fill="#FFFDF9" stroke="#E6D5C3" stroke-width="10"/>
      <circle cx="400" cy="300" r="142" fill="#FBE5D2"/>
      <ellipse cx="360" cy="275" rx="46" ry="30" fill="#E88D67"/>
      <ellipse cx="445" cy="318" rx="52" ry="34" fill="#D97A54"/>
      <circle cx="385" cy="340" r="22" fill="#7A9D7E"/>
      <circle cx="435" cy="260" r="18" fill="#F3C677"/>
      <text x="400" y="535" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#5C493A">欢迎来到爱宝乐园 · 第一张干饭拍立得</text>
    </svg>`;
    const samplePath = path.join(UPLOADS_DIR, 'welcome-meal.svg');
    if (!fs.existsSync(samplePath)) {
      fs.writeFileSync(samplePath, sampleSvg, 'utf-8');
    }

    const res = db
      .prepare(
        `INSERT INTO meal_posts (member_id, photo_url, caption, place_name, place_address, lat, lng, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        'partner',
        '/uploads/welcome-meal.svg',
        '示例城市的老友粉太香了，下次你回来带你去吃！',
        '舒记老友粉(七星路总店)',
        'Example City市青秀区七星路',
        22.8112,
        108.3296,
        now
      );

    db.prepare(
      `INSERT INTO meal_comments (post_id, member_id, content, created_at)
       VALUES (?, ?, ?, ?)`
    ).run(Number(res.lastInsertRowid), 'me', '记在小本本上了，落地第一顿就吃这家！', now);
  }

  // 预置 3 条共享清单示例
  const itemCount = db
    .prepare('SELECT COUNT(*) as cnt FROM shared_items')
    .get() as { cnt: number };
  if (itemCount.cnt === 0) {
    const insertItem = db.prepare(
      `INSERT INTO shared_items (category, title, note, completed, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertItem.run('food', '一起去吃七星路老友粉', '多加酸笋和炸蛋', 0, 'partner', now);
    insertItem.run('movie', '连麦看《时空恋旅人》', '周末晚上各自准备小零食', 0, 'me', now);
    insertItem.run('date', '去南湖公园散步拍拍立得', '等冬天见面就去', 0, 'me', now);
  }

  // 预置 5 条浪漫星语弹幕示例
  const quoteCount = db
    .prepare('SELECT COUNT(*) as cnt FROM sweet_quotes')
    .get() as { cnt: number };
  if (quoteCount.cnt === 0) {
    const insertQuote = db.prepare(
      `INSERT INTO sweet_quotes (speaker, content, created_at) VALUES (?, ?, ?)`
    );
    insertQuote.run('me', '跨越一小时的时差，晚安也还是同一片星空', now);
    insertQuote.run('partner', '落地第一顿必须去吃老友粉，不许赖账！', now);
    insertQuote.run('both', '2026.08.26，故事从这一天开始', now);
    insertQuote.run('me', '今天风有点冷，记得把围巾戴好呀', now);
    insertQuote.run('partner', '在爱宝乐园里，每天都要开心一点点', now);
  }

  // 预置 3 条「披着更新日志皮的恋爱编年录」
  const chronicleCount = db
    .prepare('SELECT COUNT(*) as cnt FROM chronicles')
    .get() as { cnt: number };
  if (chronicleCount.cnt === 0) {
    const insertChronicle = db.prepare(
      `INSERT INTO chronicles (version, tag, event_date, title, content, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    insertChronicle.run(
      'v0.1.0',
      'INIT',
      '2026-08-26',
      'Initial Commit · 我们在一起了',
      '正式立项「我们」的专属故事，确立了无论隔着多少公里都要一起走下去的核心架构。',
      'me',
      now
    );
    insertChronicle.run(
      'v0.2.0',
      'FIX',
      '2026-10-12',
      '修复了睡前不连麦就睡不着的已知问题',
      '将每晚例行语音升级为长期守护进程，异地一小时时差下依然保持同频在线。',
      'partner',
      now
    );
    insertChronicle.run(
      'v1.0.0',
      'MILESTONE',
      '2026-11-28',
      '爱宝乐园正式开园',
      '上线双城实时看板、干饭拍立得、一起清单与星空弹幕，给两个人的日常安个专属的小家。',
      'me',
      now
    );
  }
}
