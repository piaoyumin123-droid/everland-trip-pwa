import { useState } from 'react';
import { Camera, Edit3, GitCommitHorizontal, Plus, Trash2, X } from 'lucide-react';
import type { ChronicleEntry, ChronicleTag, MemberId, MemberProfile } from '../types';
import { api } from '../lib/api';
import { compressImageToBase64 } from '../lib/image';

interface TimelineTabProps {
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

export function TimelineTab({
  currentUserId,
  members,
  chronicles,
  onUpdated,
}: TimelineTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ChronicleEntry | null>(null);

  const [version, setVersion] = useState('');
  const [tag, setTag] = useState<ChronicleTag>('FEAT');
  const [eventDate, setEventDate] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  const [existingPhotoUrl, setExistingPhotoUrl] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const getMemberName = (id: MemberId) => members.find((m) => m.id === id)?.name || id;

  const openCreateModal = () => {
    setEditingEntry(null);
    setVersion(suggestNextVersion(chronicles[0]?.version));
    setTag('FEAT');
    setEventDate(new Date().toISOString().slice(0, 10));
    setTitle('');
    setContent('');
    setPhotoBase64('');
    setExistingPhotoUrl('');
    setRemovePhoto(false);
    setModalOpen(true);
  };

  const openEditModal = (entry: ChronicleEntry) => {
    setEditingEntry(entry);
    setVersion(entry.version);
    setTag(entry.tag);
    setEventDate(entry.event_date);
    setTitle(entry.title);
    setContent(entry.content);
    setPhotoBase64('');
    setExistingPhotoUrl(entry.photo_url || '');
    setRemovePhoto(false);
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToBase64(file);
    setPhotoBase64(compressed);
    setRemovePhoto(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      if (editingEntry) {
        await api.updateChronicle(editingEntry.id, {
          version: version.trim() || editingEntry.version,
          tag,
          event_date: eventDate || editingEntry.event_date,
          title: title.trim(),
          content: content.trim(),
          ...(photoBase64 ? { photo_base64: photoBase64 } : {}),
          ...(removePhoto ? { remove_photo: true } : {}),
        });
      } else {
        await api.createChronicle({
          version: version.trim() || 'v1.0.1',
          tag,
          event_date: eventDate || new Date().toISOString().slice(0, 10),
          title: title.trim(),
          content: content.trim(),
          ...(photoBase64 ? { photo_base64: photoBase64 } : {}),
          created_by: currentUserId,
        });
      }
      setModalOpen(false);
      await onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  const previewUrl = photoBase64 || (!removePhoto ? existingPhotoUrl : '');

  return (
    <div className="space-y-5 pb-6">
      {/* 顶部标题与发布按钮 */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="font-editorial text-lg font-bold text-[#18191B] flex items-center gap-1.5">
            <GitCommitHorizontal className="w-4 h-4 text-[#9E6367]" />
            <span>时光 · 恋爱编年录</span>
          </h2>
          <p className="text-xs text-[#5E626B]">双方都能写文案、传照片与随时编辑</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#1C1D20] text-[#FAFAFB] text-xs font-medium shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>记一笔</span>
        </button>
      </div>

      {/* 垂直时间轴列表 */}
      {chronicles.length === 0 ? (
        <div className="polaroid-card rounded-3xl p-8 text-center text-sm text-[#5E626B]">
          还没有时光记录，点右上角发布你们的第一个版本吧
        </div>
      ) : (
        <div className="relative pl-5 space-y-5 before:content-[''] before:absolute before:left-[6.5px] before:top-3 before:bottom-3 before:w-[1.5px] before:bg-[#D5D7DE]">
          {chronicles.map((entry, idx) => {
            const meta = TAG_META[entry.tag] || TAG_META.FEAT;
            return (
              <article key={entry.id} className="relative">
                {/* 轴线节点 */}
                <span
                  className={`absolute -left-5 top-4 w-3.5 h-3.5 rounded-full border-2 border-[#FAFAFB] shadow-xs ${
                    idx === 0 ? 'bg-[#9E6367]' : 'bg-[#5E626B]'
                  }`}
                />

                <div className="polaroid-card rounded-2xl p-4 space-y-2.5">
                  {/* 顶部版本号 + 标签 + 双方可编辑/删除按钮 */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-[#18191B] bg-[#F2F3F5] border border-[#E2E3E8] px-2 py-0.5 rounded-md">
                        {entry.version}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${meta.style}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(entry)}
                        title="编辑这条记录"
                        className="p-1.5 rounded-full text-[#5E626B] hover:bg-[#F2F3F5] hover:text-[#18191B] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteChronicle(entry.id);
                          await onUpdated();
                        }}
                        title="删除这条记录"
                        className="p-1.5 rounded-full text-[#A4A9B3] hover:bg-[#F2F3F5] hover:text-[#9E6367] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 照片展示 */}
                  {entry.photo_url && (
                    <div className="rounded-xl overflow-hidden bg-[#F2F3F5] border border-[#E2E3E8] aspect-[4/3]">
                      <img
                        src={entry.photo_url}
                        alt={entry.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {/* 标题与文案 */}
                  <div>
                    <h3 className="font-editorial text-[15px] font-bold text-[#18191B] leading-snug">
                      {entry.title}
                    </h3>
                    {entry.content && (
                      <p className="text-xs text-[#5E626B] leading-relaxed mt-1 whitespace-pre-line">
                        {entry.content}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[#8E939E] pt-1 border-t border-dashed border-[#E2E3E8]">
                    <span className="font-mono">{entry.event_date}</span>
                    <span>by {getMemberName(entry.created_by)}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 发布 / 编辑共用弹窗 */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#18191B]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[410px] polaroid-card rounded-3xl p-5 space-y-3.5 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial font-bold text-base text-[#18191B]">
                {editingEntry ? '编辑这段时光' : '发布新版本回忆'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              {/* 照片上传/替换/移除 */}
              <div className="relative">
                <label className="block rounded-2xl border-2 border-dashed border-[#D3D6DE] bg-[#F2F3F5] overflow-hidden cursor-pointer hover:border-[#8E939E] transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="时间轴照片预览"
                      className="w-full max-h-52 object-cover"
                    />
                  ) : (
                    <div className="py-6 flex flex-col items-center justify-center text-[#5E626B] gap-1.5">
                      <Camera className="w-6 h-6 text-[#9E6367]" />
                      <span className="text-xs font-medium">点击上传一张照片（选填）</span>
                    </div>
                  )}
                </label>

                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoBase64('');
                      setRemovePhoto(true);
                    }}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-[#18191B]/75 text-[#FAFAFB] text-[10px] cursor-pointer"
                  >
                    移除照片
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] text-[#5E626B]">版本号</span>
                  <input
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="v1.0.1"
                    className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-2.5 py-1.5 font-mono text-xs text-[#18191B] outline-none focus:border-[#5E626B]"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#5E626B]">日期</span>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-2.5 py-1.5 text-xs text-[#18191B] outline-none focus:border-[#5E626B]"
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
                        : 'bg-[#F2F3F5] text-[#5E626B] border-[#E2E3E8]'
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
                placeholder="标题（例如：第一次一起去看海）"
                className="w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-sm text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
              />

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                placeholder="写下这段时光的小故事或心情..."
                className="w-full rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
              />

              <button
                type="submit"
                disabled={!title.trim() || submitting}
                className="w-full rounded-2xl bg-[#1C1D20] disabled:bg-[#C8CBD3] text-[#FAFAFB] font-medium py-3 text-sm cursor-pointer"
              >
                {submitting
                  ? '正在保存...'
                  : editingEntry
                    ? '保存修改'
                    : 'Commit 到时光轴'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
