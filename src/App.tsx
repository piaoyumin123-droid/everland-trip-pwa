import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CheckSquare,
  GitCommitHorizontal,
  Heart,
  RefreshCw,
  Sparkles,
  Utensils,
} from 'lucide-react';
import type { BootstrapPayload, MemberId, SweetQuote } from './types';
import { api } from './lib/api';
import { isDemoMode, resetDemoData } from './lib/demoApi';
import { IdentityGate } from './components/IdentityGate';
import { HomeTab } from './components/HomeTab';
import { MealsTab } from './components/MealsTab';
import { TimelineTab } from './components/TimelineTab';
import { ChecklistTab } from './components/ChecklistTab';
import { AmbientBackground } from './components/AmbientBackground';
import { ClickEffectLayer } from './components/ClickEffectLayer';
import { SweetDanmakuLayer } from './components/SweetDanmakuLayer';
import { QuoteDrawer } from './components/QuoteDrawer';

type TabKey = 'home' | 'meals' | 'timeline' | 'checklist';

const STORAGE_KEY = 'aibao_park_identity';
const DANMAKU_KEY = 'aibao_park_danmaku_enabled';

export function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    return t === 'home' || t === 'meals' || t === 'timeline' || t === 'checklist' ? t : 'home';
  });
  const [danmakuOpen, setDanmakuOpen] = useState(false);
  const [instantQuote, setInstantQuote] = useState<SweetQuote | null>(null);
  const [danmakuEnabled, setDanmakuEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(DANMAKU_KEY);
    return saved !== 'false';
  });
  const [currentUserId, setCurrentUserId] = useState<MemberId | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'me' || saved === 'partner') return saved;
    return isDemoMode ? 'me' : null;
  });

  const loadAll = useCallback(async () => {
    try {
      const payload = await api.bootstrap();
      setData(payload);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSelectIdentity = (id: MemberId) => {
    localStorage.setItem(STORAGE_KEY, id);
    setCurrentUserId(id);
  };

  const handleToggleIdentity = () => {
    const next: MemberId = currentUserId === 'me' ? 'partner' : 'me';
    handleSelectIdentity(next);
  };

  const handleToggleDanmaku = () => {
    setDanmakuEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(DANMAKU_KEY, String(next));
      return next;
    });
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen notebook-paper flex items-center justify-center text-sm text-[#5E626B]">
        正在打开爱宝乐园...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen notebook-paper flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-[#9E6367]">{error}</p>
        <button
          type="button"
          onClick={loadAll}
          className="px-4 py-2 rounded-xl bg-[#1C1D20] text-[#FAFAFB] text-xs font-medium"
        >
          重试
        </button>
      </div>
    );
  }

  if (!data) return null;

  if (!currentUserId) {
    return (
      <div className="min-h-screen notebook-paper relative">
        <AmbientBackground />
        <ClickEffectLayer />
        <div className="relative z-10">
          <IdentityGate members={data.members} onSelect={handleSelectIdentity} />
        </div>
      </div>
    );
  }

  const currentMember = data.members.find((m) => m.id === currentUserId) ?? data.members[0];

  return (
    <div className="min-h-screen notebook-paper flex justify-center relative">
      <AmbientBackground />
      <SweetDanmakuLayer
        enabled={danmakuEnabled}
        quotes={data.quotes || []}
        recentPokes={data.pokeStats.recent || []}
        members={data.members}
        instantQuote={instantQuote}
      />
      <ClickEffectLayer />

      <div className="w-full max-w-[430px] min-h-screen flex flex-col relative z-10">
        {isDemoMode && (
          <div className="bg-[#1C1D20] text-[#FAFAFB] text-[11px] px-3 py-1.5 flex items-center justify-between border-b border-white/10">
            <span className="truncate">在线交互 Demo · 数据仅存本地</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  loadAll();
                }}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[#FAFAFB] cursor-pointer"
              >
                重置数据
              </button>
              <a
                href="../"
                className="px-2 py-0.5 rounded bg-[#9E6367] text-[#FAFAFB] font-medium hover:opacity-90"
              >
                返回作品集
              </a>
            </div>
          </div>
        )}
        {/* 顶部静奢格雷品牌栏 */}
        <header className="sticky top-0 z-30 pt-safe px-4 pb-3 bg-[#EFEFF1]/88 backdrop-blur-md border-b border-[#E2E3E8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-2xl bg-[#F2EBEB] border border-[#E2D6D7] flex items-center justify-center text-[#9E6367]">
              <Heart className="w-4 h-4 fill-current" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-editorial text-base font-bold text-[#18191B] leading-tight">
                  爱宝乐园
                </h1>
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  title="查看时光 · 恋爱编年录"
                  className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-[#FAFAFB] border border-[#E2E3E8] text-[#5E626B] hover:border-[#9E6367] hover:text-[#9E6367] cursor-pointer"
                >
                  {data.chronicles?.[0]?.version || 'v1.0.0'}
                </button>
              </div>
              <p className="text-[10px] text-[#5E626B] tracking-wide">2026.08.26 · 专属手账</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDanmakuOpen(true)}
              title="浪漫星语弹幕设置与添加"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-medium cursor-pointer ${
                danmakuEnabled
                  ? 'bg-[#F2EBEB] border-[#E2D6D7] text-[#9E6367]'
                  : 'bg-[#FAFAFB] border-[#E2E3E8] text-[#8E939E]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>星语</span>
            </button>

            <button
              type="button"
              onClick={handleToggleIdentity}
              title="点击切换另一半视角预览"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAFB] border border-[#E2E3E8] text-xs font-medium text-[#18191B] hover:border-[#5E626B] cursor-pointer"
            >
              <span>{currentMember?.name}</span>
              <ArrowLeftRight className="w-3 h-3 text-[#8E939E]" />
            </button>

            <button
              type="button"
              onClick={loadAll}
              title="同步最新动态"
              className="p-1.5 rounded-full bg-[#FAFAFB] border border-[#E2E3E8] text-[#5E626B] hover:text-[#18191B] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* 主内容区 */}
        <main className="flex-1 px-4 pt-4 pb-24">
          <div key={activeTab} className="animate-tab-enter">
            {activeTab === 'home' && (
              <HomeTab
                currentUserId={currentUserId}
                settings={data.settings}
                members={data.members}
                pokeStats={data.pokeStats}
                onUpdated={loadAll}
              />
            )}
            {activeTab === 'meals' && (
              <MealsTab
                currentUserId={currentUserId}
                members={data.members}
                meals={data.meals}
                onUpdated={loadAll}
              />
            )}
            {activeTab === 'timeline' && (
              <TimelineTab
                currentUserId={currentUserId}
                members={data.members}
                chronicles={data.chronicles || []}
                onUpdated={loadAll}
              />
            )}
            {activeTab === 'checklist' && (
              <ChecklistTab
                currentUserId={currentUserId}
                members={data.members}
                items={data.sharedItems}
                onUpdated={loadAll}
              />
            )}
          </div>
        </main>

        {/* 底部雾白极简 4 Tab 导航栏 */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 px-3 pt-2 pb-safe bg-[#FAFAFB]/92 backdrop-blur-md border-t border-[#E2E3E8]">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`py-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'text-[#18191B] font-semibold'
                  : 'text-[#8E939E] hover:text-[#5E626B]'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${
                  activeTab === 'home' ? 'fill-[#9E6367] text-[#9E6367]' : ''
                }`}
              />
              <span className="text-[11px]">我们</span>
              <span
                className={`w-1 h-1 rounded-full transition-opacity ${
                  activeTab === 'home' ? 'bg-[#9E6367] opacity-100' : 'opacity-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('meals')}
              className={`py-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                activeTab === 'meals'
                  ? 'text-[#18191B] font-semibold'
                  : 'text-[#8E939E] hover:text-[#5E626B]'
              }`}
            >
              <Utensils className={`w-4 h-4 ${activeTab === 'meals' ? 'text-[#9E6367]' : ''}`} />
              <span className="text-[11px]">食记</span>
              <span
                className={`w-1 h-1 rounded-full transition-opacity ${
                  activeTab === 'meals' ? 'bg-[#9E6367] opacity-100' : 'opacity-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`py-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                activeTab === 'timeline'
                  ? 'text-[#18191B] font-semibold'
                  : 'text-[#8E939E] hover:text-[#5E626B]'
              }`}
            >
              <GitCommitHorizontal
                className={`w-4 h-4 ${activeTab === 'timeline' ? 'text-[#9E6367]' : ''}`}
              />
              <span className="text-[11px]">时光</span>
              <span
                className={`w-1 h-1 rounded-full transition-opacity ${
                  activeTab === 'timeline' ? 'bg-[#9E6367] opacity-100' : 'opacity-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('checklist')}
              className={`py-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                activeTab === 'checklist'
                  ? 'text-[#18191B] font-semibold'
                  : 'text-[#8E939E] hover:text-[#5E626B]'
              }`}
            >
              <CheckSquare
                className={`w-4 h-4 ${activeTab === 'checklist' ? 'text-[#9E6367]' : ''}`}
              />
              <span className="text-[11px]">一起</span>
              <span
                className={`w-1 h-1 rounded-full transition-opacity ${
                  activeTab === 'checklist' ? 'bg-[#9E6367] opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          </div>
        </nav>
      </div>

      <QuoteDrawer
        open={danmakuOpen}
        onClose={() => setDanmakuOpen(false)}
        enabled={danmakuEnabled}
        onToggleEnabled={handleToggleDanmaku}
        currentUserId={currentUserId}
        members={data.members}
        quotes={data.quotes || []}
        onCreated={async (created) => {
          setInstantQuote(created);
          await loadAll();
        }}
        onDeleted={loadAll}
      />
    </div>
  );
}

export default App;
