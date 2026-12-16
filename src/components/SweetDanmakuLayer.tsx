import { useEffect, useMemo, useRef, useState } from 'react';
import type { MemberProfile, PokeRecord, QuoteSpeaker, SweetQuote } from '../types';

interface SweetDanmakuLayerProps {
  enabled: boolean;
  quotes: SweetQuote[];
  recentPokes?: PokeRecord[];
  members: MemberProfile[];
  instantQuote?: SweetQuote | null;
}

interface ActiveDanmaku {
  uid: number;
  speakerLabel: string;
  speaker: QuoteSpeaker;
  content: string;
  topPct: number;
  durationSec: number;
  highlight: boolean;
}

const LANE_TOPS = [11, 21, 70, 80];

// 浪漫星语弹幕层：磨砂玻璃情书胶囊错落飘过星空背景，pointer-events-none 不遮挡交互
export function SweetDanmakuLayer({
  enabled,
  quotes,
  recentPokes = [],
  members,
  instantQuote,
}: SweetDanmakuLayerProps) {
  const [items, setItems] = useState<ActiveDanmaku[]>([]);
  const laneRef = useRef(0);
  const poolIndexRef = useRef(0);

  const getSpeakerLabel = (speaker: QuoteSpeaker) => {
    if (speaker === 'both') return '我们';
    return members.find((m) => m.id === speaker)?.name || (speaker === 'me' ? '小朴' : '爱宝');
  };

  // 将甜蜜对话与最近戳一戳留言合并成轮播弹幕池
  const pool = useMemo(() => {
    const base = quotes.map((q) => ({
      speaker: q.speaker,
      content: q.content,
    }));
    const pokeItems = recentPokes
      .filter((p) => p.message && !p.message.includes('冒烟测试'))
      .slice(0, 4)
      .map((p) => ({
        speaker: p.from_id as QuoteSpeaker,
        content: p.message,
      }));
    return [...base, ...pokeItems];
  }, [quotes, recentPokes]);

  const emitDanmaku = (speaker: QuoteSpeaker, content: string, highlight = false) => {
    const uid = Date.now() + Math.random();
    const topPct = LANE_TOPS[laneRef.current % LANE_TOPS.length] + (Math.random() * 2.5 - 1.2);
    laneRef.current += 1;
    const durationSec = highlight ? 12.5 : 12.5 + Math.random() * 3.5;

    setItems((prev) => [
      ...prev.slice(-10),
      {
        uid,
        speakerLabel: getSpeakerLabel(speaker),
        speaker,
        content,
        topPct,
        durationSec,
        highlight,
      },
    ]);

    setTimeout(() => {
      setItems((prev) => prev.filter((it) => it.uid !== uid));
    }, durationSec * 1000 + 200);
  };

  // 定时轮播飘过
  useEffect(() => {
    if (!enabled || pool.length === 0) {
      setItems([]);
      return;
    }

    // 首屏立刻飘出两条错落弹幕，让用户不用等太久
    const t1 = setTimeout(() => {
      const first = pool[poolIndexRef.current % pool.length];
      poolIndexRef.current += 1;
      emitDanmaku(first.speaker, first.content);
    }, 500);

    const t2 = setTimeout(() => {
      if (pool.length > 1) {
        const second = pool[poolIndexRef.current % pool.length];
        poolIndexRef.current += 1;
        emitDanmaku(second.speaker, second.content);
      }
    }, 2200);

    const interval = setInterval(() => {
      const next = pool[poolIndexRef.current % pool.length];
      poolIndexRef.current += 1;
      emitDanmaku(next.speaker, next.content);
    }, 3300);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(interval);
    };
  }, [enabled, pool]);

  // 新增语录时立刻发射一条高亮玫瑰金描边弹幕
  useEffect(() => {
    if (!enabled || !instantQuote) return;
    emitDanmaku(instantQuote.speaker, instantQuote.content, true);
  }, [instantQuote, enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden select-none"
    >
      {items.map((item) => (
        <div
          key={item.uid}
          style={{
            top: `${item.topPct}%`,
            left: 0,
            animationDuration: `${item.durationSec}s`,
          }}
          className={`animate-danmaku-glide fixed whitespace-nowrap inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-sm ${
            item.highlight
              ? 'bg-[#FAFAFB]/95 border border-[#A85D63]/70 shadow-[#A85D63]/15'
              : 'bg-[#FAFAFB]/78 border border-[#E2E3E8]/90'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              item.speaker === 'me'
                ? 'bg-[#9E6367]'
                : item.speaker === 'partner'
                  ? 'bg-[#4F5D57]'
                  : 'bg-[#C6A47E]'
            }`}
          />
          <span className="text-[11px] font-medium text-[#5E626B]">{item.speakerLabel}</span>
          <span className="text-xs text-[#18191B] font-normal tracking-wide">{item.content}</span>
          <span className="text-[10px] text-[#C6A47E]">✦</span>
        </div>
      ))}
    </div>
  );
}
