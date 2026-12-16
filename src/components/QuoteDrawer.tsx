import { useState } from 'react';
import { Send, Sparkles, Trash2, X } from 'lucide-react';
import type { MemberId, MemberProfile, QuoteSpeaker, SweetQuote } from '../types';
import { api } from '../lib/api';

interface QuoteDrawerProps {
  open: boolean;
  onClose: () => void;
  enabled: boolean;
  onToggleEnabled: () => void;
  currentUserId: MemberId;
  members: MemberProfile[];
  quotes: SweetQuote[];
  onCreated: (quote: SweetQuote) => Promise<void>;
  onDeleted: () => Promise<void>;
}

export function QuoteDrawer({
  open,
  onClose,
  enabled,
  onToggleEnabled,
  currentUserId,
  members,
  quotes,
  onCreated,
  onDeleted,
}: QuoteDrawerProps) {
  const [speaker, setSpeaker] = useState<QuoteSpeaker>(currentUserId);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const meName = members.find((m) => m.id === 'me')?.name || '小朴';
  const partnerName = members.find((m) => m.id === 'partner')?.name || '爱宝';

  const getSpeakerName = (sp: QuoteSpeaker) => {
    if (sp === 'me') return meName;
    if (sp === 'partner') return partnerName;
    return '我们';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      const created = await api.createQuote({ speaker, content: content.trim() });
      setContent('');
      await onCreated(created);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#18191B]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-[410px] polaroid-card rounded-3xl p-5 space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#9E6367]" />
            <h3 className="font-editorial font-bold text-base text-[#18191B]">浪漫星语弹幕</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 弹幕开关 */}
        <div className="flex items-center justify-between rounded-2xl bg-[#F2F3F5] border border-[#E2E3E8] px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold text-[#18191B]">星空飘屏弹幕</div>
            <div className="text-[11px] text-[#5E626B]">把甜蜜对话轻轻飘在星空背景上</div>
          </div>
          <button
            type="button"
            onClick={onToggleEnabled}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
              enabled ? 'bg-[#1C1D20]' : 'bg-[#D2D5DD]'
            }`}
            aria-label="切换星语弹幕"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-[#FAFAFB] transition-transform ${
                enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 添加一条甜蜜语录 */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#5E626B] mr-1">署名：</span>
            {(
              [
                { id: 'me', label: meName },
                { id: 'partner', label: partnerName },
                { id: 'both', label: '我们' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSpeaker(opt.id)}
                className={`px-3 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                  speaker === opt.id
                    ? 'bg-[#1C1D20] text-[#FAFAFB] border-[#1C1D20]'
                    : 'bg-[#F2F3F5] text-[#5E626B] border-[#E2E3E8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={60}
              placeholder="写一句想让它一直在星空飘过的甜蜜话..."
              className="flex-1 rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
            />
            <button
              type="submit"
              disabled={!content.trim() || submitting}
              className="p-2.5 rounded-xl bg-[#1C1D20] disabled:bg-[#C8CBD3] text-[#FAFAFB] cursor-pointer"
              title="发射星语弹幕"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {/* 已有甜蜜语录列表 */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          <div className="text-[11px] font-medium text-[#5E626B]">
            已收录的甜蜜语录 ({quotes.length})
          </div>
          {quotes.map((q) => (
            <div
              key={q.id}
              className="flex items-start justify-between gap-2 rounded-2xl bg-[#F2F3F5]/80 border border-[#E2E3E8] px-3 py-2"
            >
              <div className="text-xs leading-relaxed">
                <span className="font-semibold text-[#9E6367] mr-1.5">
                  {getSpeakerName(q.speaker)}:
                </span>
                <span className="text-[#18191B]">{q.content}</span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteQuote(q.id);
                  await onDeleted();
                }}
                className="p-1 text-[#A4A9B3] hover:text-[#9E6367] shrink-0 cursor-pointer"
                title="删除"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
