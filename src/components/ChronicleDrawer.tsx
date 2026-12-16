import { useState } from 'react';
import { GitCommitHorizontal, Plus, Trash2, X } from 'lucide-react';
import type { ChronicleEntry, ChronicleTag, MemberId, MemberProfile } from '../types';
import { api } from '../lib/api';

interface ChronicleDrawerProps {
  open: boolean;
  onClose: () => void;
  currentUserId: MemberId;
  members: MemberProfile[];
  chronicles: ChronicleEntry[];
  onUpdated: () => Promise<void>;
}

const TAG_META: Record<ChronicleTag, { label: string; style: string }> = {
  INIT: {
    label: 'INIT 初始提交',
    style: 'bg-[#F2F3F5] text-[#5E626B] border-[#E2E3E8]',
  },
  FEAT: {
    label: 'FEAT 新增回忆',
    style: 'bg-[#EAEFED] text-[#4F5D57] border-[#D5DFDA]',
  },
  FIX: {
    label: 'FIX 修复小插曲',
    style: 'bg-[#F3EFE8] text-[#7D664E] border-[#E4DDD1]',
  },
  MILESTONE: {
    label: 'MILESTONE 里程碑',
    style: 'bg-[#F2EBEB] text-[#9E6367] border-[#E2D6D7]',
  },
};

function suggestNextVersion(latest?: string): string {
  if (!latest) return 'v1.0.1';
  const match = latest.match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return 'v1.1.0';
  return `v${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

export function ChronicleDrawer({
  open,
  onClose,
  currentUserId,
  members,
  chronicles,
  onUpdated,
}: ChronicleDrawerProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [version, setVersion] = useState(() => suggestNextVersion(chronicles[0]?.version));
  const [tag, setTag] = useState<ChronicleTag>('FEAT');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const getMemberName = (id: MemberId) => members.find((m) => m.id === id)?.name || id;

  const handleOpenComposer = () => {
    setVersion(suggestNextVersion(chronicles[0]?.version));
    setComposerOpen((v) => !v);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      await api.createChronicle({
        version: version.trim() || 'v1.0.1',
        tag,
        event_date: eventDate,
        title: title.trim(),
        content: content.trim(),
        created_by: currentUserId,
      });
      setTitle('');
      setContent('');
      setComposerOpen(false);
      await onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#18191B]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-[420px] polaroid-card rounded-3xl p-5 space-y-4 max-h-[86vh] flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <GitCommitHorizontal className="w-4 h-4 text-[#9E6367]" />
              <h3 className="font-editorial font-bold text-base text-[#18191B]">
                更新日志 · 恋爱编年录
              </h3>
            </div>
            <p className="text-[11px] text-[#5E626B] mt-0.5">
              以版本号为刻度，记录我们的每一次共同迭代
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 发布新版本按钮 */}
        <button
          type="button"
          onClick={handleOpenComposer}
          className="w-full rounded-2xl bg-[#1C1D20] text-[#FAFAFB] py-2.5 px-4 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{composerOpen ? '收起发布表单' : '发布新版本（记录今天的大事）'}</span>
        </button>

        {/* 发布新版本表单 */}
        {composerOpen && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-[#F2F3F5] border border-[#E2E3E8] p-3.5 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10px] text-[#5E626B]">版本号</span>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="v1.0.1"
                  className="mt-0.5 w-full rounded-xl border border-[#E2E3E8] bg-[#FAFAFB] px-2.5 py-1.5 font-mono text-xs text-[#18191B] outline-none focus:border-[#5E626B]"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-[#5E626B]">发生日期</span>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="mt-0.5 w-full rounded-xl border border-[#E2E3E8] bg-[#FAFAFB] px-2.5 py-1.5 text-xs text-[#18191B] outline-none focus:border-[#5E626B]"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TAG_META) as ChronicleTag[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTag(t)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono border cursor-pointer ${
                    tag === t
                      ? 'bg-[#1C1D20] text-[#FAFAFB] border-[#1C1D20]'
                      : 'bg-[#FAFAFB] text-[#5E626B] border-[#E2E3E8]'
                  }`}
                >
                  {TAG_META[t].label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="更新标题（例如：FEAT · 第一次一起跨年看烟花）"
              className="w-full rounded-xl border border-[#E2E3E8] bg-[#FAFAFB] px-3 py-2 text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
            />

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={2}
              placeholder="详细 Release Notes（发生了什么小故事或心情）..."
              className="w-full rounded-xl border border-[#E2E3E8] bg-[#FAFAFB] px-3 py-2 text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
            />

            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="w-full rounded-xl bg-[#9E6367] disabled:bg-[#C8CBD3] text-[#FAFAFB] py-2 text-xs font-medium cursor-pointer"
            >
              {submitting ? '正在写入编年录...' : 'Commit 这段回忆'}
            </button>
          </form>
        )}

        {/* 时间轴列表 */}
        <div className="flex-1 overflow-y-auto pr-1 pt-1">
          <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[6.5px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[#E2E3E8]">
            {chronicles.map((entry, idx) => {
              const meta = TAG_META[entry.tag] || TAG_META.FEAT;
              return (
                <div key={entry.id} className="relative">
                  {/* 时间轴节点 */}
                  <span
                    className={`absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-[#FAFAFB] ${
                      idx === 0 ? 'bg-[#9E6367]' : 'bg-[#5E626B]'
                    }`}
                  />

                  <div className="rounded-2xl bg-[#F2F3F5]/80 border border-[#E2E3E8] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[#18191B] bg-[#FAFAFB] border border-[#E2E3E8] px-2 py-0.5 rounded-md">
                          {entry.version}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${meta.style}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteChronicle(entry.id);
                          await onUpdated();
                        }}
                        className="p-1 text-[#A4A9B3] hover:text-[#9E6367] cursor-pointer"
                        title="删除记录"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <h4 className="font-editorial text-sm font-bold text-[#18191B] leading-snug">
                      {entry.title}
                    </h4>

                    {entry.content && (
                      <p className="text-xs text-[#5E626B] leading-relaxed">{entry.content}</p>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-[#8E939E] pt-1">
                      <span className="font-mono">{entry.event_date}</span>
                      <span>by {getMemberName(entry.created_by)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
