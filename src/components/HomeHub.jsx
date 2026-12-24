import { motion } from 'motion/react';
import {
  BookOpen,
  CandlestickChart,
  Target,
  ArrowRight,
  Clock,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Columns2,
  EyeOff,
} from 'lucide-react';
import { INSTRUMENTS } from '../data/marketEngine';
import { COURSE_TRACKS } from '../data/curriculum';
import { computeMetrics, buildTagValidation } from '../data/aiCoach';

export default function HomeHub({
  onNavigate,
  onQuickTrade,
  onLaunchCustom,
  trades,
  playbooks,
  quizzes,
  equity,
  startingEquity,
}) {
  const m = computeMetrics(trades);
  const { byEntry } = buildTagValidation(trades);
  const topTag = byEntry[0];
  const totalLessons = COURSE_TRACKS.reduce((s, t) => s + t.lessons.length, 0);
  const passedLessons = Object.values(quizzes || {}).filter((q) => q.passed).length;
  const pnlPct = ((equity - startingEquity) / Math.max(1, startingEquity)) * 100;

  return (
    <motion.div
      className="home-hub"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {/* Top Institutional Hero Strip */}
      <section className="home-hero">
        <div className="home-hero-left">
          <div className="hero-kicker mono">
            INSTITUTIONAL DAYTRADE TRAINING DESK · MES / MNQ / US EQUITIES
          </div>
          <h1>
            AlphaReplay Pro <span className="hero-accent">實戰交易大廳</span>
          </h1>
          <p className="hero-desc">
            整合 <strong>現代價格行為學（Price Action）</strong> 與 <strong>機構流動性結構（SMC）</strong>：免費系統課程打底，進入可拖拽多週期模擬終端進行 5m–1h 擬真滑價盲測，再以 AI 歸因矩陣量化淘汰虧錢習慣。
          </p>
        </div>

        <div className="home-hero-right">
          <div className="hero-stat-card">
            <span className="hero-stat-label">模擬帳戶淨值 (USD)</span>
            <strong className="hero-stat-value mono">
              ${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
            <span className={`hero-stat-sub mono ${pnlPct >= 0 ? 'c-up' : 'c-down'}`}>
              {pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}% 總回報 · {m.count} 筆紀錄
            </span>
          </div>
          <div className="hero-stat-card">
            <span className="hero-stat-label">香港黃金交易時段 (HKT)</span>
            <strong className="hero-stat-value mono" style={{ fontSize: 15.5 }}>
              21:30 / 22:30 美盤開市
            </strong>
            <span className="hero-stat-sub">
              <Clock size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              黃金窗口：夏令 22:00 / 冬令 23:00
            </span>
          </div>
        </div>
      </section>

      {/* THE 3 MAIN ENTRY CARDS (教學區 / 模擬交易 / 我的策略) */}
      <section className="tri-menu-section" aria-label="主選單三大入口">
        <motion.button
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="tri-card tri-academy"
          id="home-btn-academy"
          onClick={() => onNavigate('academy')}
        >
          <div className="tri-card-top">
            <div className="tri-icon-box tri-icon-blue">
              <BookOpen size={24} />
            </div>
            <span className="tri-badge">免費課程 · {passedLessons}/{totalLessons} 已通關</span>
          </div>
          <h2>教學區</h2>
          <p>
            系統吸收 <strong>價格行為學（H1/H2 · Wedge · MTR）</strong> 與 <strong>機構流動性模型（Sweep · MSS · FVG）</strong>。內含 9 堂課、結構圖解、拍片插槽與 MES 風控計算機。
          </p>
          <div className="tri-progress">
            <div className="tri-progress-bar" style={{ width: `${Math.round((passedLessons / Math.max(1, totalLessons)) * 100)}%` }} />
          </div>
          <div className="tri-footer">
            <span>進入教學區</span>
            <ArrowRight size={16} />
          </div>
        </motion.button>

        <motion.button
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="tri-card tri-trade"
          id="home-btn-trade"
          onClick={() => onNavigate('trade')}
        >
          <div className="tri-card-top">
            <div className="tri-icon-box tri-icon-orange">
              <CandlestickChart size={24} />
            </div>
            <span className="tri-badge tri-badge-orange">多週期 MTF · 畫線 · 擬真撮合</span>
          </div>
          <h2>模擬交易</h2>
          <p>
            可自由拖曳分欄的專業桌面終端：<strong>5m+1m 雙週期、FVG 陰影區、Fibonacci OTE / 盈虧比畫線尺、Prop 50K 考核鎖倉</strong>，支援 11 種結構盲測與歷史 CSV 匯入。
          </p>
          <div className="tri-metrics-row mono">
            <span>MES $5/pt</span>
            <span>MNQ $2/pt</span>
            <span>1t 點差+滑價</span>
          </div>
          <div className="tri-footer tri-footer-orange">
            <span>進入模擬交易終端</span>
            <ArrowRight size={16} />
          </div>
        </motion.button>

        <motion.button
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="tri-card tri-strategies"
          id="home-btn-strategies"
          onClick={() => onNavigate('strategies')}
        >
          <div className="tri-card-top">
            <div className="tri-icon-box tri-icon-green">
              <Target size={24} />
            </div>
            <span className="tri-badge tri-badge-green">{playbooks.length} 個策略劇本 · 紀律 {m.disciplineScore}分</span>
          </div>
          <h2>我的策略</h2>
          <p>
            建立個人 <strong>Trading Playbook</strong>，自動歸因每筆交易的進出場理由與情緒漏洞，附樣本信度監控、淨值曲線與一鍵匯出 PNG 戰績分享卡。
          </p>
          <div className="tri-metrics-row">
            <span>{topTag && topTag.netPnl > 0 ? `最強：${topTag.label}` : '支援自訂規則與 AI 復盤'}</span>
          </div>
          <div className="tri-footer tri-footer-green">
            <span>管理與驗證策略</span>
            <ArrowRight size={16} />
          </div>
        </motion.button>
      </section>

      {/* Pro Modes Quick Launch Bar */}
      <section className="pro-modes-strip">
        <button
          type="button"
          className="pro-mode-card"
          onClick={() => onLaunchCustom({ symbol: 'MES', scenarioId: 'mixed', durationMinutes: 30, propFirmMode: true })}
        >
          <div className="pm-icon pm-amber"><ShieldAlert size={18} /></div>
          <div>
            <strong>Prop Firm 50K 模擬考核</strong>
            <div className="muted-xs">內建 -$1,000 日虧強制鎖倉、-$2,000 追蹤回撤與 30% 一致性監控</div>
          </div>
          <ArrowRight size={15} className="pm-arrow" />
        </button>

        <button
          type="button"
          className="pro-mode-card"
          onClick={() => onLaunchCustom({ symbol: 'MES', scenarioId: 'ict_silver_bullet', durationMinutes: 30, mtfSplit: true })}
        >
          <div className="pm-icon pm-blue"><Columns2 size={18} /></div>
          <div>
            <strong>雙週期 MTF 實戰（5m + 1m）</strong>
            <div className="muted-xs">左側 5 分鐘定方向與流動性目標，右側 1 分鐘精準畫線切入</div>
          </div>
          <ArrowRight size={15} className="pm-arrow" />
        </button>

        <button
          type="button"
          className="pro-mode-card"
          onClick={() => onLaunchCustom({ symbol: 'MES', scenarioId: 'mixed', durationMinutes: 10, blindMode: true })}
        >
          <div className="pm-icon pm-green"><EyeOff size={18} /></div>
          <div>
            <strong>純裸 K 盲測挑戰（無拐杖）</strong>
            <div className="muted-xs">關閉全部自動指標線，真正考驗你獨立判讀結構與紀律的實力</div>
          </div>
          <ArrowRight size={15} className="pm-arrow" />
        </button>
      </section>

      {/* Market Watchlist Strip */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <h3><TrendingUp size={16} /> 熱門日內交易品種（點擊直達模擬終端）</h3>
            <span className="muted-text">涵蓋高流動性美期指與美股 ETF，預設真實合約乘數、保證金與 Tick 跳動規則</span>
          </div>
        </div>
        <div className="watchlist-grid">
          {INSTRUMENTS.map((inst) => (
            <button key={inst.symbol} className="watch-card" onClick={() => onQuickTrade(inst.symbol)}>
              <div className="watch-top">
                <div>
                  <strong className="watch-sym">{inst.symbol}</strong>
                  <span className="watch-exch">{inst.exchange}</span>
                </div>
                <span className="watch-chg mono c-up">+{inst.dayChangePct.toFixed(2)}%</span>
              </div>
              <div className="watch-name">{inst.name}</div>
              <div className="watch-bottom mono">
                <span className="watch-price">{inst.basePrice.toFixed(inst.decimals)}</span>
                <span className="watch-spec">
                  {inst.type === 'futures' ? `$${inst.pointValue}/pt · ${inst.tickSize}t` : `$${inst.pointValue}/股`}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Bottom 2-col Training Path & Trading Rules */}
      <section className="home-bottom-grid">
        <div className="panel-box">
          <div className="panel-box-head">
            <h3><Sparkles size={16} /> 今日推薦訓練路徑</h3>
            <span className="tag-pill">新手 3 步上路</span>
          </div>
          <div className="checklist-steps">
            <div className="check-item" onClick={() => onNavigate('academy')}>
              <CheckCircle2 size={17} className={passedLessons > 0 ? 'c-up' : 'muted-icon'} />
              <div>
                <strong>Step 1｜花 5 分鐘速讀 MES 規格、20 EMA 與黃金窗口</strong>
                <div className="muted-text">在「教學區」完成任意 1 課隨堂測驗即可打勾</div>
              </div>
            </div>
            <div className="check-item" onClick={() => onNavigate('trade')}>
              <CheckCircle2 size={17} className={m.count > 0 ? 'c-up' : 'muted-icon'} />
              <div>
                <strong>Step 2｜開啟雙週期 MTF 完成 1 場 10 分鐘 MES 盲測</strong>
                <div className="muted-text">試用左側 Fib OTE / 2R 畫線尺 ＋ 1.5×ATR 自動風控</div>
              </div>
            </div>
            <div className="check-item" onClick={() => onNavigate('strategies')}>
              <CheckCircle2 size={17} className={m.count >= 5 ? 'c-up' : 'muted-icon'} />
              <div>
                <strong>Step 3｜到「我的策略」檢視 AI 進出場理由勝率矩陣</strong>
                <div className="muted-text">累積滿 20 筆以上樣本，找出真正正期望值的 Playbook</div>
              </div>
            </div>
          </div>
        </div>

        <div className="panel-box">
          <div className="panel-box-head">
            <h3><ShieldCheck size={16} /> 日內交易員鐵律</h3>
            <span className="tag-pill tag-orange">每日開市前讀一次</span>
          </div>
          <div className="checklist-steps">
            <div className="check-item"><CheckCircle2 size={17} className="c-up" /><div><strong>單筆風險 ≤ 帳戶 1%</strong><div className="muted-text">MES 每點 $5：4 點止損 = $20/口，先按 ATR 與倉位計數再落單</div></div></div>
            <div className="check-item"><CheckCircle2 size={17} className="c-up" /><div><strong>觸及當日虧損紅線即鎖倉</strong><div className="muted-text">連輸 3 筆或達日虧上限立即停手，杜絕報復式追單（Revenge Trade）</div></div></div>
            <div className="check-item"><CheckCircle2 size={17} className="c-up" /><div><strong>先看 5m 大局，只做劇本內 Setup</strong><div className="muted-text">落單前必須講得出入場理由與無效點，否則空倉觀望</div></div></div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
