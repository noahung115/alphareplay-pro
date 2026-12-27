import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Zap,
  TrendingUp,
  TrendingDown,
  PauseCircle,
  FastForward,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Sparkles,
  Flame,
  EyeOff,
  Lightbulb,
} from 'lucide-react';
import FutuChart from './FutuChart';
import { INSTRUMENTS, analyzeVisibleBars, roundToTick } from '../data/marketEngine';
import { generateFlashDrill, generateDrillResolution } from '../data/drillEngine';

const DRILL_OVERLAY_OPTIONS = [
  { key: 'ema9', label: '9 EMA', color: '#22D3EE' },
  { key: 'ema21', label: '21 EMA', color: '#FB923C' },
  { key: 'ema20', label: '20 EMA', color: '#F59E0B' },
  { key: 'vwap', label: 'VWAP', color: '#38BDF8' },
  { key: 'fvg', label: 'FVG 方塊', color: '#10B981' },
  { key: 'liquidity', label: 'BSL/SSL', color: '#F59E0B' },
  { key: 'barCount', label: 'H1/H2/L1/L2', color: '#34D399' },
  { key: 'paSignals', label: 'PA 訊號K', color: '#FB7185' },
  { key: 'paStructure', label: 'PA 結構/趨勢線', color: '#FBBF24' },
  { key: 'volume', label: '成交量', color: '#94A3B8' },
];

export default function FlashDrillView({ settings, onRecordTrade, onToast }) {
  const instrument = INSTRUMENTS[0]; // MES $5/pt
  const [drill, setDrill] = useState(() => generateFlashDrill());
  const [visibleCount, setVisibleCount] = useState(14); // Start with 14 bars, then reveal bar-by-bar!
  const [phase, setPhase] = useState('forming'); // 'forming' | 'decide' | 'resolving' | 'result'
  const [showHint, setShowHint] = useState(false);

  const [drillOverlays, setDrillOverlays] = useState({
    ema9: true,
    ema21: true,
    ema20: false,
    vwap: true,
    fvg: true,
    liquidity: true,
    barCount: false,
    paSignals: true,
    paStructure: true,
    volume: true,
  });

  const [userAction, setUserAction] = useState(null); // 'long' | 'short' | 'wait'
  const [userPosition, setUserPosition] = useState(null);
  const [resolution, setResolution] = useState(null);
  const [fullBars, setFullBars] = useState(() => drill.setupBars);
  const [resultSummary, setResultSummary] = useState(null);

  // Session streak stats
  const [stats, setStats] = useState({ total: 0, correct: 0, streak: 0, bestStreak: 0, pnl: 0 });
  const [resetSignal, setResetSignal] = useState(0);

  // Bar-by-bar reveal during 'forming' phase (leading up to decisionIdx)
  useEffect(() => {
    if (phase !== 'forming') return;
    if (visibleCount >= drill.setupBars.length) {
      setPhase('decide');
      return;
    }
    const timer = setTimeout(() => {
      setVisibleCount((c) => c + 1);
    }, 340);
    return () => clearTimeout(timer);
  }, [phase, visibleCount, drill.setupBars.length]);

  // Bar-by-bar reveal during 'resolving' phase (checking SL / TP on each bar!)
  const resolvePosRef = useRef(userPosition);
  resolvePosRef.current = userPosition;

  useEffect(() => {
    if (phase !== 'resolving' || !resolution) return;

    if (visibleCount >= fullBars.length) {
      finalizeDrill(fullBars[fullBars.length - 1], 'eod');
      return;
    }

    const timer = setTimeout(() => {
      const nextBar = fullBars[visibleCount];
      const pos = resolvePosRef.current;

      if (pos && userAction !== 'wait') {
        if (pos.side === 'long') {
          if (nextBar.low <= pos.sl) {
            setVisibleCount((c) => c + 1);
            finalizeDrill(nextBar, 'sl', pos.sl);
            return;
          }
          if (nextBar.high >= pos.tp) {
            setVisibleCount((c) => c + 1);
            finalizeDrill(nextBar, 'tp', pos.tp);
            return;
          }
        } else {
          if (nextBar.high >= pos.sl) {
            setVisibleCount((c) => c + 1);
            finalizeDrill(nextBar, 'sl', pos.sl);
            return;
          }
          if (nextBar.low <= pos.tp) {
            setVisibleCount((c) => c + 1);
            finalizeDrill(nextBar, 'tp', pos.tp);
            return;
          }
        }
      }
      setVisibleCount((c) => c + 1);
    }, 240);

    return () => clearTimeout(timer);
  }, [phase, visibleCount, fullBars, resolution, userAction]);

  const finalizeDrill = (exitBar, trigger, exactExitPrice) => {
    const pos = resolvePosRef.current;
    const isCorrectDir = resolution.isCorrectDir;
    const inAnswerZone = resolution.inAnswerZone;

    let netPnl = 0;
    let rMultiple = 0;
    let outcomeLabel = '';

    if (userAction === 'wait') {
      outcomeLabel = isCorrectDir ? '紀律滿分！成功避開虧錢陷阱' : '觀望保守（錯過了高勝率機會）';
    } else if (pos) {
      const exitP = exactExitPrice ?? exitBar.close;
      const dir = pos.side === 'long' ? 1 : -1;
      const gross = (exitP - pos.entryPrice) * dir * drill.pointValue * pos.qty;
      netPnl = gross - drill.feeRT * pos.qty;
      rMultiple = netPnl / Math.max(1, pos.initialRiskPts * drill.pointValue * pos.qty);
      outcomeLabel =
        trigger === 'tp' ? `精準達標止盈 +$${netPnl.toFixed(0)} (+${rMultiple.toFixed(1)}R)` :
        trigger === 'sl' ? `觸發止損 -$${Math.abs(netPnl).toFixed(0)} (${rMultiple.toFixed(1)}R)` :
        `結束結算 ${netPnl >= 0 ? '+' : '-'}$${Math.abs(netPnl).toFixed(0)} (${rMultiple >= 0 ? '+' : ''}${rMultiple.toFixed(1)}R)`;

      // Save into main strategy log too!
      onRecordTrade?.({
        id: `drill-t-${Date.now()}`,
        timestamp: Date.now(),
        symbol: 'MES',
        side: pos.side,
        qty: pos.qty,
        entryPrice: pos.entryPrice,
        exitPrice: exitP,
        entryBarIdx: pos.entryBarIdx,
        exitBarIdx: Math.min(visibleCount, fullBars.length - 1),
        entryTime: pos.entryTime,
        exitTime: exitBar.timeLabel,
        grossPnl: gross,
        fee: drill.feeRT * pos.qty,
        netPnl,
        rMultiple,
        closeTrigger: trigger,
        playbookId: '',
        entryTags: [isCorrectDir ? 'ab_h2' : 'emo_noplan'],
        exitTags: [trigger === 'tp' ? 'ex_2r' : trigger === 'sl' ? 'ex_sl' : 'ex_eod'],
        scenarioLabel: `盤感快刷 · ${drill.pattern.name}`,
        note: `AI 盤感快刷（${isCorrectDir ? '方向正確' : '方向偏差'}${inAnswerZone ? ' · 命中答案區' : ''}）`,
        contextAlwaysIn: drill.pattern.expectedAction === 'long' ? 'LONG' : drill.pattern.expectedAction === 'short' ? 'SHORT' : 'TRADING_RANGE',
      });
    }

    const wonRound = userAction === 'wait' ? isCorrectDir : netPnl > 0;
    setStats((prev) => {
      const nextStreak = wonRound ? prev.streak + 1 : 0;
      return {
        total: prev.total + 1,
        correct: prev.correct + (isCorrectDir ? 1 : 0),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        pnl: prev.pnl + netPnl,
      };
    });

    const coachText =
      userAction === drill.pattern.expectedAction
        ? drill.pattern.answerHint
        : userAction === 'wait'
          ? drill.pattern.waitHint
          : drill.pattern.wrongHint;

    setResultSummary({
      wonRound,
      isCorrectDir,
      inAnswerZone,
      netPnl,
      rMultiple,
      outcomeLabel,
      coachText,
    });
    setPhase('result');
    onToast?.(outcomeLabel, wonRound ? 'success' : 'error');
  };

  const handleDecide = (action) => {
    if (phase !== 'forming' && phase !== 'decide') return;
    // Use current visible bar as exact entry bar!
    const currentIdx = Math.max(0, Math.min(visibleCount - 1, drill.setupBars.length - 1));
    const currentBar = drill.setupBars[currentIdx];
    const slicedSetup = drill.setupBars.slice(0, currentIdx + 1);

    const res = generateDrillResolution(
      { ...drill, setupBars: slicedSetup },
      action,
      action === 'wait' ? null : currentBar.close
    );

    const combined = [...slicedSetup, ...res.outcomeBars];
    setFullBars(combined);
    setResolution(res);
    setUserAction(action);

    if (action !== 'wait') {
      const dir = action === 'long' ? 1 : -1;
      const entry = currentBar.close;
      const sl = roundToTick(entry - dir * drill.answerZone.slDist, drill.tick);
      const tp = roundToTick(entry + dir * drill.answerZone.tpDist, drill.tick);
      setUserPosition({
        side: action,
        qty: 2,
        entryPrice: entry,
        entryBarIdx: currentIdx,
        entryTime: currentBar.timeLabel,
        sl,
        tp,
        initialRiskPts: drill.answerZone.slDist,
      });
    } else {
      setUserPosition(null);
    }

    setVisibleCount(slicedSetup.length);
    setPhase('resolving');
  };

  const startNextDrill = () => {
    const next = generateFlashDrill();
    setDrill(next);
    setFullBars(next.setupBars);
    setVisibleCount(14);
    setPhase('forming');
    setUserAction(null);
    setUserPosition(null);
    setResolution(null);
    setResultSummary(null);
    setShowHint(false);
    setResetSignal((n) => n + 1);
  };

  const toggleOverlay = (key) => {
    setDrillOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const clearAllOverlays = () => {
    setDrillOverlays({
      ema9: false,
      ema21: false,
      ema20: false,
      vwap: false,
      fvg: false,
      liquidity: false,
      barCount: false,
      paSignals: false,
      paStructure: false,
      volume: true,
    });
  };

  const visibleBars = useMemo(() => fullBars.slice(0, visibleCount), [fullBars, visibleCount]);
  const analysis = useMemo(() => analyzeVisibleBars(visibleBars, 0), [visibleBars]);

  const overlays = useMemo(
    () => ({
      ema9: drillOverlays.ema9,
      ema20: drillOverlays.ema20,
      ema21: drillOverlays.ema21,
      vwap: drillOverlays.vwap,
      keyLevels: false,
      fvg: drillOverlays.fvg,
      liquidity: drillOverlays.liquidity,
      barCount: drillOverlays.barCount,
      paSignals: drillOverlays.paSignals,
      paStructure: drillOverlays.paStructure,
      volume: drillOverlays.volume,
      markers: true,
    }),
    [drillOverlays]
  );

  // When result is revealed, show the ideal answer zone SL/TP or entry line clearly
  const displayPos = phase === 'result' && userAction === 'wait' && drill.pattern.expectedAction !== 'wait'
    ? {
        side: drill.pattern.expectedAction,
        qty: 2,
        entryPrice: drill.answerZone.idealEntry,
        sl: drill.answerZone.idealSL,
        tp: drill.answerZone.idealTP,
      }
    : userPosition;

  const accuracyPct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;

  return (
    <div className="page-container drill-page">
      {/* Compact Header with Live Streak */}
      <div className="drill-top-bar">
        <div>
          <div className="drill-kicker mono">AI 30-SECOND PATTERN DRILL · 隨時隨地練盤感</div>
          <h1>30 秒盤感快刷</h1>
        </div>

        <div className="drill-stats-strip mono">
          <div className="drill-stat">
            <span>已刷題數</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="drill-stat">
            <span>方向準確率</span>
            <strong className={accuracyPct >= 60 ? 'c-up' : ''}>{stats.total ? `${accuracyPct}%` : '—'}</strong>
          </div>
          <div className="drill-stat">
            <span>連勝紀錄</span>
            <strong className="c-orange"><Flame size={13} style={{ verticalAlign: '-2px' }} /> {stats.streak}</strong>
          </div>
          <div className="drill-stat">
            <span>累計模擬損益</span>
            <strong className={stats.pnl >= 0 ? 'c-up' : 'c-down'}>
              {stats.pnl >= 0 ? '+' : '-'}${Math.abs(stats.pnl).toFixed(0)}
            </strong>
          </div>
        </div>
      </div>

      {/* Main Drill Card */}
      <div className="drill-stage-card">
        <div className="drill-stage-head">
          <div className="drill-stage-meta">
            <span className="tag-pill tag-orange"><Zap size={12} /> AI 形態生成</span>
            <span className="tag-pill">MES · 1m / 5m 結構</span>
            {phase === 'result' ? (
              <span className="tag-pill tag-good">揭曉：{drill.pattern.name}</span>
            ) : (
              <span className="muted-xs">
                {phase === 'forming'
                  ? `K 線逐根演化中（${visibleCount}/${drill.setupBars.length}）… 隨時可搶先落單或等到關鍵位`
                  : phase === 'decide'
                    ? '已到達關鍵決策點！跟住結構落單勝率最高'
                    : '正在逐根驗證走勢結果…'}
              </span>
            )}
          </div>

          <div className="inline-actions">
            {(phase === 'forming' || phase === 'decide') && (
              <button
                type="button"
                id="drill-btn-hint"
                className={`btn-hint-pill ${showHint ? 'active' : ''}`}
                onClick={() => setShowHint((v) => !v)}
              >
                <Lightbulb size={13} /> {showHint ? '收起提示' : '睇提示'}
              </button>
            )}
            {phase === 'forming' && (
              <button
                type="button"
                className="btn-ghost-border"
                onClick={() => {
                  setVisibleCount(drill.setupBars.length);
                  setPhase('decide');
                }}
              >
                <FastForward size={13} /> 跳至關鍵點
              </button>
            )}
          </div>
        </div>

        {/* Multi-Select Checkable Indicator Strip (VWAP, 9/21/20 EMA, FVG, BSL/SSL, Volume) */}
        <div className="drill-indicator-bar">
          <div className="drill-check-group">
            {DRILL_OVERLAY_OPTIONS.map((opt) => {
              const checked = !!drillOverlays[opt.key];
              return (
                <label
                  key={opt.key}
                  className={`drill-check-pill ${checked ? 'is-checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOverlay(opt.key)}
                  />
                  <span className="check-dot" style={{ background: opt.color }} />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
          <button type="button" className="btn-bare-naked" onClick={clearAllOverlays} title="一鍵關閉全部輔助線">
            <EyeOff size={12} /> 純裸 K
          </button>
        </div>

        {/* Subtle Non-Spoiler Observational Hint Strip */}
        {showHint && (phase === 'forming' || phase === 'decide') && (
          <div className="drill-hint-banner">
            <Lightbulb size={14} className="c-orange" style={{ flexShrink: 0 }} />
            <span><strong>觀察提示：</strong>{drill.pattern.subtleHint}</span>
          </div>
        )}

        {/* Inline Plain-Language Chart Legend (BSL / SSL / Auto FVG Box) */}
        <div className="drill-legend-strip">
          <span><b className="c-orange">BSL 買方流動性</b>＝前高空單止損區</span>
          <span><b className="c-blue">SSL 賣方流動性</b>＝前低多單止損區</span>
          <span><b className="c-up">綠/紅半透明方塊</b>＝自動偵測 FVG 缺口（活躍：{analysis.activeFVGs.length} 個）</span>
        </div>

        {/* Clean High-Impact Chart Canvas */}
        <div className="drill-chart-box">
          <FutuChart
            bars={visibleBars}
            analysis={analysis}
            instrument={instrument}
            overlays={overlays}
            position={displayPos}
            pendingOrders={[]}
            sessionTrades={[]}
            colorMode={settings.colorMode}
            timeframeLabel="MES 盤感題"
            enableDrawing={false}
            resetSignal={resetSignal}
          />
        </div>

        {/* Result Banner (Shown after bar-by-bar resolution) */}
        {phase === 'result' && resultSummary && (
          <div className={`drill-result-panel ${resultSummary.wonRound ? 'is-win' : 'is-loss'}`}>
            <div className="drill-result-left">
              {resultSummary.wonRound ? (
                <CheckCircle2 size={24} className="c-up" />
              ) : (
                <XCircle size={24} className="c-down" />
              )}
              <div>
                <div className="drill-result-title">
                  <strong>{resultSummary.outcomeLabel}</strong>
                  <span className="tag-pill">{drill.pattern.school}</span>
                  {resultSummary.inAnswerZone && (
                    <span className="tag-pill tag-good">命中黃金入場區（高勝率加成）</span>
                  )}
                </div>
                <p className="drill-coach-copy">
                  <Sparkles size={13} className="c-orange" style={{ verticalAlign: '-2px', marginRight: 5 }} />
                  <strong>AI 教練白話解讀：</strong>
                  {resultSummary.coachText}
                </p>
              </div>
            </div>
            <button type="button" className="btn-orange" id="btn-next-drill" onClick={startNextDrill}>
              <RefreshCw size={14} /> 下一題 (再刷 30 秒)
            </button>
          </div>
        )}

        {/* 3 Big Thumb-Friendly Action Buttons (Works Effortlessly on Mobile & Desktop!) */}
        {(phase === 'forming' || phase === 'decide') && (
          <div className="drill-decision-bar">
            <button
              type="button"
              id="drill-btn-long"
              className="drill-act-btn act-long"
              onClick={() => handleDecide('long')}
            >
              <TrendingUp size={18} />
              <div>
                <strong>買入做多 Long</strong>
                <span>自動掛 1:2R 止盈止損</span>
              </div>
            </button>

            <button
              type="button"
              id="drill-btn-wait"
              className="drill-act-btn act-wait"
              onClick={() => handleDecide('wait')}
            >
              <PauseCircle size={18} />
              <div>
                <strong>觀望不進場</strong>
                <span>震盪／無優勢時忍手</span>
              </div>
            </button>

            <button
              type="button"
              id="drill-btn-short"
              className="drill-act-btn act-short"
              onClick={() => handleDecide('short')}
            >
              <TrendingDown size={18} />
              <div>
                <strong>賣出做空 Short</strong>
                <span>自動掛 1:2R 止盈止損</span>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
