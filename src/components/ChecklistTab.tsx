import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { ChecklistCategory, MemberId, MemberProfile, SharedItem } from '../types';
import { api } from '../lib/api';

interface ChecklistTabProps {
  currentUserId: MemberId;
  members: MemberProfile[];
  items: SharedItem[];
  onUpdated: () => Promise<void>;
}

const CATEGORIES: Array<{ id: 'all' | ChecklistCategory; label: string; emoji: string }> = [
  { id: 'all', label: '全部', emoji: '✨' },
  { id: 'food', label: '想吃', emoji: '🍜' },
  { id: 'date', label: '约会', emoji: '🎡' },
  { id: 'movie', label: '观影', emoji: '🎬' },
  { id: 'wish', label: '愿望', emoji: '💌' },
];

export function ChecklistTab({
  currentUserId,
  members,
  items,
  onUpdated,
}: ChecklistTabProps) {
  const [activeCat, setActiveCat] = useState<'all' | ChecklistCategory>('all');
  const [newCategory, setNewCategory] = useState<ChecklistCategory>('food');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [showCompleted, setShowCompleted] = useState(true);

  const getMemberName = (id: MemberId) => members.find((m) => m.id === id)?.name || id;
  const getCatEmoji = (cat: ChecklistCategory) =>
    CATEGORIES.find((c) => c.id === cat)?.emoji || '✨';

  const filtered = activeCat === 'all' ? items : items.filter((i) => i.category === activeCat);
  const pendingItems = filtered.filter((i) => !i.completed);
  const completedItems = filtered.filter((i) => i.completed);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.createItem({
      category: activeCat === 'all' ? newCategory : activeCat,
      title: title.trim(),
      note: note.trim(),
      created_by: currentUserId,
    });
    setTitle('');
    setNote('');
    await onUpdated();
  };

  const handleToggle = async (item: SharedItem) => {
    await api.updateItem(item.id, { completed: !item.completed });
    await onUpdated();
  };

  const handleDelete = async (id: number) => {
    await api.deleteItem(id);
    await onUpdated();
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCat(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
              activeCat === cat.id
                ? 'bg-[#1C1D20] text-[#FAFAFB] border-[#1C1D20]'
                : 'bg-[#FAFAFB] text-[#5E626B] border-[#E2E3E8] hover:border-[#8E939E]'
            }`}
          >
            {cat.emoji} {cat.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleAdd} className="polaroid-card rounded-3xl p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          {activeCat === 'all' && (
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ChecklistCategory)}
              className="rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-2.5 py-2 text-xs text-[#18191B] outline-none"
            >
              <option value="food">🍜 想吃</option>
              <option value="date">🎡 约会</option>
              <option value="movie">🎬 观影</option>
              <option value="wish">💌 愿望</option>
            </select>
          )}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="记下一件下次见面想一起做的事..."
            className="flex-1 rounded-xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 text-sm text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
          />
          <button
            type="submit"
            className="p-2.5 rounded-xl bg-[#1C1D20] text-[#FAFAFB] hover:bg-[#0E0F11] active:scale-95 transition-all cursor-pointer"
            title="添加到清单"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="备注（可选，比如想去的店名或小约定）"
          className="w-full rounded-xl border border-[#E2E3E8]/80 bg-[#F2F3F5]/75 px-3 py-1.5 text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
        />
      </form>

      <div className="space-y-2.5">
        {pendingItems.length === 0 ? (
          <div className="polaroid-card rounded-3xl p-6 text-center text-xs text-[#5E626B]">
            这个分类下暂时空空的，快加一个新约定吧
          </div>
        ) : (
          pendingItems.map((item) => (
            <div
              key={item.id}
              className="polaroid-card rounded-2xl px-3.5 py-3 flex items-start gap-3"
            >
              <button
                type="button"
                onClick={() => handleToggle(item)}
                className="mt-0.5 w-5 h-5 rounded-full border-2 border-[#C7CAD2] hover:border-[#4F5D57] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                aria-label="标记完成"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs">{getCatEmoji(item.category)}</span>
                  <span className="text-sm font-medium text-[#18191B] break-words">
                    {item.title}
                  </span>
                </div>
                {item.note && (
                  <p className="text-xs text-[#5E626B] mt-0.5 break-words">{item.note}</p>
                )}
                <div className="text-[10px] text-[#8E939E] mt-1">
                  由 {getMemberName(item.created_by)} 添加
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="p-1 text-[#A4A9B3] hover:text-[#9E6367] cursor-pointer"
                title="删除"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {completedItems.length > 0 && (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className="flex items-center gap-1 text-xs font-medium text-[#5E626B] px-1 mb-2 cursor-pointer"
          >
            {showCompleted ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            <span>已完成 ({completedItems.length})</span>
          </button>

          {showCompleted && (
            <div className="space-y-2 opacity-80">
              {completedItems.map((item) => (
                <div
                  key={item.id}
                  className="polaroid-card rounded-2xl px-3.5 py-2.5 flex items-center gap-3 bg-[#F2F3F5]"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className="w-5 h-5 rounded-full bg-[#4F5D57] text-[#FAFAFB] flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="取消完成"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-[#5E626B] line-through truncate">
                      {getCatEmoji(item.category)} {item.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1 text-[#A4A9B3] hover:text-[#9E6367] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
