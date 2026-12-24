import { useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { motion } from 'motion/react';
import {
  Home,
  BookOpen,
  CandlestickChart,
  Target,
  Settings,
  ArrowLeftRight,
  Search,
  Zap,
} from 'lucide-react';
import HomeHub from './components/HomeHub';
import TradingTerminal from './components/TradingTerminal';
import FlashDrillView from './components/FlashDrillView';
import AcademyView from './components/AcademyView';
import StrategiesView from './components/StrategiesView';
import CommandPalette from './components/CommandPalette';
import { ReviewModal, SettingsModal } from './components/Modals';
import { Storage, getDemoTrades } from './data/aiCoach';

const NAV_ITEMS = [
  { id: 'home', label: '主選單', icon: Home },
  { id: 'drill', label: '30秒快刷', icon: Zap },
  { id: 'academy', label: '教學區', icon: BookOpen },
  { id: 'trade', label: '模擬交易', icon: CandlestickChart },
  { id: 'strategies', label: '我的策略', icon: Target },
];

export default function App() {
  const [page, setPage] = useState('home');
  const [strategiesSubTab, setStrategiesSubTab] = useState(null);
  const [launchPayload, setLaunchPayload] = useState(null);

  const [trades, setTrades] = useState(() => Storage.getTrades());
  const [playbooks, setPlaybooks] = useState(() => Storage.getPlaybooks());
  const [videoUrls, setVideoUrls] = useState(() => Storage.getVideoUrls());
  const [quizzes, setQuizzes] = useState(() => Storage.getQuizzes());
  const [settings, setSettings] = useState(() => Storage.getSettings());

  const [reviewState, setReviewState] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  // Powered by Sonner (emilkowalski/sonner)
  const showToast = (msg, variant = 'default') => {
    if (variant === 'success') toast.success(msg);
    else if (variant === 'error') toast.error(msg);
    else if (variant === 'warning') toast.warning(msg);
    else if (variant === 'info') toast.info(msg);
    else toast(msg);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-color-mode', settings.colorMode || 'us');
  }, [settings.colorMode]);

  const navigate = (nextPage, subTab = null) => {
    setPage(nextPage);
    if (nextPage === 'strategies' && subTab) setStrategiesSubTab(subTab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const launchTrade = (payload) => {
    setLaunchPayload(payload);
    navigate('trade');
  };

  const baseEq = Number(settings.startingEquity) || 50000;
  const realTradesPnl = trades.filter((t) => !t.isDemo).reduce((s, t) => s + (t.netPnl || 0), 0);
  const accountEquity = baseEq + realTradesPnl;

  const handleRecordTrade = (trade) => {
    setTrades((prev) => {
      const next = [trade, ...prev];
      Storage.saveTrades(next);
      return next;
    });
  };

  const handleUpdateTrades = (updatedList) => {
    setTrades((prev) => {
      const map = new Map(updatedList.map((u) => [u.id, u]));
      const next = prev.map((t) => map.get(t.id) || t);
      Storage.saveTrades(next);
      return next;
    });
  };

  const handleDeleteTrade = (id) => {
    setTrades((prev) => {
      const next = prev.filter((t) => t.id !== id);
      Storage.saveTrades(next);
      return next;
    });
    showToast('已刪除交易紀錄', 'info');
  };

  const handleLoadDemo = () => {
    const existingIds = new Set(trades.map((t) => t.id));
    const demos = getDemoTrades().filter((d) => !existingIds.has(d.id));
    if (demos.length === 0) {
      showToast('範例數據已存在！', 'info');
      return;
    }
    const next = [...demos, ...trades];
    setTrades(next);
    Storage.saveTrades(next);
    showToast(`已載入 ${demos.length} 筆範例數據，AI 驗證圖表已更新！`, 'success');
  };

  const handleClearTrades = () => {
    if (!window.confirm('確定清空所有交易紀錄嗎？此動作無法復原。')) return;
    setTrades([]);
    Storage.saveTrades([]);
    showToast('已清空所有交易紀錄', 'info');
  };

  const handleAddPlaybook = (pb) => {
    const next = [pb, ...playbooks];
    setPlaybooks(next);
    Storage.savePlaybooks(next);
  };

  const handleDeletePlaybook = (id) => {
    const next = playbooks.filter((p) => p.id !== id);
    setPlaybooks(next);
    Storage.savePlaybooks(next);
    showToast('已刪除自訂策略', 'info');
  };

  const handlePassQuiz = (lessonId) => {
    const next = { ...quizzes, [lessonId]: { passed: true, ts: Date.now() } };
    setQuizzes(next);
    Storage.saveQuizzes(next);
  };

  const handleSaveVideoUrl = (lessonId, url) => {
    const next = { ...videoUrls };
    if (url) next[lessonId] = url;
    else delete next[lessonId];
    setVideoUrls(next);
    Storage.saveVideoUrls(next);
  };

  const handleToggleColorMode = () => {
    const nextMode = settings.colorMode === 'hk' ? 'us' : 'hk';
    const next = { ...settings, colorMode: nextMode };
    setSettings(next);
    Storage.saveSettings(next);
    showToast(nextMode === 'hk' ? '已切換為港股傳統配色（紅升綠跌）' : '已切換為美股配色（綠升紅跌）', 'info');
  };

  return (
    <div className="futu-shell">
      <Toaster
        theme="dark"
        position="top-right"
        richColors
        toastOptions={{
          style: {
            background: '#111824',
            border: '1px solid #243044',
            color: '#F1F5F9',
            fontFamily: "'Inter', 'Noto Sans TC', sans-serif",
            fontSize: '12.5px',
          },
        }}
      />

      {/* Institutional Glass Header */}
      <header className="futu-topbar">
        <button className="brand-btn" onClick={() => navigate('home')} title="返回主選單大廳">
          <div className="brand-logo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="10" width="4" height="8" rx="1" fill="#10B981" />
              <line x1="6" y1="6" x2="6" y2="20" stroke="#10B981" strokeWidth="1.6" />
              <rect x="10" y="6" width="4" height="9" rx="1" fill="#F43F5E" />
              <line x1="12" y1="3" x2="12" y2="18" stroke="#F43F5E" strokeWidth="1.6" />
              <rect x="16" y="4" width="4" height="12" rx="1" fill="#F59E0B" />
              <line x1="18" y1="2" x2="18" y2="20" stroke="#F59E0B" strokeWidth="1.6" />
            </svg>
          </div>
          <div className="brand-texts">
            <span className="brand-title">AlphaReplay <small>PRO</small></span>
            <span className="brand-sub">機構級日內交易訓練終端</span>
          </div>
        </button>

        <nav className="main-nav" aria-label="主要導覽列">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                className={`nav-pill ${active ? 'active' : ''}`}
                id={`nav-${item.id}`}
                onClick={() => navigate(item.id)}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavBg"
                    className="nav-pill-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  />
                )}
                <span className="nav-pill-content">
                  <Icon size={14} /> {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-tools">
          <button
            type="button"
            className="cmd-trigger-btn"
            id="btn-open-cmdk"
            onClick={() => setCmdOpen(true)}
            title="開啟指令搜尋面板 (⌘K / Ctrl+K)"
          >
            <Search size={13} />
            <span className="cmd-trigger-text">快速跳轉</span>
            <kbd className="cmd-kbd-chip">⌘K</kbd>
          </button>

          <button
            className="color-mode-btn"
            onClick={handleToggleColorMode}
            title="切換美股（綠升紅跌）/ 港股（紅升綠跌）配色"
          >
            <ArrowLeftRight size={13} />
            <span>{settings.colorMode === 'hk' ? '紅升綠跌' : '綠升紅跌'}</span>
          </button>

          <div className="equity-badge mono" title="模擬資金淨值">
            <span className="eq-lbl">模擬淨值</span>
            <strong className={accountEquity >= baseEq ? 'c-up' : 'c-down'}>
              ${accountEquity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </div>

          <button className="icon-btn" id="btn-open-settings" onClick={() => setSettingsOpen(true)} title="帳戶與擬真撮合設定" aria-label="設定">
            <Settings size={16} />
          </button>
        </div>
      </header>

      <main className="futu-main">
        {page === 'home' && (
          <HomeHub
            onNavigate={navigate}
            onQuickTrade={(sym) => launchTrade({ symbol: sym, scenarioId: 'mixed', durationMinutes: 10 })}
            onLaunchCustom={launchTrade}
            trades={trades}
            playbooks={playbooks}
            quizzes={quizzes}
            equity={accountEquity}
            startingEquity={baseEq}
          />
        )}

        {page === 'drill' && (
          <FlashDrillView
            settings={settings}
            onRecordTrade={handleRecordTrade}
            onToast={showToast}
          />
        )}

        {page === 'academy' && (
          <AcademyView
            quizzes={quizzes}
            onPassQuiz={handlePassQuiz}
            videoUrls={videoUrls}
            onSaveVideoUrl={handleSaveVideoUrl}
            onPracticeLesson={(lesson) => {
              launchTrade({
                symbol: 'MES',
                scenarioId: lesson.scenarioId || 'mixed',
                durationMinutes: 10,
                overlays: lesson.overlays,
              });
              showToast(`已載入「${lesson.title}」對應劇本與圖層！`, 'success');
            }}
            onToast={showToast}
          />
        )}

        {/* Keep TradingTerminal mounted while passing isActive so hidden tab NEVER hijacks keyboard shortcuts */}
        <div className={page === 'trade' ? '' : 'hidden'}>
          <TradingTerminal
            isActive={page === 'trade'}
            modalOpen={!!reviewState || settingsOpen || cmdOpen}
            initialLaunch={launchPayload}
            onConsumeLaunch={() => setLaunchPayload(null)}
            playbooks={playbooks}
            settings={settings}
            accountEquity={accountEquity}
            onRecordTrade={handleRecordTrade}
            onOpenSingleReview={(trade, onSessionSync) =>
              setReviewState({
                mode: { type: 'single', trades: [trade] },
                onAfterSave: (saved) => {
                  handleUpdateTrades(saved);
                  if (saved[0]) onSessionSync?.(saved[0]);
                },
              })
            }
            onOpenSessionReview={(payload, onSessionSync) =>
              setReviewState({
                mode: { type: 'session', ...payload },
                onAfterSave: (saved) => {
                  handleUpdateTrades(saved);
                  onSessionSync?.(saved);
                },
              })
            }
            onToast={showToast}
          />
        </div>

        {page === 'strategies' && (
          <StrategiesView
            initialSubTab={strategiesSubTab}
            onConsumeSubTab={() => setStrategiesSubTab(null)}
            playbooks={playbooks}
            onAddPlaybook={handleAddPlaybook}
            onDeletePlaybook={handleDeletePlaybook}
            trades={trades}
            onLoadDemo={handleLoadDemo}
            onClearTrades={handleClearTrades}
            onDeleteTrade={handleDeleteTrade}
            onEditTrade={(trade) =>
              setReviewState({
                mode: { type: 'single', trades: [trade] },
                onAfterSave: (saved) => handleUpdateTrades(saved),
              })
            }
            onPracticePlaybook={(pb) => {
              launchTrade({
                symbol: pb.market?.includes('MNQ') && !pb.market?.includes('MES') ? 'MNQ' : 'MES',
                scenarioId: pb.scenarioId || 'mixed',
                durationMinutes: 10,
                playbookId: pb.id,
              });
              showToast(`已綁定「${pb.name}」進入模擬終端實戰！`, 'success');
            }}
            onToast={showToast}
          />
        )}
      </main>

      <footer className="futu-footer">
        <span>AlphaReplay Pro · 機構級日內交易模擬訓練平台</span>
        <span>免責聲明：本平台所有課程、合成／歷史回放數據與 AI 復盤均僅供教育與模擬練習，不構成任何證券、期貨或衍生品投資建議。</span>
      </footer>

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        onNavigate={navigate}
        onLaunchTrade={launchTrade}
        onToggleColorMode={handleToggleColorMode}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {reviewState && (
        <ReviewModal
          mode={reviewState.mode}
          playbooks={playbooks}
          settings={settings}
          onClose={() => setReviewState(null)}
          onToast={showToast}
          onSave={(saved) => {
            reviewState.onAfterSave?.(saved);
            setReviewState(null);
            showToast('復盤標籤已同步至「我的策略」驗證資料庫！', 'success');
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={(next) => {
            setSettings(next);
            Storage.saveSettings(next);
            setSettingsOpen(false);
            showToast('設定已儲存！', 'success');
          }}
        />
      )}
    </div>
  );
}
