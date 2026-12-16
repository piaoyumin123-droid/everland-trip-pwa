// 解析 YYYY-MM-DD 为本地自然日零点，避免跨时区少一天或多一天
function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// 计算在一起第 N 天（纪念日当天算第 1 天）
export function calcDaysTogether(anniversaryDate: string): number {
  const start = parseLocalDate(anniversaryDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

// 计算距离目标日期还有几天（0 代表就是今天，负数表示已过）
export function calcDaysUntil(targetDate: string): number {
  const target = parseLocalDate(targetDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

// 按 IANA 时区格式化当前时间 HH:mm 与星期
export function formatZonedTime(timezone: string, now: Date = new Date()) {
  try {
    const time = new Intl.DateTimeFormat('zh-CN', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);
    const weekday = new Intl.DateTimeFormat('zh-CN', {
      timeZone: timezone,
      weekday: 'short',
    }).format(now);
    return { time, weekday };
  } catch {
    return { time: '--:--', weekday: '' };
  }
}

// 计算两地时差文案（以“我”为基准，对方比我快/慢几小时）
export function getTimezoneOffsetDiffLabel(myTz: string, partnerTz: string): string {
  try {
    const now = new Date();
    const getOffsetMinutes = (tz: string) => {
      const str = now.toLocaleString('en-US', { timeZone: tz });
      const tzDate = new Date(str);
      return Math.round((tzDate.getTime() - now.getTime()) / 60000);
    };
    const diffHours = Math.round((getOffsetMinutes(partnerTz) - getOffsetMinutes(myTz)) / 60);
    if (diffHours === 0) return '零时差同频';
    if (diffHours > 0) return `快 ${diffHours} 小时`;
    return `慢 ${Math.abs(diffHours)} 小时`;
  } catch {
    return '异地同心';
  }
}

// WMO 天气码转中文描述与表情
export function describeWeather(code: number | null, isDay: number): { label: string; emoji: string } {
  if (code === null || code === undefined) {
    return { label: '天气同步中', emoji: isDay ? '🌤️' : '🌙' };
  }
  if (code === 0) return { label: '晴朗', emoji: isDay ? '☀️' : '🌙' };
  if (code <= 2) return { label: '多云', emoji: isDay ? '⛅' : '☁️' };
  if (code === 3) return { label: '阴天', emoji: '☁️' };
  if (code === 45 || code === 48) return { label: '有雾', emoji: '🌫️' };
  if (code >= 51 && code <= 67) return { label: '小雨', emoji: '🌧️' };
  if (code >= 71 && code <= 77) return { label: '降雪', emoji: '❄️' };
  if (code >= 80 && code <= 82) return { label: '阵雨', emoji: '🌦️' };
  if (code >= 95) return { label: '雷雨', emoji: '⛈️' };
  return { label: '微风', emoji: isDay ? '🌤️' : '🌙' };
}

// 构造 Apple 地图通用链接，iPhone 点击直接唤起系统地图（国内走高德底图，海外走苹果地图）
export function buildAppleMapsUrl(name: string, lat: number, lng: number): string {
  return `https://maps.apple.com/?q=${encodeURIComponent(name || '打卡地点')}&ll=${lat},${lng}`;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return '刚刚';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  return `${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}
