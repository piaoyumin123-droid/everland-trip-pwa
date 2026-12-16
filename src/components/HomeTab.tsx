import { useEffect, useState, type CSSProperties } from 'react';
import {
  CalendarHeart,
  ChevronDown,
  ChevronUp,
  Edit3,
  Heart,
  MapPin,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { AppSettings, MemberId, MemberProfile, PokeStats } from '../types';
import {
  calcDaysTogether,
  calcDaysUntil,
  describeWeather,
  formatRelativeTime,
  formatZonedTime,
  getTimezoneOffsetDiffLabel,
} from '../lib/format';
import { api } from '../lib/api';

interface HomeTabProps {
  currentUserId: MemberId;
  settings: AppSettings;
  members: MemberProfile[];
  pokeStats: PokeStats;
  onUpdated: () => Promise<void>;
}

const PRESET_STATUSES = ['想你了', '干饭中', '学习/工作中', '准备睡了', '摸鱼中', '在路上'];

const POKE_PHRASES = ['想你啦', '抱抱', '记得吃饭', '早点睡呀', '给你比心'];

interface PokeParticle {
  id: number;
  symbol: string;
  color: string;
  tx: number;
  ty: number;
  rot: number;
  leftPct: number;
}

const QUICK_CITIES = [
  { city: '首尔', lat: 37.5665, lng: 126.978, timezone: 'Asia/Seoul' },
  { city: '示例城市', lat: 22.817, lng: 108.3665, timezone: 'Asia/Shanghai' },
  { city: '北京', lat: 39.9042, lng: 116.4074, timezone: 'Asia/Shanghai' },
  { city: '上海', lat: 31.2304, lng: 121.4737, timezone: 'Asia/Shanghai' },
  { city: '广州', lat: 23.1291, lng: 113.2644, timezone: 'Asia/Shanghai' },
  { city: '东京', lat: 35.6762, lng: 139.6503, timezone: 'Asia/Tokyo' },
];

export function HomeTab({
  currentUserId,
  settings,
  members,
  pokeStats,
  onUpdated,
}: HomeTabProps) {
  const [now, setNow] = useState(() => new Date());
  const [poking, setPoking] = useState(false);
  const [pokeToast, setPokeToast] = useState('');
  const [pokeMessage, setPokeMessage] = useState('');
  const [pokeParticles, setPokeParticles] = useState<PokeParticle[]>([]);
  const [pokeRippleKey, setPokeRippleKey] = useState(0);
  const [showPokeHistory, setShowPokeHistory] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);

  const [editingDates, setEditingDates] = useState(false);
  const [annivInput, setAnnivInput] = useState(settings.anniversary_date);
  const [meetInput, setMeetInput] = useState(settings.next_meet_date);
  const [meetLabelInput, setMeetLabelInput] = useState(settings.next_meet_label);

  const [editingStatus, setEditingStatus] = useState(false);
  const me = members.find((m) => m.id === currentUserId) ?? members[0];
  const partner = members.find((m) => m.id !== currentUserId) ?? members[1];
  const [statusInput, setStatusInput] = useState(me?.status || '想你了');
  const [noteInput, setNoteInput] = useState(me?.status_note || '');
  const [nameInput, setNameInput] = useState(me?.name || '');

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (me) {
      setStatusInput(me.status);
      setNoteInput(me.status_note);
      setNameInput(me.name);
    }
  }, [me?.id, me?.status, me?.status_note, me?.name]);

  const daysTogether = calcDaysTogether(settings.anniversary_date);
  const daysUntilMeet = calcDaysUntil(settings.next_meet_date);
  const tzDiffLabel =
    me && partner ? getTimezoneOffsetDiffLabel(me.timezone, partner.timezone) : '异地同心';

  const handleSaveDates = async () => {
    await api.updateSettings({
      anniversary_date: annivInput,
      next_meet_date: meetInput,
      next_meet_label: meetLabelInput,
    });
    setEditingDates(false);
    await onUpdated();
  };

  const handleSaveStatus = async (nextStatus?: string) => {
    if (!me) return;
    const finalStatus = nextStatus ?? statusInput;
    await api.updateMemberProfile(me.id, {
      name: nameInput,
      status: finalStatus,
      status_note: noteInput,
    });
    setStatusInput(finalStatus);
    setEditingStatus(false);
    await onUpdated();
  };

  const handleRefreshLocation = () => {
    if (!me) return;
    if (!navigator.geolocation) {
      setShowCityPicker(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.updateMemberLocation(me.id, {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          await onUpdated();
        } finally {
          setLocating(false);
        }
      },
      async () => {
        setLocating(false);
        setShowCityPicker(true);
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const handleSelectQuickCity = async (c: (typeof QUICK_CITIES)[number]) => {
    if (!me) return;
    setLocating(true);
    setShowCityPicker(false);
    try {
      await api.updateMemberLocation(me.id, c);
      await onUpdated();
    } finally {
      setLocating(false);
    }
  };

  const spawnPokeEffect = () => {
    const symbols = ['♥', '✦', '♡', '♥', '✧'];
    const colors = ['#9E6367', '#5E626B', '#1C1D20', '#8E939E'];
    const baseId = Date.now();
    const batch: PokeParticle[] = Array.from({ length: 9 }, (_, i) => ({
      id: baseId + i,
      symbol: symbols[i % symbols.length],
      color: colors[i % colors.length],
      tx: Math.round((Math.random() - 0.5) * 140),
      ty: -Math.round(58 + Math.random() * 58),
      rot: Math.round((Math.random() - 0.5) * 44),
      leftPct: Math.round(18 + Math.random() * 64),
    }));
    setPokeParticles((prev) => [...prev, ...batch]);
    setPokeRippleKey((k) => k + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([18, 36, 24]);
    }
    setTimeout(() => {
      setPokeParticles((prev) => prev.filter((p) => p.id < baseId || p.id >= baseId + 9));
    }, 850);
  };

  const handlePoke = async (customText?: string) => {
    if (!me || poking) return;
    setPoking(true);
    spawnPokeEffect();
    const text = (customText ?? pokeMessage).trim() || '想你啦！';
    try {
      await api.sendPoke(me.id, text);
      setPokeMessage('');
      setPokeToast(`已递出小纸条：「${text}」`);
      setTimeout(() => setPokeToast(''), 2600);
      await onUpdated();
    } finally {
      setPoking(false);
    }
  };

  const getMemberName = (id: MemberId) => members.find((m) => m.id === id)?.name || id;

  const renderMemberCard = (member: MemberProfile, isMe: boolean) => {
    const { time, weekday } = formatZonedTime(member.timezone, now);
    const weather = describeWeather(member.weather_code, member.is_day);

    return (
      <div
        key={member.id}
        className={`polaroid-card rounded-2xl p-3.5 relative flex flex-col justify-between ${
          isMe ? '-rotate-[0.4deg]' : 'rotate-[0.4deg]'
        }`}
      >
        <div
          className={`w-12 h-3 rounded-xs absolute -top-1.5 left-1/2 -translate-x-1/2 ${
            isMe ? 'washi-tape' : 'washi-tape-mint'
          }`}
        />

        <div>
          <div className="flex items-center justify-between gap-1 mt-1">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F2F3F5] border border-[#E2E3E8] text-[#18191B] truncate">
              {member.name}
              {isMe ? ' · 我' : ''}
            </span>
            {isMe && (
              <button
                type="button"
                onClick={handleRefreshLocation}
                disabled={locating}
                title="更新实时位置与天气"
                className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5] hover:text-[#18191B] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="font-editorial text-[28px] leading-none font-bold text-[#18191B] tabular-nums">
              {time}
            </span>
            <span className="text-[11px] text-[#8E939E]">{weekday}</span>
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-[#5E626B]">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 text-[#9E6367] shrink-0" />
              <span className="truncate">{member.city}</span>
            </span>
            <span className="font-medium shrink-0 text-[#18191B]">
              {weather.emoji} {member.temp !== null ? `${Math.round(member.temp)}°` : '--'}
            </span>
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-dashed border-[#E2E3E8]">
          <button
            type="button"
            disabled={!isMe}
            onClick={() => isMe && setEditingStatus(true)}
            className={`w-full text-left rounded-xl px-2.5 py-2 transition-colors ${
              isMe
                ? 'bg-[#F2F3F5] hover:bg-[#E7E9ED] cursor-pointer'
                : 'bg-[#F2F3F5]/65 cursor-default'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#18191B]">{member.status}</span>
              {isMe && <Edit3 className="w-3 h-3 text-[#9E6367]" />}
            </div>
            <p className="text-[11px] text-[#5E626B] mt-0.5 line-clamp-2 leading-relaxed">
              {member.status_note || (isMe ? '点这里写一句此刻心情...' : '此刻正在认真生活')}
            </p>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* 1. 顶部双倒计时静奢卡片 */}
      <div
        onClick={() => {
          setAnnivInput(settings.anniversary_date);
          setMeetInput(settings.next_meet_date);
          setMeetLabelInput(settings.next_meet_label);
          setEditingDates(true);
        }}
        className="polaroid-card rounded-3xl p-4 relative cursor-pointer hover:border-[#8E939E] transition-colors"
      >
        <div className="flex items-center justify-between text-xs text-[#5E626B] mb-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#9E6367]">
            <CalendarHeart className="w-3.5 h-3.5" />
            <span>纪念日 · {settings.anniversary_date}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[#F2F3F5] border border-[#E2E3E8] text-[#5E626B]">
            <Edit3 className="w-3 h-3" />
            编辑
          </span>
        </div>

        <div className="grid grid-cols-2 divide-x divide-[#E2E3E8]">
          <div className="pr-3">
            <div className="text-[11px] text-[#5E626B]">在一起已经</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-editorial text-4xl font-bold text-[#18191B] tabular-nums">
                {daysTogether}
              </span>
              <span className="text-xs text-[#5E626B]">天</span>
            </div>
          </div>

          <div className="pl-4">
            <div className="text-[11px] text-[#5E626B] truncate">{settings.next_meet_label}</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              {daysUntilMeet > 0 ? (
                <>
                  <span className="text-xs text-[#5E626B]">还有</span>
                  <span className="font-editorial text-4xl font-bold text-[#4F5D57] tabular-nums">
                    {daysUntilMeet}
                  </span>
                  <span className="text-xs text-[#5E626B]">天</span>
                </>
              ) : daysUntilMeet === 0 ? (
                <span className="font-editorial text-xl font-bold text-[#4F5D57]">就是今天</span>
              ) : (
                <span className="text-sm font-medium text-[#5E626B]">点此设置新约定</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 双人实时天气与时差卡片 */}
      <div>
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="text-xs font-medium text-[#5E626B]">此刻的我们</span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAFAFB] border border-[#E2E3E8] text-[#5E626B]">
            {tzDiffLabel}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {me && renderMemberCard(me, true)}
          {partner && renderMemberCard(partner, false)}
        </div>
      </div>

      {/* 3. 想你了 · 戳一戳与传纸条 */}
      <div className="polaroid-card rounded-3xl p-4 space-y-3 relative overflow-visible">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {POKE_PHRASES.map((phrase) => {
            const active = pokeMessage === phrase;
            return (
              <button
                key={phrase}
                type="button"
                onClick={() => setPokeMessage(active ? '' : phrase)}
                className={`px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1C1D20] text-[#FAFAFB] border-[#1C1D20]'
                    : 'bg-[#F2F3F5] text-[#5E626B] border-[#E2E3E8] hover:border-[#8E939E]'
                }`}
              >
                {phrase}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePoke();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={pokeMessage}
            onChange={(e) => setPokeMessage(e.target.value)}
            maxLength={50}
            placeholder="附带一句想对 TA 说的话（选填）..."
            className="flex-1 rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
          />
          {pokeMessage && (
            <button
              type="submit"
              disabled={poking}
              title="发送小纸条并戳一戳"
              className="p-2 rounded-xl bg-[#F2EBEB] text-[#9E6367] hover:bg-[#1C1D20] hover:text-[#FAFAFB] transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        <div className="relative">
          {pokeRippleKey > 0 && (
            <span
              key={pokeRippleKey}
              className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#9E6367]/65 animate-poke-ring"
            />
          )}

          <div className="pointer-events-none absolute inset-0 overflow-visible z-20">
            {pokeParticles.map((pt) => (
              <span
                key={pt.id}
                style={
                  {
                    left: `${pt.leftPct}%`,
                    top: '40%',
                    color: pt.color,
                    '--tx': `${pt.tx}px`,
                    '--ty': `${pt.ty}px`,
                    '--rot': `${pt.rot}deg`,
                  } as CSSProperties
                }
                className="absolute text-sm font-bold animate-poke-particle select-none"
              >
                {pt.symbol}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handlePoke()}
            disabled={poking}
            className="relative z-10 w-full rounded-2xl bg-[#1C1D20] hover:bg-[#0E0F11] text-[#FAFAFB] py-3.5 px-5 shadow-sm active:scale-[0.97] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-[#9E6367] text-[#9E6367] animate-heartbeat" />
            <span className="font-medium text-sm tracking-wide">
              {pokeMessage.trim() ? '戳一下并递出纸条' : '想你了 · 戳一戳'}
            </span>
            <span className="ml-1 text-[11px] bg-white/12 text-[#E2E3E8] px-2.5 py-0.5 rounded-full tabular-nums">
              累计 {pokeStats.total} 次
            </span>
          </button>
        </div>

        {pokeToast && (
          <div className="text-center text-xs font-medium text-[#9E6367]">{pokeToast}</div>
        )}

        {pokeStats.latest && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#5E626B] bg-[#F2F3F5] rounded-xl px-3 py-2 border border-[#E2E3E8]">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[#9E6367] shrink-0" />
                <span className="font-medium text-[#18191B] shrink-0">
                  {getMemberName(pokeStats.latest.from_id)}:
                </span>
                <span className="truncate">{pokeStats.latest.message}</span>
              </span>
              <span className="text-[11px] text-[#8E939E] shrink-0 ml-2">
                {formatRelativeTime(pokeStats.latest.created_at)}
              </span>
            </div>

            {pokeStats.recent && pokeStats.recent.length > 1 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowPokeHistory((v) => !v)}
                  className="w-full flex items-center justify-center gap-1 text-[11px] text-[#8E939E] hover:text-[#5E626B] py-0.5 cursor-pointer"
                >
                  <span>最近记录 ({pokeStats.recent.length})</span>
                  {showPokeHistory ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                {showPokeHistory && (
                  <div className="mt-1.5 space-y-1 bg-[#F2F3F5]/75 rounded-xl p-2.5 border border-[#E2E3E8]">
                    {pokeStats.recent.slice(1).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-[11px] text-[#5E626B]"
                      >
                        <span className="truncate">
                          <span className="font-medium text-[#18191B] mr-1">
                            {getMemberName(item.from_id)}:
                          </span>
                          {item.message}
                        </span>
                        <span className="text-[10px] text-[#8E939E] shrink-0 ml-2">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 编辑纪念日弹窗 */}
      {editingDates && (
        <div className="fixed inset-0 z-50 bg-[#18191B]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[400px] polaroid-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial font-bold text-base text-[#18191B]">修改重要日期</h3>
              <button
                type="button"
                onClick={() => setEditingDates(false)}
                className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <label className="block">
                <span className="text-xs text-[#5E626B]">在一起纪念日</span>
                <input
                  type="date"
                  value={annivInput}
                  onChange={(e) => setAnnivInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-[#18191B]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#5E626B]">下次见面标题</span>
                <input
                  type="text"
                  value={meetLabelInput}
                  onChange={(e) => setMeetLabelInput(e.target.value)}
                  placeholder="例如：寒假回示例城市见面"
                  className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-[#18191B]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#5E626B]">下次见面日期</span>
                <input
                  type="date"
                  value={meetInput}
                  onChange={(e) => setMeetInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-[#18191B]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleSaveDates}
              className="w-full rounded-2xl bg-[#1C1D20] text-[#FAFAFB] font-medium py-2.5 cursor-pointer"
            >
              保存日期
            </button>
          </div>
        </div>
      )}

      {/* 编辑个人状态弹窗 */}
      {editingStatus && (
        <div className="fixed inset-0 z-50 bg-[#18191B]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[400px] polaroid-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial font-bold text-base text-[#18191B]">更新此刻状态</h3>
              <button
                type="button"
                onClick={() => setEditingStatus(false)}
                className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <div className="text-xs text-[#5E626B] mb-2">快捷状态</div>
              <div className="flex flex-wrap gap-2">
                {PRESET_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusInput(s)}
                    className={`px-3 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                      statusInput === s
                        ? 'bg-[#1C1D20] text-[#FAFAFB] border-[#1C1D20]'
                        : 'bg-[#F2F3F5] text-[#18191B] border-[#E2E3E8]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-sm">
              <span className="text-xs text-[#5E626B]">一句话碎碎念</span>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="告诉对方你在干嘛..."
                maxLength={60}
                className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-[#18191B]"
              />
            </label>

            <label className="block text-sm">
              <span className="text-xs text-[#5E626B]">我的昵称</span>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={12}
                className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-[#18191B]"
              />
            </label>

            <button
              type="button"
              onClick={() => handleSaveStatus()}
              className="w-full rounded-2xl bg-[#1C1D20] text-[#FAFAFB] font-medium py-2.5 cursor-pointer"
            >
              保存并同步
            </button>
          </div>
        </div>
      )}

      {/* 定位权限被拒时的常用城市兜底弹窗 */}
      {showCityPicker && (
        <div className="fixed inset-0 z-50 bg-[#18191B]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[400px] polaroid-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial font-bold text-base text-[#18191B]">选择所在城市</h3>
              <button
                type="button"
                onClick={() => setShowCityPicker(false)}
                className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#5E626B]">
              未获取到浏览器 GPS 定位，可直接点选你当前所在的城市：
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {QUICK_CITIES.map((c) => (
                <button
                  key={c.city}
                  type="button"
                  onClick={() => handleSelectQuickCity(c)}
                  className="py-2 px-3 rounded-xl bg-[#F2F3F5] border border-[#E2E3E8] text-sm font-medium text-[#18191B] hover:border-[#8E939E] cursor-pointer"
                >
                  {c.city}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
