import {
  BookOpen,
  CandlestickChart,
  Target,
  ArrowRight,
  Clock,
  Flame,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { INSTRUMENTS } from '../data/marketEngine';
import { COURSE_TRACKS } from '../data/curriculum';
import { computeMetrics, buildTagValidation } from '../data/aiCoach';

export default function HomeHub({
  onNavigate,
  onQuickTrade,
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
    <div className="home-hub">
      {/* Top Hero Welcome Strip */}
      <section className="home-hero">
        <div className="home-hero-left">
          <div className="hero-eyebrow">
            <Flame size={14} /> 富途牛牛級別介面 · 專為 MES 期貨與美股 Daytrade 打造
          </div>
          <h1>
            AlphaReplay Pro <span className="hero-accent">實戰交易大廳</span>
          </h1>
          <p className="hero-desc">
            結合 <strong>Al Brooks 價格行為學</strong> 與 <strong>ICT 聰明錢模型</strong>，先看免費精華課程、再進富途級五檔盤口模擬盤進行 5m–1h 隨機 K 線盲測，最後由 AI 復盤標籤驗證你真正賺錢的策略。
          </p>
        </div>

        <div className="home-hero-right">
          <div className="hero-stat-card">
            <span className="hero-stat-label">模擬總資產 (USD)</span>
            <strong className="hero-stat-value mono">
              ${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
            <span className={`hero-stat-sub mono ${pnlPct >= 0 ? 'c-up' : 'c-down'}`}>
              {pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}% 總回報 · {m.count} 筆紀錄
            </span>
          </div>
          <div className="hero-stat-card">
            <span className="hero-stat-label">香港黃金交易時段 (HKT)</span>
            <strong className="hero-stat-value mono" style={{ fontSize: 16 }}>
              21:30 / 22:30 美盤開市
            </strong>
            <span className="hero-stat-sub">
              <Clock size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Silver Bullet：夏令 22:00 / 冬令 23:00
            </span>
          </div>
        </div>
      </section>

      {/* THE 3 MAIN ENTRY BUTTONS / HERO CARDS (教學區 / 模擬交易 / 我的策略) */}
      <section className="tri-menu-section" aria-label="主選單三大入口">
        <button className="tri-card tri-academy" id="home-btn-academy" onClick={() => onNavigate('academy')}>
          <div className="tri-card-top">
            <div className="tri-icon-box tri-icon-blue">
              <BookOpen size={26} />
            </div>
            <span className="tri-badge">免費課程 · {passedLessons}/{totalLessons} 已通關</span>
          </div>
          <h2>教學區</h2>
          <p>
            完整吸收 <strong>Al Brooks 價格行為學</strong> 與 <strong>ICT 2022 / Silver Bullet</strong> 核心框架。內含 9 堂系統課程、結構圖解、拍片腳本插槽、速查字典與 MES 風控計算機。
          </p>
          <div className="tri-progress">
            <div className="tri-progress-bar" style={{ width: `${Math.round((passedLessons / Math.max(1, totalLessons)) * 100)}%` }} />
          </div>
          <div className="tri-footer">
            <span>進入教學區</span>
            <ArrowRight size={17} />
          </div>
        </button>

        <button className="tri-card tri-trade" id="home-btn-trade" onClick={() => onNavigate('trade')}>
          <div className="tri-card-top">
            <div className="tri-icon-box tri-icon-orange">
              <CandlestickChart size={26} />
            </div>
            <span className="tri-badge tri-badge-orange">富途盤口 · TradingView K線</span>
          </div>
          <h2>模擬交易</h2>
          <p>
            專業桌面端佈局：<strong>LV2 五檔深度擺盤、委比力量條、逐筆成交明細</strong>、市價/限價/條件單與 1:2R 止盈止損。支援 5m/10m/30m/1h 隨機盲測與自匯歷史 CSV。
          </p>
          <div className="tri-metrics-row mono">
            <span>MES $5/pt</span>
            <span>MNQ $2/pt</span>
            <span>SPY · NVDA</span>
          </div>
          <div className="tri-footer tri-footer-orange">
            <span>立即開局實戰</span>
            <ArrowRight size={17} />
          </div>
        </button>

        <button className="tri-card tri-strategies" id="home-btn-strategies" onClick={() => onNavigate('strategies')}>
          <div className="tri-card-top">
            <div className="tri-icon-box tri-icon-green">
              <Target size={26} />
            </div>
            <span className="tri-badge tri-badge-green">{playbooks.length} 個策略劇本 · 紀律 {m.disciplineScore}分</span>
          </div>
          <h2>我的策略</h2>
          <p>
            自建個人 <strong>Trading Playbook</strong>，由 AI 自動歸因每筆交易的進出場理由，以互動圖表量化勝率、期望值與淨值曲線，精準抓出 FOMO 漏水點！
          </p>
          <div className="tri-metrics-row">
            <span>{topTag && topTag.netPnl > 0 ? `最強：${topTag.label}` : '支援自訂規則與 AI 復盤'}</span>
          </div>
          <div className="tri-footer tri-footer-green">
            <span>管理與驗證策略</span>
            <ArrowRight size={17} />
          </div>
        </button>
      </section>

      {/* Futu-style Market Watchlist Strip */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <h3><TrendingUp size={16} /> 熱門日內交易品種（點擊直達模擬盤）</h3>
            <span className="muted-text">精選高流動性美期指與美股 ETF，預設真實合約乘數與 Tick 跳動規則</span>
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
                <strong>Step 1｜花 5 分鐘速讀 MES 規格與 H2 / Silver Bullet</strong>
                <div className="muted-text">在「教學區」完成任意 1 課隨堂測驗即可打勾</div>
              </div>
            </div>
            <div className="check-item" onClick={() => onNavigate('trade')}>
              <CheckCircle2 size={17} className={m.count > 0 ? 'c-up' : 'muted-icon'} />
              <div>
                <strong>Step 2｜在富途級模擬盤完成 1 場 10 分鐘 MES 盲測</strong>
                <div className="muted-text">試用五檔盤口點擊掛限價單 + 1:2R 止盈止損</div>
              </div>
            </div>
            <div className="check-item" onClick={() => onNavigate('strategies')}>
              <CheckCircle2 size={17} className={m.count >= 5 ? 'c-up' : 'muted-icon'} />
              <div>
                <strong>Step 3｜到「我的策略」檢視 AI 進出場理由勝率矩陣</strong>
                <div className="muted-text">找出最高期望值 Playbook，戒除虧錢情緒習慣</div>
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
            <div className="check-item"><CheckCircle2 size={17} className="c-up" /><div><strong>單筆風險 ≤ 帳戶 1%</strong><div className="muted-text">MES 每點 $5：10 點止損 = $50，先計好張數再落單</div></div></div>
            <div className="check-item"><CheckCircle2 size={17} className="c-up" /><div><strong>每日最多虧 3R 即收工</strong><div className="muted-text">連輸 3 筆停手，避免報復式交易（Revenge Trade）</div></div></div>
            <div className="check-item"><CheckCircle2 size={17} className="c-up" /><div><strong>只做劇本內嘅 Setup</strong><div className="muted-text">落單前必須講得出入場理由（H2 / FVG / Silver Bullet…），否則唔做</div></div></div>
          </div>
        </div>
      </section>
    </div>
  );
}
