import { motion } from 'motion/react';
import {
  BookOpen,
  CandlestickChart,
  Target,
  ArrowRight,
  Clock,
  TrendingUp,
  Zap,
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
            ANYTIME DAYTRADE SIMULATOR · MES / MNQ / PROP FIRM EXAMS
          </div>
          <h1>
            AlphaReplay Pro <span className="hero-accent">隨時練盤感</span>
          </h1>
          <p className="hero-desc">
            打破隨時隨地練習交易的高門檻：用 <strong>30 秒 AI 盤感快刷</strong>、<strong>Topstep / Apex / FTMO 實戰考核規則</strong>與<strong>即時白話解讀</strong>，將價格行為學與機構流動性真正練成肌肉記憶。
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

      {/* Featured 30-Second AI Flash Drill Banner */}
      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className="drill-hero-banner"
        id="home-btn-drill"
        onClick={() => onNavigate('drill')}
      >
        <div className="dhb-left">
          <div className="dhb-icon"><Zap size={20} /></div>
          <div>
            <div className="dhb-top-row">
              <strong>30 秒 AI 盤感快刷（推薦新手每日必刷）</strong>
              <span className="tag-pill tag-orange">一支一支 K 線演化</span>
            </div>
            <p className="muted-text">
              AI 生成真實形態逐根出現，免複雜設定直接揀「買多 / 賣空 / 觀望」——命中黃金入場區勝率更高，即刻揭曉走勢同白話解讀！
            </p>
          </div>
        </div>
        <span className="dhb-cta">立即開刷 <ArrowRight size={15} /></span>
      </motion.button>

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
            白話系統學習 <strong>價格行為學（H1/H2 · Wedge · MTR）</strong> 與 <strong>機構流動性（Sweep · MSS · FVG）</strong>，附雙流派速查字典與 MES 倉位計算機。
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
            <span className="tri-badge tri-badge-orange">專注 Focus ⇄ 機構 Pro</span>
          </div>
          <h2>模擬交易</h2>
          <p>
            一鍵切換 <strong>專注模式（附即時白話教練）</strong> 與 <strong>機構 Pro（5m+1m 雙週期、畫線尺、Topstep / Apex / FTMO 考核鎖倉）</strong>，擬真點差與滑價。
          </p>
          <div className="tri-metrics-row mono">
            <span>MES $5/pt</span>
            <span>MNQ $2/pt</span>
            <span>Prop 規則模擬</span>
          </div>
          <div className="tri-footer tri-footer-orange">
            <span>進入模擬交易</span>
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
            建立個人 <strong>Trading Playbook</strong>，量化驗證每筆進出理由的真實勝率與期望值，自動抓出 FOMO 漏水點，並支援下載 PNG 戰績分享卡。
          </p>
          <div className="tri-metrics-row">
            <span>{topTag && topTag.netPnl > 0 ? `最強：${topTag.label}` : '累積 20+ 筆驗證真實優勢'}</span>
          </div>
          <div className="tri-footer tri-footer-green">
            <span>管理與驗證策略</span>
            <ArrowRight size={16} />
          </div>
        </motion.button>
      </section>

      {/* Compact Pro Modes Quick Launch Strip */}
      <section className="pro-modes-strip">
        <button
          type="button"
          className="pro-mode-card"
          onClick={() => onLaunchCustom({ symbol: 'MES', scenarioId: 'mixed', durationMinutes: 30, propFirmMode: true })}
        >
          <div className="pm-icon pm-amber"><ShieldAlert size={18} /></div>
          <div>
            <strong>Prop Firm 多平台考核模擬</strong>
            <div className="muted-xs">支援 Topstep 50K / Apex 50K / FTMO 100K 日虧鎖倉與追蹤回撤</div>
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
            <strong>雙週期 MTF（5m + 1m）</strong>
            <div className="muted-xs">左側 5 分鐘看大方向與流動性，右側 1 分鐘畫線精準切入</div>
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
            <strong>純裸 K 盲測挑戰</strong>
            <div className="muted-xs">關閉所有指標輔助線，真正測試你獨立讀圖與風控紀律</div>
          </div>
          <ArrowRight size={15} className="pm-arrow" />
        </button>
      </section>

      {/* Clean Market Watchlist Strip */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <h3><TrendingUp size={16} /> 熱門日內交易品種（點擊直達模擬盤）</h3>
            <span className="muted-text">預設真實合約乘數、保證金與 Tick 跳動規則</span>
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
    </motion.div>
  );
}
