import type {
  AppSettings,
  BootstrapPayload,
  ChecklistCategory,
  ChronicleEntry,
  ChronicleTag,
  MealComment,
  MealPost,
  MemberId,
  MemberProfile,
  PlaceCandidate,
  PokeStats,
  QuoteSpeaker,
  SharedItem,
  SweetQuote,
} from '../types';

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

const DEMO_STATE_KEY = 'aibao_park_demo_state_v1';

interface DemoState extends BootstrapPayload {
  nextId: number;
}

let memoryFallbackState: DemoState | null = null;

/** 生成脱敏、优雅且可重现的内嵌 SVG 拍立得插图 */
function makeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const DEMO_MEAL_SVG_1 = makeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F2EBEB"/>
      <stop offset="100%" stop-color="#E8E9EC"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g1)"/>
  <circle cx="400" cy="285" r="165" fill="#FAFAFB" stroke="#D5D7DE" stroke-width="8"/>
  <circle cx="400" cy="285" r="132" fill="#EFEFF1"/>
  <ellipse cx="358" cy="265" rx="48" ry="30" fill="#9E6367" opacity="0.82"/>
  <ellipse cx="446" cy="308" rx="52" ry="34" fill="#C48F93" opacity="0.85"/>
  <circle cx="384" cy="332" r="22" fill="#4F5D57" opacity="0.82"/>
  <circle cx="434" cy="248" r="18" fill="#D4B483"/>
  <text x="400" y="520" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#18191B">首尔 · 明伦洞韩牛烤肉</text>
</svg>
`);

const DEMO_MEAL_SVG_2 = makeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#EAEFED"/>
      <stop offset="100%" stop-color="#F2F3F5"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g2)"/>
  <rect x="235" y="135" width="330" height="280" rx="34" fill="#FAFAFB" stroke="#D5DFDA" stroke-width="6"/>
  <circle cx="400" cy="265" r="95" fill="#F2EBEB"/>
  <path d="M335 280 Q400 220 465 280" stroke="#9E6367" stroke-width="10" fill="none" stroke-linecap="round"/>
  <circle cx="368" cy="252" r="12" fill="#4F5D57"/>
  <circle cx="432" cy="252" r="12" fill="#4F5D57"/>
  <text x="400" y="520" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#18191B">示例城市 · 老友粉配冰豆浆</text>
</svg>
`);

const DEMO_CHRONICLE_SVG = makeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1C1D20"/>
      <stop offset="100%" stop-color="#4F5D57"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" fill="url(#g3)"/>
  <circle cx="210" cy="145" r="3" fill="#FAFAFB" opacity="0.8"/>
  <circle cx="590" cy="110" r="2.5" fill="#FAFAFB" opacity="0.7"/>
  <circle cx="650" cy="240" r="2" fill="#F2EBEB" opacity="0.7"/>
  <line x1="160" y1="90" x2="290" y2="170" stroke="#F2EBEB" stroke-width="2" opacity="0.55"/>
  <rect x="200" y="185" width="400" height="150" rx="20" fill="#FAFAFB" fill-opacity="0.12" stroke="#FAFAFB" stroke-opacity="0.25"/>
  <text x="400" y="252" text-anchor="middle" font-family="serif" font-size="34" fill="#FAFAFB">爱宝乐园 v1.0.0</text>
  <text x="400" y="295" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#D2D5DD">首尔 ⇄ 示例城市 · 专属双人 PWA 正式启用</text>
</svg>
`);

function formatOffsetDate(daysFromNow: number): string {
  const d = new Date(Date.now() + daysFromNow * 86400_000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createInitialState(): DemoState {
  const nowIso = new Date().toISOString();
  const oneHourAgoIso = new Date(Date.now() - 3600_000).toISOString();
  const yesterdayIso = new Date(Date.now() - 86400_000).toISOString();

  return {
    nextId: 100,
    settings: {
      anniversary_date: '2026-08-26',
      next_meet_date: formatOffsetDate(19),
      next_meet_label: '下次见面',
    },
    members: [
      {
        id: 'me',
        name: '小朴',
        city: '首尔',
        timezone: 'Asia/Seoul',
        lat: 37.5665,
        lng: 126.978,
        temp: 8,
        weather_code: 2,
        is_day: 1,
        status: '想你了',
        status_note: '刚下课在回宿舍路上',
        updated_at: nowIso,
      },
      {
        id: 'partner',
        name: '爱宝',
        city: '示例城市',
        timezone: 'Asia/Shanghai',
        lat: 22.817,
        lng: 108.3665,
        temp: 21,
        weather_code: 1,
        is_day: 1,
        status: '干饭中',
        status_note: '今天吃得超香！',
        updated_at: nowIso,
      },
    ],
    pokeStats: {
      total: 12,
      latest: {
        id: 1,
        from_id: 'me',
        message: '首尔今天降温了，记得多穿点呀',
        created_at: nowIso,
      },
      recent: [
        {
          id: 1,
          from_id: 'me',
          message: '首尔今天降温了，记得多穿点呀',
          created_at: nowIso,
        },
        {
          id: 2,
          from_id: 'partner',
          message: '示例城市天气超好，等放假一起去吃老友粉！',
          created_at: oneHourAgoIso,
        },
      ],
    },
    meals: [
      {
        id: 11,
        member_id: 'me',
        photo_url: DEMO_MEAL_SVG_1,
        caption: '成大旁边的烤肉店，下次你来首尔第一顿就吃这家！',
        place_name: '明伦洞韩牛烤肉',
        place_address: '서울특별시 종로구 명륜2가',
        lat: 37.5872,
        lng: 126.9936,
        created_at: oneHourAgoIso,
        comments: [
          {
            id: 21,
            post_id: 11,
            member_id: 'partner',
            content: '看着就香，已经写进清单啦！',
            created_at: nowIso,
          },
        ],
      },
      {
        id: 12,
        member_id: 'partner',
        photo_url: DEMO_MEAL_SVG_2,
        caption: '下班拐角吃碗热乎老友粉，加酸笋绝了～',
        place_name: '中山路老友粉',
        place_address: 'Example City市兴宁区中山路',
        lat: 22.8152,
        lng: 108.3168,
        created_at: yesterdayIso,
        comments: [],
      },
    ],
    sharedItems: [
      {
        id: 31,
        category: 'food',
        title: '一起吃一次弘大炭火烤牛肠',
        note: '要加炒饭收尾',
        completed: false,
        created_by: 'me',
        created_at: yesterdayIso,
      },
      {
        id: 32,
        category: 'date',
        title: '汉江公园晚上散步看烟花',
        note: '买两杯热美式',
        completed: false,
        created_by: 'partner',
        created_at: yesterdayIso,
      },
      {
        id: 33,
        category: 'movie',
        title: '重刷《爱在黎明破晓前》',
        note: '周末连麦同步看',
        completed: true,
        created_by: 'me',
        created_at: yesterdayIso,
      },
      {
        id: 34,
        category: 'wish',
        title: '去青秀山拍一整卷胶片',
        note: '挑个晴天下午',
        completed: false,
        created_by: 'partner',
        created_at: nowIso,
      },
    ],
    quotes: [
      {
        id: 41,
        speaker: 'me',
        content: '首尔和示例城市只差一小时，想你没有时差',
        created_at: yesterdayIso,
      },
      {
        id: 42,
        speaker: 'partner',
        content: '好好吃饭好好休息，倒计时很快就会清零啦',
        created_at: oneHourAgoIso,
      },
      {
        id: 43,
        speaker: 'both',
        content: '欢迎来到爱宝乐园，每一步都在向彼此靠近',
        created_at: nowIso,
      },
    ],
    chronicles: [
      {
        id: 51,
        version: 'v1.0.0',
        tag: 'MILESTONE',
        event_date: formatOffsetDate(-2),
        title: '爱宝乐园静奢格雷版正式上线',
        content: '完成双城看板、食记拍立得、星语弹幕与时光编年录，两个人的小基地正式启用。',
        photo_url: DEMO_CHRONICLE_SVG,
        created_by: 'me',
        created_at: nowIso,
      },
      {
        id: 52,
        version: 'v0.8.0',
        tag: 'FEAT',
        event_date: formatOffsetDate(-15),
        title: '接入中韩双引擎地图与实时天气',
        content: '无论首尔还是示例城市，定位与餐厅打卡都能一键直达 Apple Maps。',
        photo_url: '',
        created_by: 'partner',
        created_at: yesterdayIso,
      },
      {
        id: 53,
        version: 'v0.1.0',
        tag: 'INIT',
        event_date: '2026-08-26',
        title: '故事开始的第一天',
        content: '立下第一个约定：把重要的小事都留在这里，不被聊天记录冲走。',
        photo_url: '',
        created_by: 'me',
        created_at: yesterdayIso,
      },
    ],
  };
}

function loadState(): DemoState {
  if (memoryFallbackState) return memoryFallbackState;
  try {
    const raw = localStorage.getItem(DEMO_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && Array.isArray(parsed.members) && parsed.settings) {
        return parsed;
      }
    }
  } catch {
    // 忽略损坏的本地存储，自动重置
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: DemoState): void {
  memoryFallbackState = state;
  try {
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
  } catch {
    // localStorage 配额满时自动退化为内存持久化，保证操作不中断
  }
}

export function resetDemoData(): BootstrapPayload {
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

const CITY_PRESETS: Record<string, { timezone: string; temp: number; lat: number; lng: number }> = {
  首尔: { timezone: 'Asia/Seoul', temp: 8, lat: 37.5665, lng: 126.978 },
  示例城市: { timezone: 'Asia/Shanghai', temp: 21, lat: 22.817, lng: 108.3665 },
  北京: { timezone: 'Asia/Shanghai', temp: 5, lat: 39.9042, lng: 116.4074 },
  上海: { timezone: 'Asia/Shanghai', temp: 14, lat: 31.2304, lng: 121.4737 },
  东京: { timezone: 'Asia/Tokyo', temp: 12, lat: 35.6762, lng: 139.6503 },
};

const DEMO_PLACES: PlaceCandidate[] = [
  { name: 'Example University明伦校区', address: '서울특별시 종로구 성균관로 25-2', lat: 37.5882, lng: 126.9937 },
  { name: '明洞韩牛烤肉', address: '서울특별시 중구 명동길 35', lat: 37.5636, lng: 126.9849 },
  { name: '弘大延南洞咖啡厅', address: '서울특별시 마포구 연남동 228', lat: 37.5618, lng: 126.9255 },
  { name: '示例城市中山路老友粉', address: 'Example City市兴宁区中山路 66 号', lat: 22.8152, lng: 108.3168 },
  { name: '示例城市青秀山风景区', address: 'Example City市青秀区凤岭南路 6-6 号', lat: 22.7905, lng: 108.3902 },
  { name: '示例城市万象城', address: 'Example City市青秀区民族大道 136 号', lat: 22.8117, lng: 108.3965 },
];

export const demoApi = {
  bootstrap: async (): Promise<BootstrapPayload> => {
    const s = loadState();
    return {
      settings: s.settings,
      members: s.members,
      pokeStats: s.pokeStats,
      meals: s.meals,
      sharedItems: s.sharedItems,
      quotes: s.quotes,
      chronicles: s.chronicles,
    };
  },

  updateSettings: async (data: Partial<AppSettings>): Promise<AppSettings> => {
    const s = loadState();
    s.settings = { ...s.settings, ...data };
    saveState(s);
    return s.settings;
  },

  updateMemberProfile: async (
    id: MemberId,
    data: Partial<Pick<MemberProfile, 'name' | 'status' | 'status_note'>>
  ): Promise<MemberProfile> => {
    const s = loadState();
    const idx = s.members.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('成员不存在');
    s.members[idx] = { ...s.members[idx], ...data, updated_at: new Date().toISOString() };
    saveState(s);
    return s.members[idx];
  },

  updateMemberLocation: async (
    id: MemberId,
    data: { lat?: number; lng?: number; city?: string; timezone?: string }
  ): Promise<MemberProfile> => {
    const s = loadState();
    const idx = s.members.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('成员不存在');
    const prev = s.members[idx];
    const nextCity = data.city || prev.city;
    const preset = CITY_PRESETS[nextCity];
    s.members[idx] = {
      ...prev,
      city: nextCity,
      timezone: data.timezone || preset?.timezone || prev.timezone,
      lat: data.lat ?? preset?.lat ?? prev.lat,
      lng: data.lng ?? preset?.lng ?? prev.lng,
      temp: preset?.temp ?? prev.temp,
      updated_at: new Date().toISOString(),
    };
    saveState(s);
    return s.members[idx];
  },

  sendPoke: async (fromId: MemberId, message?: string): Promise<PokeStats> => {
    const s = loadState();
    const record = {
      id: s.nextId++,
      from_id: fromId,
      message: (message || '').trim(),
      created_at: new Date().toISOString(),
    };
    s.pokeStats = {
      total: s.pokeStats.total + 1,
      latest: record,
      recent: [record, ...s.pokeStats.recent].slice(0, 20),
    };
    saveState(s);
    return s.pokeStats;
  },

  searchPlaces: async (q: string, lat?: number, lng?: number): Promise<PlaceCandidate[]> => {
    const kw = q.trim().toLowerCase();
    if (!kw) return [];
    const matched = DEMO_PLACES.filter(
      (p) => p.name.toLowerCase().includes(kw) || p.address.toLowerCase().includes(kw)
    );
    if (matched.length > 0) return matched;
    return [
      {
        name: q.trim(),
        address: 'Demo 模拟检索地点（可直接跳转 Apple Maps）',
        lat: typeof lat === 'number' ? lat : 37.5665,
        lng: typeof lng === 'number' ? lng : 126.978,
      },
    ];
  },

  createMeal: async (data: {
    member_id: MemberId;
    photo_base64: string;
    caption: string;
    place_name: string;
    place_address: string;
    lat: number | null;
    lng: number | null;
  }): Promise<MealPost> => {
    const s = loadState();
    const post: MealPost = {
      id: s.nextId++,
      member_id: data.member_id,
      photo_url: data.photo_base64 || DEMO_MEAL_SVG_1,
      caption: data.caption,
      place_name: data.place_name,
      place_address: data.place_address,
      lat: data.lat,
      lng: data.lng,
      created_at: new Date().toISOString(),
      comments: [],
    };
    s.meals = [post, ...s.meals];
    saveState(s);
    return post;
  },

  deleteMeal: async (id: number): Promise<{ ok: boolean }> => {
    const s = loadState();
    s.meals = s.meals.filter((m) => m.id !== id);
    saveState(s);
    return { ok: true };
  },

  addComment: async (postId: number, memberId: MemberId, content: string): Promise<MealComment> => {
    const s = loadState();
    const comment: MealComment = {
      id: s.nextId++,
      post_id: postId,
      member_id: memberId,
      content,
      created_at: new Date().toISOString(),
    };
    s.meals = s.meals.map((m) =>
      m.id === postId ? { ...m, comments: [...m.comments, comment] } : m
    );
    saveState(s);
    return comment;
  },

  deleteComment: async (commentId: number): Promise<{ ok: boolean }> => {
    const s = loadState();
    s.meals = s.meals.map((m) => ({
      ...m,
      comments: m.comments.filter((c) => c.id !== commentId),
    }));
    saveState(s);
    return { ok: true };
  },

  createItem: async (data: {
    category: ChecklistCategory;
    title: string;
    note?: string;
    created_by: MemberId;
  }): Promise<SharedItem> => {
    const s = loadState();
    const item: SharedItem = {
      id: s.nextId++,
      category: data.category,
      title: data.title,
      note: data.note || '',
      completed: false,
      created_by: data.created_by,
      created_at: new Date().toISOString(),
    };
    s.sharedItems = [item, ...s.sharedItems];
    saveState(s);
    return item;
  },

  updateItem: async (
    id: number,
    data: Partial<Pick<SharedItem, 'completed' | 'title' | 'note'>>
  ): Promise<SharedItem> => {
    const s = loadState();
    let updated: SharedItem | null = null;
    s.sharedItems = s.sharedItems.map((it) => {
      if (it.id === id) {
        updated = { ...it, ...data };
        return updated;
      }
      return it;
    });
    if (!updated) throw new Error('清单条目不存在');
    saveState(s);
    return updated;
  },

  deleteItem: async (id: number): Promise<{ ok: boolean }> => {
    const s = loadState();
    s.sharedItems = s.sharedItems.filter((it) => it.id !== id);
    saveState(s);
    return { ok: true };
  },

  createQuote: async (data: { speaker: QuoteSpeaker; content: string }): Promise<SweetQuote> => {
    const s = loadState();
    const q: SweetQuote = {
      id: s.nextId++,
      speaker: data.speaker,
      content: data.content,
      created_at: new Date().toISOString(),
    };
    s.quotes = [q, ...s.quotes];
    saveState(s);
    return q;
  },

  deleteQuote: async (id: number): Promise<{ ok: boolean }> => {
    const s = loadState();
    s.quotes = s.quotes.filter((q) => q.id !== id);
    saveState(s);
    return { ok: true };
  },

  createChronicle: async (data: {
    version: string;
    tag: ChronicleTag;
    event_date: string;
    title: string;
    content: string;
    photo_base64?: string;
    created_by: MemberId;
  }): Promise<ChronicleEntry> => {
    const s = loadState();
    const entry: ChronicleEntry = {
      id: s.nextId++,
      version: data.version,
      tag: data.tag,
      event_date: data.event_date,
      title: data.title,
      content: data.content,
      photo_url: data.photo_base64 || '',
      created_by: data.created_by,
      created_at: new Date().toISOString(),
    };
    s.chronicles = [entry, ...s.chronicles];
    saveState(s);
    return entry;
  },

  updateChronicle: async (
    id: number,
    data: Partial<{
      version: string;
      tag: ChronicleTag;
      event_date: string;
      title: string;
      content: string;
      photo_base64: string;
      remove_photo: boolean;
    }>
  ): Promise<ChronicleEntry> => {
    const s = loadState();
    let updated: ChronicleEntry | null = null;
    s.chronicles = s.chronicles.map((c) => {
      if (c.id === id) {
        const nextPhoto = data.remove_photo
          ? ''
          : data.photo_base64 !== undefined
            ? data.photo_base64
            : c.photo_url;
        updated = {
          ...c,
          ...(data.version !== undefined ? { version: data.version } : {}),
          ...(data.tag !== undefined ? { tag: data.tag } : {}),
          ...(data.event_date !== undefined ? { event_date: data.event_date } : {}),
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.content !== undefined ? { content: data.content } : {}),
          photo_url: nextPhoto,
        };
        return updated;
      }
      return c;
    });
    if (!updated) throw new Error('编年录条目不存在');
    saveState(s);
    return updated;
  },

  deleteChronicle: async (id: number): Promise<{ ok: boolean }> => {
    const s = loadState();
    s.chronicles = s.chronicles.filter((c) => c.id !== id);
    saveState(s);
    return { ok: true };
  },
};
