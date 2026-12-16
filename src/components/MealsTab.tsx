import { useEffect, useState } from 'react';
import {
  Camera,
  ExternalLink,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { MealPost, MemberId, MemberProfile, PlaceCandidate } from '../types';
import { api } from '../lib/api';
import { buildAppleMapsUrl, formatRelativeTime } from '../lib/format';

interface MealsTabProps {
  currentUserId: MemberId;
  members: MemberProfile[];
  meals: MealPost[];
  onUpdated: () => Promise<void>;
}

async function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('图片读取失败'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
}

export function MealsTab({ currentUserId, members, meals, onUpdated }: MealsTabProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [photoBase64, setPhotoBase64] = useState('');
  const [caption, setCaption] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<PlaceCandidate[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceCandidate | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});

  const me = members.find((m) => m.id === currentUserId);
  const getMemberName = (id: MemberId) => members.find((m) => m.id === id)?.name || id;

  useEffect(() => {
    if (!composerOpen) return;
    const q = placeQuery.trim();
    if (!q || (selectedPlace && q === selectedPlace.name)) {
      setPlaceResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const places = await api.searchPlaces(q, me?.lat, me?.lng);
        setPlaceResults(places);
      } catch {
        setPlaceResults([]);
      } finally {
        setSearchingPlaces(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [placeQuery, composerOpen, selectedPlace, me?.lat, me?.lng]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToBase64(file);
    setPhotoBase64(compressed);
  };

  const handleUseCurrentCoords = () => {
    if (!navigator.geolocation) {
      if (me) {
        setSelectedPlace({
          name: placeQuery.trim() || `${me.city}附近小店`,
          address: me.city,
          lat: me.lat,
          lng: me.lng,
        });
      }
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedPlace({
          name: placeQuery.trim() || '当前位置干饭',
          address: 'GPS 已标记',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        if (me) {
          setSelectedPlace({
            name: placeQuery.trim() || `${me.city}干饭打卡`,
            address: me.city,
            lat: me.lat,
            lng: me.lng,
          });
        }
      },
      { timeout: 5000 }
    );
  };

  const handlePublish = async () => {
    if (!photoBase64 || submitting) return;
    setSubmitting(true);
    try {
      const placeName = selectedPlace?.name || placeQuery.trim();
      const placeAddress = selectedPlace?.address || (placeName && me ? me.city : '');
      const lat = selectedPlace?.lat ?? (placeName && me ? me.lat : null);
      const lng = selectedPlace?.lng ?? (placeName && me ? me.lng : null);

      await api.createMeal({
        member_id: currentUserId,
        photo_base64: photoBase64,
        caption,
        place_name: placeName,
        place_address: placeAddress,
        lat,
        lng,
      });

      setPhotoBase64('');
      setCaption('');
      setPlaceQuery('');
      setSelectedPlace(null);
      setPlaceResults([]);
      setComposerOpen(false);
      await onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendComment = async (postId: number) => {
    const content = (commentInputs[postId] || '').trim();
    if (!content) return;
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    await api.addComment(postId, currentUserId, content);
    await onUpdated();
  };

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="font-editorial text-lg font-bold text-[#18191B]">今日干饭拍立得</h2>
          <p className="text-xs text-[#5E626B]">点地点标签可直接打开 Apple 地图看在哪吃</p>
        </div>
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#1C1D20] text-[#FAFAFB] text-xs font-medium shadow-xs active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>记一顿</span>
        </button>
      </div>

      {meals.length === 0 ? (
        <div className="polaroid-card rounded-3xl p-8 text-center text-sm text-[#5E626B]">
          还没有干饭记录，快拍下今天的第一顿分享给对方吧
        </div>
      ) : (
        <div className="space-y-6">
          {meals.map((meal, idx) => (
            <article
              key={meal.id}
              className={`polaroid-card rounded-2xl p-3.5 pb-4 relative ${
                idx % 2 === 0 ? 'rotate-[0.35deg]' : '-rotate-[0.35deg]'
              }`}
            >
              <div
                className={`w-20 h-3.5 rounded-xs absolute -top-2 left-1/2 -translate-x-1/2 ${
                  idx % 2 === 0 ? 'washi-tape' : 'washi-tape-mint'
                }`}
              />

              <div className="rounded-xl overflow-hidden bg-[#F2F3F5] border border-[#E2E3E8] aspect-[4/3]">
                <img
                  src={meal.photo_url}
                  alt={meal.caption || '干饭打卡'}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center border ${
                      meal.member_id === 'me'
                        ? 'bg-[#F2EBEB] text-[#9E6367] border-[#E2D6D7]'
                        : 'bg-[#EAEFED] text-[#4F5D57] border-[#D5DFDA]'
                    }`}
                  >
                    {getMemberName(meal.member_id).slice(0, 1)}
                  </span>
                  <span className="text-xs font-semibold text-[#18191B]">
                    {getMemberName(meal.member_id)}
                  </span>
                  <span className="text-[11px] text-[#8E939E]">
                    · {formatRelativeTime(meal.created_at)}
                  </span>
                </div>

                {meal.member_id === currentUserId && (
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteMeal(meal.id);
                      await onUpdated();
                    }}
                    title="删除这条打卡"
                    className="p-1 text-[#8E939E] hover:text-[#9E6367] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {meal.caption && (
                <p className="mt-2 text-sm text-[#18191B] leading-relaxed">{meal.caption}</p>
              )}

              {meal.place_name && (
                <div className="mt-2.5">
                  {meal.lat !== null && meal.lng !== null ? (
                    <a
                      href={buildAppleMapsUrl(meal.place_name, meal.lat, meal.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F3F5] border border-[#E2E3E8] text-xs text-[#18191B] hover:border-[#8E939E] transition-colors max-w-full"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#9E6367] shrink-0" />
                      <span className="font-medium truncate">{meal.place_name}</span>
                      {meal.place_address && (
                        <span className="text-[11px] text-[#5E626B] truncate hidden sm:inline">
                          ({meal.place_address})
                        </span>
                      )}
                      <ExternalLink className="w-3 h-3 text-[#8E939E] shrink-0" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F3F5] border border-[#E2E3E8] text-xs text-[#18191B]">
                      <MapPin className="w-3.5 h-3.5 text-[#9E6367]" />
                      <span>{meal.place_name}</span>
                    </span>
                  )}
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-dashed border-[#E2E3E8] space-y-2">
                {meal.comments.length > 0 && (
                  <div className="space-y-1.5">
                    {meal.comments.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-start justify-between gap-2 text-xs bg-[#F2F3F5] rounded-xl px-2.5 py-1.5"
                      >
                        <div className="leading-relaxed">
                          <span className="font-semibold text-[#9E6367] mr-1.5">
                            {getMemberName(c.member_id)}:
                          </span>
                          <span className="text-[#18191B]">{c.content}</span>
                        </div>
                        {c.member_id === currentUserId && (
                          <button
                            type="button"
                            onClick={async () => {
                              await api.deleteComment(c.id);
                              await onUpdated();
                            }}
                            className="text-[#8E939E] hover:text-[#9E6367] shrink-0 mt-0.5 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendComment(meal.id);
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="flex-1 flex items-center gap-1.5 rounded-xl bg-[#F2F3F5] border border-[#E2E3E8] px-2.5 py-1.5 focus-within:border-[#5E626B]">
                    <MessageCircle className="w-3.5 h-3.5 text-[#8E939E] shrink-0" />
                    <input
                      type="text"
                      value={commentInputs[meal.id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [meal.id]: e.target.value }))
                      }
                      placeholder="夸一句或问问好不好吃..."
                      className="w-full bg-transparent text-xs text-[#18191B] placeholder:text-[#8E939E] outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-[#F2EBEB] text-[#9E6367] hover:bg-[#1C1D20] hover:text-[#FAFAFB] transition-colors cursor-pointer"
                    title="发送评论"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}

      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-[#18191B]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[410px] polaroid-card rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial font-bold text-base text-[#18191B]">拍一张干饭拍立得</h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1 rounded-full text-[#5E626B] hover:bg-[#F2F3F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block rounded-2xl border-2 border-dashed border-[#D3D6DE] bg-[#F2F3F5] overflow-hidden cursor-pointer hover:border-[#8E939E] transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {photoBase64 ? (
                <img src={photoBase64} alt="预览" className="w-full max-h-56 object-cover" />
              ) : (
                <div className="py-9 flex flex-col items-center justify-center text-[#5E626B] gap-2">
                  <Camera className="w-7 h-7 text-[#9E6367]" />
                  <span className="text-xs font-medium">点击拍照或从相册选择美食照</span>
                </div>
              )}
            </label>

            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={2}
              placeholder="味道怎么样？写两句分享给对方..."
              className="w-full rounded-2xl border border-[#E2E3E8] bg-[#F2F3F5] px-3.5 py-2.5 text-sm text-[#18191B] placeholder:text-[#8E939E] outline-none focus:border-[#5E626B]"
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5E626B]">添加吃饭地点（选填）</span>
                <button
                  type="button"
                  onClick={handleUseCurrentCoords}
                  className="text-[11px] text-[#9E6367] hover:underline cursor-pointer"
                >
                  用当前坐标标记
                </button>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-[#E2E3E8] bg-[#F2F3F5] px-3 py-2 focus-within:border-[#5E626B]">
                <Search className="w-4 h-4 text-[#8E939E] shrink-0" />
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => {
                    setPlaceQuery(e.target.value);
                    setSelectedPlace(null);
                  }}
                  placeholder="搜店名关键词，比如：老友粉 / 校门口"
                  className="w-full bg-transparent text-sm text-[#18191B] placeholder:text-[#8E939E] outline-none"
                />
                {placeQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlaceQuery('');
                      setSelectedPlace(null);
                      setPlaceResults([]);
                    }}
                    className="text-[#8E939E]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {selectedPlace && (
                <div className="text-xs text-[#4F5D57] bg-[#EAEFED] border border-[#D5DFDA] rounded-xl px-3 py-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    已选：{selectedPlace.name} ({selectedPlace.address})
                  </span>
                </div>
              )}

              {searchingPlaces && (
                <div className="text-xs text-[#8E939E] px-1">正在搜索附近地点...</div>
              )}

              {placeResults.length > 0 && (
                <div className="rounded-2xl border border-[#E2E3E8] bg-[#FAFAFB] divide-y divide-[#ECEEF2] max-h-40 overflow-y-auto">
                  {placeResults.map((p, i) => (
                    <button
                      key={`${p.name}-${i}`}
                      type="button"
                      onClick={() => {
                        setSelectedPlace(p);
                        setPlaceQuery(p.name);
                        setPlaceResults([]);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#F2F3F5] cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#18191B]">{p.name}</div>
                      <div className="text-[11px] text-[#5E626B] truncate">{p.address}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!photoBase64 || submitting}
              onClick={handlePublish}
              className="w-full rounded-2xl bg-[#1C1D20] disabled:bg-[#C8CBD3] text-[#FAFAFB] font-medium py-3 cursor-pointer transition-colors"
            >
              {submitting ? '正在洗印拍立得...' : '贴到食记墙上'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
