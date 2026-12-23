import { useEffect, useState } from 'react';
import {
  Home,
  BookOpen,
  CandlestickChart,
  Target,
  Settings,
  ArrowLeftRight,
} from 'lucide-react';
import HomeHub from './components/HomeHub';
import TradingTerminal from './components/TradingTerminal';
import AcademyView from './components/AcademyView';
import StrategiesView from './components/StrategiesView';
import { ReviewModal, SettingsModal } from './components/Modals';
import { Storage, getDemoTrades } from './data/aiCoach';

export default function App() {
  // Default landing page is the Home Hub with the 3 prominent buttons: 教學區 / 模擬交易 / 我的策略!
  const [page, setPage] = useState('home'); // 'home' | 'academy' | 'trade' | 'strategies'
  const [strategiesSubTab, setStrategiesSubTab] = useState(null);
  const [launchPayload, setLaunchPayload] = useState(null);

  const [trades, setTrades] = useState(() => Storage.getTrades());
  const [playbooks, setPlaybooks] = useState(() => Storage.getPlaybooks());
  const [videoUrls, setVideoUrls] = useState(() => Storage.getVideoUrls());
  const [quizzes, setQuizzes] = useState(() => Storage.getQuizzes());
  const [settings, setSettings] = useState(() => Storage.getSettings());

  const [reviewState, setReviewState] = useState(null); // { mode, onAfterSave }
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => setToastMsg(''), 2800);
  };

  // Sync Futu US/HK up-down color scheme attribute on root
  useEffect(() => {
    document.documentElement.setAttribute('data-color-mode', settings.colorMode || 'us');
  }, [settings.colorMode]);

  const navigate = (nextPage, subTab = null) => {
    setPage(nextPage);
    if (nextPage === 'strategies' && subTab) setStrategiesSubTab(subTab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const baseEq = Number(settings.startingEquity) || 50000;
  const realTradesPnl = trades.filter((t) => !t.isDemo).reduce((s, t) => s + (t.netPnl || 0), 0);
  const accountEquity = baseEq + realTradesPnl;

  // Trade persistence handlers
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
    showToast('已刪除交易紀錄');
  };

  const handleLoadDemo = () => {
    const existingIds = new Set(trades.map((t) => t.id));
    const demos = getDemoTrades().filter((d) => !existingIds.has(d.id));
    if (demos.length === 0) {
      showToast('範例數據已存在！');
      return;
    }
    const next = [...demos, ...trades];
    setTrades(next);
    Storage.saveTrades(next);
    showToast(`已載入 ${demos.length} 筆範例數據，AI 驗證圖表已更新！`);
  };

  const handleClearTrades = () => {
    if (!window.confirm('確定清空所有交易紀錄嗎？此動作無法復原。')) return;
    setTrades([]);
    Storage.saveTrades([]);
    showToast('已清空所有交易紀錄');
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
    showToast('已刪除自訂策略');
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
    showToast(nextMode === 'hk' ? '已切換為港股傳統配色（紅升綠跌）' : '已切換為美股配色（綠升紅跌）');
  };

  return (
    <div className="futu-shell">
      {/* Slim Futu-style Left Navigation Rail + Top Bar */}
      <header className="futu-topbar">
        <button className="brand-btn" onClick={() => navigate('home')} title="返回主選單大廳">
          <div className="brand-logo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="10" width="4" height="8" rx="1" fill="#00C076" />
              <line x1="6" y1="6" x2="6" y2="20" stroke="#00C076" strokeWidth="1.6" />
              <rect x="10" y="6" width="4" height="9" rx="1" fill="#F6465D" />
              <line x1="12" y1="3" x2="12" y2="18" stroke="#F6465D" strokeWidth="1.6" />
              <rect x="16" y="4" width="4" height="12" rx="1" fill="#FF7A1A" />
              <line x1="18" y1="2" x2="18" y2="20" stroke="#FF7A1A" strokeWidth="1.6" />
            </svg>
          </div>
          <div className="brand-texts">
            <span className="brand-title">AlphaReplay <small>PRO</small></span>
            <span className="brand-sub">MES 期貨 · 富途級實戰訓練</span>
          </div>
        </button>

        <nav className="main-nav" aria-label="主要導覽列">
          <button className={`nav-pill ${page === 'home' ? 'active' : ''}`} id="nav-home" onClick={() => navigate('home')}>
            <Home size={15} /> 主選單
          </button>
          <button className={`nav-pill ${page === 'academy' ? 'active' : ''}`} id="nav-academy" onClick={() => navigate('academy')}>
            <BookOpen size={15} /> 教學區
          </button>
          <button className={`nav-pill ${page === 'trade' ? 'active' : ''}`} id="nav-trade" onClick={() => navigate('trade')}>
            <CandlestickChart size={15} /> 模擬交易
          </button>
          <button className={`nav-pill ${page === 'strategies' ? 'active' : ''}`} id="nav-strategies" onClick={() => navigate('strategies')}>
            <Target size={15} /> 我的策略
          </button>
        </nav>

        <div className="topbar-tools">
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

          <button className="icon-btn" id="btn-open-settings" onClick={() => setSettingsOpen(true)} title="帳戶與 AI 設定" aria-label="設定">
            <Settings size={16} />
          </button>
        </div>
      </header>

      <main className="futu-main">
        {page === 'home' && (
          <HomeHub
            onNavigate={navigate}
            onQuickTrade={(sym) => {
              setLaunchPayload({ symbol: sym, scenarioId: 'mixed', durationMinutes: 10 });
              navigate('trade');
            }}
            trades={trades}
            playbooks={playbooks}
            quizzes={quizzes}
            equity={accountEquity}
            startingEquity={baseEq}
          />
        )}

        {page === 'academy' && (
          <AcademyView
            quizzes={quizzes}
            onPassQuiz={handlePassQuiz}
            videoUrls={videoUrls}
            onSaveVideoUrl={handleSaveVideoUrl}
            onPracticeLesson={(lesson) => {
              setLaunchPayload({
                symbol: 'MES',
                scenarioId: lesson.scenarioId || 'mixed',
                durationMinutes: 10,
                overlays: lesson.overlays,
              });
              navigate('trade');
              showToast(`已載入「${lesson.title}」對應劇本與圖層！`);
            }}
            onToast={showToast}
          />
        )}

        {/* Keep TradingTerminal mounted while switching so user's ongoing simulation doesn't reset unexpectedly */}
        <div className={page === 'trade' ? '' : 'hidden'}>
          <TradingTerminal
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
              setLaunchPayload({
                symbol: pb.market?.includes('MNQ') && !pb.market?.includes('MES') ? 'MNQ' : 'MES',
                scenarioId: pb.scenarioId || 'mixed',
                durationMinutes: 10,
                playbookId: pb.id,
              });
              navigate('trade');
              showToast(`已綁定「${pb.name}」進入模擬盤實戰！`);
            }}
            onToast={showToast}
          />
        )}
      </main>

      {reviewState && (
        <ReviewModal
          mode={reviewState.mode}
          playbooks={playbooks}
          settings={settings}
          onClose={() => setReviewState(null)}
          onSave={(updatedDrafts) => {
            reviewState.onAfterSave?.(updatedDrafts);
            setReviewState(null);
            showToast('已儲存進出理由標籤與策略歸屬！');
          }}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setSettings(next);
          Storage.saveSettings(next);
          setSettingsOpen(false);
          showToast('設定已更新！');
        }}
      />

      {toastMsg && <div className="futu-toast">{toastMsg}</div>}
    </div>
  );
}
