import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Play,
  Pause,
  SkipForward,
  RefreshCw,
  Upload,
  Flag,
  Layers,
  Radar,
  ShieldCheck,
  ShieldAlert,
  EyeOff,
  Eye,
  Columns2,
  X,
  Edit3,
  Lock,
  Info,
  Crosshair,
  Sparkles,
} from 'lucide-react';
import FutuChart from './FutuChart';
import {
  INSTRUMENTS,
  SCENARIOS,
  generateSession,
  parseCSVToSession,
  aggregateBars,
  analyzeVisibleBars,
  buildOrderBookAndTape,
  getKillZoneLabel,
  roundToTick,
} from '../data/marketEngine';
import { ENTRY_REASONS, EXIT_REASONS } from '../data/curriculum';
import { suggestEntryReasons, suggestExitReason, computeMetrics } from '../data/aiCoach';
import { PROP_FIRM_PRESETS } from '../data/drillEngine';

export default function TradingTerminal({
  isActive = true,
  modalOpen = false,
  initialLaunch,
  onConsumeLaunch,
  playbooks,
  settings,
  accountEquity,
  onRecordTrade,
  onOpenSingleReview,
  onOpenSessionReview,
  onToast,
}) {
  const [instrument, setInstrument] = useState(INSTRUMENTS[0]);
  const [scenarioId, setScenarioId] = useState('mixed');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [barSeconds, setBarSeconds] = useState(60);
  const [speedMs, setSpeedMs] = useState(850);
  const [resetSignal, setResetSignal] = useState(0);

  // Mode toggles: Focus (simplified + live plain-language coach) vs Pro (full institutional 3-pane)
  const [uiMode, setUiMode] = useState('focus'); // 'focus' | 'pro'
  const [mtfSplit, setMtfSplit] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [propFirmMode, setPropFirmMode] = useState(false);
  const [propPresetId, setPropPresetId] = useState('topstep_50k');
  const [dailyLocked, setDailyLocked] = useState(false);
  const [propPeakPnl, setPropPeakPnl] = useState(0);

  // Responsive check so resizable panels only engage on desktop >= 1120px
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1120 : true
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1120px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [overlays, setOverlays] = useState({
    ema9: false,
    ema20: true,
    ema21: false,
    vwap: true,
    keyLevels: false,
    fvg: true,
    liquidity: true,
    barCount: false,
    paSignals: false,
    paStructure: false,
    volume: true,
    markers: true,
  });

  const [session, setSession] = useState(() =>
    generateSession({ instrument: INSTRUMENTS[0], scenarioId: 'mixed', durationMinutes: 10, barSeconds: 60 })
  );
  const [visibleEnd, setVisibleEnd] = useState(() => session.warmupBars);
  const [playing, setPlaying] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  // Order & Position state
  const [orderSide, setOrderSide] = useState('long');
  const [orderType, setOrderType] = useState('market');
  const [limitPrice, setLimitPrice] = useState('');
  const [qty, setQty] = useState(INSTRUMENTS[0].defaultQty);
  const [slPts, setSlPts] = useState(INSTRUMENTS[0].defaultSLPoints);
  const [tpPts, setTpPts] = useState(INSTRUMENTS[0].defaultTPPoints);
  const [selectedPlaybookId, setSelectedPlaybookId] = useState(playbooks[0]?.id || '');

  const [position, setPosition] = useState(null);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [sessionTrades, setSessionTrades] = useState([]);

  // Right rail default is now truthful 'levels' (Key Levels & Structure Radar); simulated depth is secondary
  const [depthTab, setDepthTab] = useState('levels'); // 'levels' | 'book'
  const [dockTab, setDockTab] = useState('positions'); // 'positions' | 'orders' | 'fills' | 'account'

  const fileInputRef = useRef(null);

  // Effective overlays respect Blind Mode (turns off crutches cleanly)
  const effectiveOverlays = useMemo(
    () =>
      blindMode
        ? {
            ema9: false,
            ema20: false,
            ema21: false,
            vwap: false,
            keyLevels: false,
            fvg: false,
            liquidity: false,
            barCount: false,
            paSignals: false,
            paStructure: false,
            volume: true,
            markers: true,
          }
        : overlays,
    [blindMode, overlays]
  );

  // Sync external launch request (Home watchlist, Command Palette, Academy lesson, or Playbook)
  useEffect(() => {
    if (!initialLaunch) return;
    const nextInst = INSTRUMENTS.find((i) => i.symbol === initialLaunch.symbol) || instrument;
    const nextScen = initialLaunch.scenarioId || scenarioId;
    const nextDur = initialLaunch.durationMinutes || durationMinutes;
    setInstrument(nextInst);
    setScenarioId(nextScen);
    setDurationMinutes(nextDur);
    setQty(nextInst.defaultQty);
    setSlPts(nextInst.defaultSLPoints);
    setTpPts(nextInst.defaultTPPoints);
    if (initialLaunch.overlays) setOverlays((prev) => ({ ...prev, ...initialLaunch.overlays }));
    if (initialLaunch.playbookId) setSelectedPlaybookId(initialLaunch.playbookId);
    if (typeof initialLaunch.propFirmMode === 'boolean') setPropFirmMode(initialLaunch.propFirmMode);
    if (typeof initialLaunch.blindMode === 'boolean') setBlindMode(initialLaunch.blindMode);
    if (typeof initialLaunch.mtfSplit === 'boolean') setMtfSplit(initialLaunch.mtfSplit);

    const fresh = generateSession({
      instrument: nextInst,
      scenarioId: nextScen,
      durationMinutes: nextDur,
      barSeconds,
    });
    setPlaying(false);
    setSession(fresh);
    setVisibleEnd(fresh.warmupBars);
    setPosition(null);
    setPendingOrders([]);
    setSessionTrades([]);
    setSessionEnded(false);
    setDailyLocked(false);
    setPropPeakPnl(0);
    setLimitPrice('');
    setResetSignal((n) => n + 1);
    onConsumeLaunch?.();
  }, [initialLaunch]);

  // Derived visible data & live technical analysis (RTH-anchored VWAP!)
  const visibleBars = useMemo(() => session.bars.slice(0, visibleEnd), [session, visibleEnd]);
  const lastBar = visibleBars[visibleBars.length - 1];
  const analysis = useMemo(
    () => analyzeVisibleBars(visibleBars, session.warmupBars),
    [visibleBars, session.warmupBars]
  );

  // Zero-lookahead 5m Higher-Timeframe resampled bars for Dual-MTF Split mode
  const htfSeconds = session.barSeconds >= 300 ? 900 : 300;
  const htfLabel = htfSeconds === 900 ? '15m 大週期' : '5m 大週期';
  const htfBars = useMemo(
    () => (mtfSplit ? aggregateBars(visibleBars, htfSeconds) : []),
    [mtfSplit, visibleBars, htfSeconds]
  );
  const htfAnalysis = useMemo(
    () => (mtfSplit && htfBars.length ? analyzeVisibleBars(htfBars, 0) : null),
    [mtfSplit, htfBars]
  );

  const bookData = useMemo(
    () => buildOrderBookAndTape(lastBar, instrument, visibleEnd),
    [lastBar, instrument, visibleEnd]
  );

  const sessionHigh = useMemo(() => Math.max(...visibleBars.map((b) => b.high)), [visibleBars]);
  const sessionLow = useMemo(() => Math.min(...visibleBars.map((b) => b.low)), [visibleBars]);
  const sessionVol = useMemo(() => visibleBars.reduce((s, b) => s + b.volume, 0), [visibleBars]);
  const refOpen = session.openRefPrice || visibleBars[0]?.open || 1;
  const priceChange = lastBar ? lastBar.close - refOpen : 0;
  const priceChangePct = (priceChange / Math.max(0.01, refOpen)) * 100;
  const kz = lastBar ? getKillZoneLabel(lastBar.nyMinutes) : { label: '常規時段', color: '#64748B' };
  const sessionMetrics = useMemo(() => computeMetrics(sessionTrades), [sessionTrades]);

  const realisticFill = settings.realisticExecution !== false;
  const slippageTicks = Number.isFinite(settings.slippageTicks) ? settings.slippageTicks : 1;
  const tradeThroughLimit = settings.tradeThroughLimit !== false;

  const activePropPreset = useMemo(
    () => PROP_FIRM_PRESETS.find((p) => p.id === propPresetId) || PROP_FIRM_PRESETS[0],
    [propPresetId]
  );
  const dailyLossLimit = propFirmMode ? activePropPreset.dailyLossLimit : (settings.dailyLossLimit || 1000);
  const trailingMaxDD = propFirmMode ? activePropPreset.trailingMaxDD : (settings.trailingMaxDD || 2000);
  const propProfitTarget = propFirmMode ? activePropPreset.profitTarget : (settings.propProfitTarget || 3000);
  const consistencyMaxPct = activePropPreset.consistencyMaxPct || 30;

  // Unrealized P&L (including any banked partial profit on active position)
  const posUnrealUsd = position && lastBar
    ? (lastBar.close - position.entryPrice) * (position.side === 'long' ? 1 : -1) * instrument.pointValue * position.qty +
      (position.realizedPartialNet || 0)
    : 0;
  const posUnrealR = position
    ? posUnrealUsd / Math.max(1, position.initialRiskPts * instrument.pointValue * (position.initialQty || position.qty))
    : 0;

  // Live plain-language AI coach interpretation (makes reading charts effortless in Focus Mode)
  const liveCoachHint = useMemo(() => {
    if (!lastBar) return '按「播放」或「下一根 K 線」開始觀察走勢。';
    const emaNow = analysis.ema20?.[analysis.ema20.length - 1];
    const nearEma = emaNow != null && Math.abs(lastBar.close - emaNow) <= (analysis.latestAtr || instrument.volScale) * 0.85;
    const latestFvg = analysis.activeFVGs?.[analysis.activeFVGs.length - 1];
    const latestMss = analysis.recentMSS?.[analysis.recentMSS.length - 1];

    if (dailyLocked) return '已觸發今日風控鎖倉：職業交易員最關鍵係喺輸錢日停手，按「隨機開局」重新開始！';
    if (position) {
      if (posUnrealR >= 1) return `持倉已浮盈 +${posUnrealR.toFixed(1)}R！可考慮按下方「保本 BE」或「平 50%」鎖定利潤，保護心態。`;
      if (posUnrealR <= -0.6) return '倉位接近止損區：切記嚴守原定 SL 絕不拉寬扛單，止損係交易員嘅正常成本。';
      return '持倉中：保持耐心讓市場自行觸發 SL 或 TP，避免因單根雜訊 K 線恐慌早走。';
    }
    if (latestMss) {
      return latestMss.type === 'bull_mss'
        ? '剛出現「多頭結構轉換 (MSS↑)」！若下方留有看漲 FVG 缺口，可耐心等回踩順勢找多點。'
        : '剛出現「空頭結構轉換 (MSS↓)」！留意上方看空 FVG 或 20 EMA 反彈受阻的做空機會。';
    }
    if (analysis.alwaysIn === 'LONG') {
      return nearEma
        ? '大方向偏多（Always-In Long），價格正好回踩 20 EMA 附近！留意收出飽滿陽線（H1/H2）順勢跟進。'
        : latestFvg?.type === 'bull'
          ? `多頭主導中，下方 ${latestFvg.ce.toFixed(instrument.decimals)} 留有未回補 FVG+ 缺口，可掛限價單等回踩，切忌追高！`
          : '多頭主導中（Always-In Long）：只找回調做多機會，嚴禁逆勢摸頂做空！';
    }
    if (analysis.alwaysIn === 'SHORT') {
      return nearEma
        ? '大方向偏空（Always-In Short），價格反彈靠近 20 EMA！留意受阻陰線（L1/L2）順勢做空。'
        : latestFvg?.type === 'bear'
          ? `空頭主導中，上方 ${latestFvg.ce.toFixed(instrument.decimals)} 有看空 FVG- 缺口，耐心等反彈回補再空。`
          : '空頭主導中（Always-In Short）：嚴禁半山腰抄底接飛刀，耐心等反彈順勢做空。';
    }
    return '目前屬「區間震盪」：80% 邊緣突破會失敗拉回，建議保持空倉觀望或只於區間極值做假突破反向。';
  }, [lastBar, analysis, instrument, dailyLocked, position, posUnrealR]);

  const liveSessionPnl = sessionMetrics.netPnl + posUnrealUsd;
  const trailingDrawdownUsed = Math.max(0, propPeakPnl - liveSessionPnl);
  const largestWin = sessionTrades.reduce((mx, t) => Math.max(mx, t.netPnl > 0 ? t.netPnl : 0), 0);
  const consistencyPct = sessionMetrics.netPnl > 0 ? Math.min(100, Math.round((largestWin / sessionMetrics.netPnl) * 100)) : 0;

  // Track Prop Firm High-Water Mark & enforce Daily Loss / Trailing Max DD lock
  useEffect(() => {
    if (liveSessionPnl > propPeakPnl) setPropPeakPnl(liveSessionPnl);
  }, [liveSessionPnl, propPeakPnl]);

  const startFreshSession = (opts = {}) => {
    const nextInst = opts.instrument || instrument;
    const nextScen = opts.scenarioId ?? scenarioId;
    const nextDur = opts.durationMinutes ?? durationMinutes;
    const nextTf = opts.barSeconds ?? barSeconds;
    setPlaying(false);
    const fresh = generateSession({
      instrument: nextInst,
      scenarioId: nextScen,
      durationMinutes: nextDur,
      barSeconds: nextTf,
    });
    setSession(fresh);
    setVisibleEnd(fresh.warmupBars);
    setPosition(null);
    setPendingOrders([]);
    setSessionTrades([]);
    setSessionEnded(false);
    setDailyLocked(false);
    setPropPeakPnl(0);
    setLimitPrice('');
    setResetSignal((n) => n + 1);
    onToast(`已載入新測驗：${nextInst.symbol} · ${nextDur} 分鐘`, 'info');
  };

  const handleInstrumentSwitch = (sym) => {
    const next = INSTRUMENTS.find((i) => i.symbol === sym);
    if (!next) return;
    setInstrument(next);
    setQty(next.defaultQty);
    setSlPts(next.defaultSLPoints);
    setTpPts(next.defaultTPPoints);
    startFreshSession({ instrument: next });
  };

  const captureContext = (bar, an) => {
    const lastCount = an.counts?.slice(-1)?.[0];
    const recentCount = lastCount && visibleEnd - 1 - lastCount.idx <= 3 ? lastCount.label : null;
    const emaNow = an.ema20[visibleEnd - 1];
    const nearEMA = emaNow != null && Math.abs(bar.close - emaNow) <= (an.latestAtr || instrument.volScale) * 0.9;
    const activeBullFVG = an.activeFVGs.some((f) => f.type === 'bull' && bar.low <= f.top && bar.high >= f.bottom);
    const activeBearFVG = an.activeFVGs.some((f) => f.type === 'bear' && bar.high >= f.bottom && bar.low <= f.top);
    const inFVG = activeBullFVG ? 'bull' : activeBearFVG ? 'bear' : null;
    const latestSweep = an.recentSweeps?.slice(-1)?.[0]?.type || null;
    return {
      alwaysIn: an.alwaysIn,
      recentCount,
      nearEMA,
      inFVG,
      recentSweep: latestSweep,
      killZone: getKillZoneLabel(bar.nyMinutes).label,
    };
  };

  const finalizeCloseTrade = (pos, trigger, rawExitPrice, bar, barIdx, suppressSingleModal = false) => {
    const dir = pos.side === 'long' ? 1 : -1;
    // Apply realistic slippage on stop / market / risk-lock exits
    let exitPrice = rawExitPrice;
    let slippagePts = 0;
    if (realisticFill && (trigger === 'sl' || trigger === 'manual' || trigger === 'risk_lock')) {
      const barRange = bar.high - bar.low;
      const isVolatilitySpike = analysis.latestAtr > 0 && barRange > analysis.latestAtr * 1.6;
      const extraTick = trigger === 'sl' && isVolatilitySpike ? 1 : 0;
      const ticks = trigger === 'manual' ? (pos.side === 'long' ? 0 : 1) : slippageTicks + extraTick;
      slippagePts = ticks * instrument.tickSize;
      exitPrice = roundToTick(rawExitPrice - dir * slippagePts, instrument.tickSize);
    }

    const remGross = (exitPrice - pos.entryPrice) * dir * instrument.pointValue * pos.qty;
    const remFee = instrument.feePerSide * 2 * pos.qty;
    const remNet = remGross - remFee;

    const totalQty = pos.initialQty || pos.qty;
    const grossPnl = remGross + (pos.realizedPartialGross || 0);
    const fee = remFee + (pos.realizedPartialFee || 0);
    const netPnl = remNet + (pos.realizedPartialNet || 0);
    const riskUsd = Math.max(1, pos.initialRiskPts * instrument.pointValue * totalQty);

    const trade = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      symbol: instrument.symbol,
      side: pos.side,
      qty: totalQty,
      entryPrice: pos.entryPrice,
      exitPrice,
      entryBarIdx: pos.entryBarIdx,
      exitBarIdx: barIdx,
      entryTime: pos.entryTime,
      exitTime: bar.timeLabel,
      grossPnl,
      fee,
      netPnl,
      slippagePts,
      hadPartialExit: !!pos.realizedPartialQty,
      rMultiple: netPnl / riskUsd,
      closeTrigger: trigger,
      playbookId: pos.playbookId || '',
      entryTags: suggestEntryReasons({ side: pos.side, ...pos.context }),
      exitTags: [suggestExitReason({ closeTrigger: trigger, netPnl })],
      scenarioLabel: session.scenario.label,
      note: pos.realizedPartialQty ? `含分批平倉 ${pos.realizedPartialQty} ${instrument.unitLabel}` : '',
      contextAlwaysIn: pos.context.alwaysIn,
    };

    setSessionTrades((prev) => [trade, ...prev]);
    onRecordTrade(trade);

    const label =
      trigger === 'tp' ? '止盈成交' :
      trigger === 'sl' ? '止損觸發' :
      trigger === 'risk_lock' ? '觸發日虧損強制平倉' :
      trigger === 'eod' ? '時限平倉' : '市價平倉';

    onToast(
      `${label}：${netPnl >= 0 ? '+' : '-'}$${Math.abs(netPnl).toFixed(2)} (${trade.rMultiple >= 0 ? '+' : ''}${trade.rMultiple.toFixed(2)}R)${slippagePts > 0 ? ` · 滑價 ${slippagePts.toFixed(instrument.decimals)}` : ''}`,
      netPnl >= 0 ? 'success' : 'error'
    );

    if (!suppressSingleModal && settings.autoTagOnClose) {
      setPlaying(false);
      onOpenSingleReview(trade, (updated) => {
        setSessionTrades((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      });
    }
    return trade;
  };

  const stepForward = () => {
    if (sessionEnded) return;
    if (visibleEnd >= session.bars.length) {
      handleFinishSession(false);
      return;
    }

    const nextIdx = visibleEnd;
    const nextBar = session.bars[nextIdx];
    const nextSlice = session.bars.slice(0, nextIdx + 1);
    const nextAn = analyzeVisibleBars(nextSlice, session.warmupBars);

    let activePos = position;
    let remainingOrders = [...pendingOrders];

    // 1. Check pending Limit / Stop orders if flat & not risk-locked
    if (!activePos && !dailyLocked && remainingOrders.length > 0) {
      for (let i = 0; i < remainingOrders.length; i++) {
        const ord = remainingOrders[i];
        let triggered = false;
        if (ord.orderType === 'limit') {
          // Realistic FIFO Trade-Through requires price to trade strictly through limit by 1 tick
          if (realisticFill && tradeThroughLimit) {
            triggered =
              ord.side === 'long'
                ? nextBar.low <= roundToTick(ord.price - instrument.tickSize, instrument.tickSize)
                : nextBar.high >= roundToTick(ord.price + instrument.tickSize, instrument.tickSize);
          } else {
            triggered = ord.side === 'long' ? nextBar.low <= ord.price : nextBar.high >= ord.price;
          }
        } else if (ord.orderType === 'stop') {
          triggered = ord.side === 'long' ? nextBar.high >= ord.price : nextBar.low <= ord.price;
        }
        if (triggered) {
          const dir = ord.side === 'long' ? 1 : -1;
          const fillPrice =
            ord.orderType === 'stop' && realisticFill
              ? roundToTick(ord.price + dir * slippageTicks * instrument.tickSize, instrument.tickSize)
              : ord.price;
          activePos = {
            side: ord.side,
            qty: ord.qty,
            initialQty: ord.qty,
            entryPrice: fillPrice,
            entryBarIdx: nextIdx,
            entryTime: nextBar.timeLabel,
            sl: roundToTick(fillPrice - dir * ord.slPts, instrument.tickSize),
            tp: roundToTick(fillPrice + dir * ord.tpPts, instrument.tickSize),
            initialRiskPts: ord.slPts,
            playbookId: ord.playbookId,
            context: captureContext(nextBar, nextAn),
            realizedPartialGross: 0,
            realizedPartialFee: 0,
            realizedPartialNet: 0,
            realizedPartialQty: 0,
          };
          remainingOrders.splice(i, 1);
          setPosition(activePos);
          setPendingOrders(remainingOrders);
          setDockTab('positions');
          onToast(`掛單成交！${ord.side === 'long' ? '買多' : '賣空'} ${ord.qty} ${instrument.unitLabel} @ ${fillPrice.toFixed(instrument.decimals)}`, 'success');
          break;
        }
      }
    }

    // 2. Check active position SL / TP intrabar (SL-first conservative priority)
    if (activePos) {
      let hit = null;
      if (activePos.side === 'long') {
        if (activePos.sl != null && nextBar.low <= activePos.sl) hit = { trigger: 'sl', price: activePos.sl };
        else if (activePos.tp != null && nextBar.high >= activePos.tp) hit = { trigger: 'tp', price: activePos.tp };
      } else {
        if (activePos.sl != null && nextBar.high >= activePos.sl) hit = { trigger: 'sl', price: activePos.sl };
        else if (activePos.tp != null && nextBar.low <= activePos.tp) hit = { trigger: 'tp', price: activePos.tp };
      }
      if (hit) {
        setPosition(null);
        finalizeCloseTrade(activePos, hit.trigger, hit.price, nextBar, nextIdx, nextIdx + 1 >= session.bars.length);
        activePos = null;
      }
    }

    // 3. Enforce Prop Firm Daily Loss Limit & Trailing Max Drawdown live!
    if (propFirmMode && !dailyLocked && activePos) {
      const dir = activePos.side === 'long' ? 1 : -1;
      const worstBarPrice = activePos.side === 'long' ? nextBar.low : nextBar.high;
      const unrealWorst =
        (worstBarPrice - activePos.entryPrice) * dir * instrument.pointValue * activePos.qty +
        (activePos.realizedPartialNet || 0);
      const projectedSessionPnl = sessionMetrics.netPnl + unrealWorst;
      const projectedDD = Math.max(0, propPeakPnl - projectedSessionPnl);

      if (projectedSessionPnl <= -dailyLossLimit || projectedDD >= trailingMaxDD) {
        setPosition(null);
        setPendingOrders([]);
        setDailyLocked(true);
        setPlaying(false);
        finalizeCloseTrade(activePos, 'risk_lock', nextBar.close, nextBar, nextIdx, true);
        onToast(
          projectedDD >= trailingMaxDD
            ? `考核失敗：觸及追蹤最大回撤 -$${trailingMaxDD}，已強制平倉並鎖定！`
            : `觸發當日最大虧損 -$${dailyLossLimit}！系統已強制鎖倉保護帳戶。`,
          'error'
        );
      }
    }

    const updatedEnd = nextIdx + 1;
    setVisibleEnd(updatedEnd);

    if (updatedEnd >= session.bars.length) {
      setPlaying(false);
      setTimeout(() => {
        handleFinishSession(false, updatedEnd);
      }, 60);
    }
  };

  // Fresh refs prevent interval/listener thrashing on every render AND fix hidden-page hotkey bug
  const stepForwardRef = useRef(stepForward);
  stepForwardRef.current = stepForward;

  useEffect(() => {
    if (!playing || !isActive) return;
    const id = setInterval(() => {
      stepForwardRef.current();
    }, speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, isActive]);

  const handleFlattenRef = useRef(null);
  useEffect(() => {
    if (!isActive || modalOpen) return;
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        stepForwardRef.current();
      } else if (e.key.toLowerCase() === 'f') {
        handleFlattenRef.current?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive, modalOpen]);

  const handleFinishSession = (early = true, forcedEnd) => {
    setPlaying(false);
    const barIdx = (forcedEnd || visibleEnd) - 1;
    const curBar = session.bars[barIdx] || lastBar;
    let finalList = [...sessionTrades];
    if (position && curBar) {
      const closed = finalizeCloseTrade(position, 'eod', curBar.close, curBar, barIdx, true);
      setPosition(null);
      finalList = [closed, ...finalList];
    }
    setPendingOrders([]);
    setSessionEnded(true);
    onOpenSessionReview(
      {
        trades: finalList,
        durationMinutes: session.durationMinutes,
        scenario: session.scenario,
        symbol: instrument.symbol,
        propFirmMode,
        dailyLocked,
      },
      (updatedTrades) => {
        setSessionTrades(updatedTrades);
      }
    );
    if (early) onToast('已提前結算，正在生成 AI 復盤總結', 'info');
  };

  const handlePlaceOrder = () => {
    if (sessionEnded) {
      onToast('本場測驗已結束，請點擊「隨機開局」開始新測驗', 'warning');
      return;
    }
    if (dailyLocked) {
      onToast('已觸發當日最大虧損鎖倉！請按「隨機開局」重置下一個交易日。', 'error');
      return;
    }
    if (propFirmMode && sessionMetrics.netPnl <= -dailyLossLimit) {
      setDailyLocked(true);
      onToast(`當日已虧損達 -$${dailyLossLimit} 上限，系統已鎖定下單。`, 'error');
      return;
    }

    const safeQty = Math.max(1, parseInt(qty, 10) || 1);
    const safeSL = Math.max(instrument.tickSize, parseFloat(slPts) || instrument.defaultSLPoints);
    const safeTP = Math.max(instrument.tickSize, parseFloat(tpPts) || instrument.defaultTPPoints);

    // Prop Firm Contract Scaling Limit (e.g., Topstep 50K max 5 contracts)
    if (propFirmMode && instrument.type === 'futures' && safeQty > activePropPreset.maxContracts) {
      onToast(
        `${activePropPreset.name} 單次最高合約上限為 ${activePropPreset.maxContracts} 口（當前輸入 ${safeQty} 口），防情緒重倉！`,
        'error'
      );
      return;
    }

    // Real Margin / Buying Power Enforcement
    const requiredMargin = safeQty * instrument.marginPerUnit;
    const usableEquity = Math.max(0, accountEquity + sessionMetrics.netPnl);
    if (requiredMargin > usableEquity) {
      onToast(
        `保證金不足！需 $${requiredMargin.toLocaleString()}，當前可用資金 $${usableEquity.toFixed(0)}`,
        'error'
      );
      return;
    }

    if (orderType === 'market') {
      if (position) {
        if (position.side === orderSide) {
          onToast('已有同方向持倉（請先平倉或直接調整下方 SL/TP）', 'warning');
          return;
        }
        handleFlatten();
        return;
      }
      const dir = orderSide === 'long' ? 1 : -1;
      // Realistic 1-tick spread: Buy hits Ask (close + tick), Sell hits Bid (close)
      const entry = realisticFill
        ? orderSide === 'long'
          ? bookData.bestAsk || roundToTick(lastBar.close + instrument.tickSize, instrument.tickSize)
          : bookData.bestBid || lastBar.close
        : lastBar.close;

      setPosition({
        side: orderSide,
        qty: safeQty,
        initialQty: safeQty,
        entryPrice: entry,
        entryBarIdx: visibleEnd - 1,
        entryTime: lastBar.timeLabel,
        sl: roundToTick(entry - dir * safeSL, instrument.tickSize),
        tp: roundToTick(entry + dir * safeTP, instrument.tickSize),
        initialRiskPts: safeSL,
        playbookId: selectedPlaybookId,
        context: captureContext(lastBar, analysis),
        realizedPartialGross: 0,
        realizedPartialFee: 0,
        realizedPartialNet: 0,
        realizedPartialQty: 0,
      });
      setDockTab('positions');
      onToast(
        `市價${orderSide === 'long' ? '買多' : '賣空'} ${safeQty} ${instrument.unitLabel} ${instrument.symbol} @ ${entry.toFixed(instrument.decimals)}${realisticFill ? '（含1t點差）' : ''}`,
        'success'
      );
    } else {
      const parsedP = parseFloat(limitPrice);
      if (!Number.isFinite(parsedP) || parsedP <= 0) {
        onToast('請輸入有效委託價（或直接點擊 K 線圖 / 關鍵價位自動填價）', 'warning');
        return;
      }
      const snapped = roundToTick(parsedP, instrument.tickSize);
      const ord = {
        id: `ord-${Date.now()}`,
        symbol: instrument.symbol,
        side: orderSide,
        orderType,
        price: snapped,
        qty: safeQty,
        slPts: safeSL,
        tpPts: safeTP,
        playbookId: selectedPlaybookId,
        time: lastBar.timeLabel,
      };
      setPendingOrders((prev) => [ord, ...prev]);
      setDockTab('orders');
      onToast(`已提交${orderType === 'limit' ? '限價單' : '條件單'}：${orderSide === 'long' ? '買' : '賣'} ${safeQty} @ ${snapped.toFixed(instrument.decimals)}`, 'info');
    }
  };

  const handleFlatten = () => {
    if (!position || !lastBar) return;
    const pos = position;
    setPosition(null);
    finalizeCloseTrade(pos, 'manual', lastBar.close, lastBar, visibleEnd - 1, false);
  };
  handleFlattenRef.current = handleFlatten;

  // TradingView / TopstepX One-Click Reverse Position (平倉並立即反手開倉)
  const handleReversePosition = () => {
    if (!position || !lastBar || dailyLocked || sessionEnded) return;
    const oldPos = position;
    const nextSide = oldPos.side === 'long' ? 'short' : 'long';
    const nextDir = nextSide === 'long' ? 1 : -1;
    const safeSL = Math.max(instrument.tickSize, parseFloat(slPts) || instrument.defaultSLPoints);
    const safeTP = Math.max(instrument.tickSize, parseFloat(tpPts) || instrument.defaultTPPoints);
    const entry = realisticFill
      ? nextSide === 'long'
        ? bookData.bestAsk || roundToTick(lastBar.close + instrument.tickSize, instrument.tickSize)
        : bookData.bestBid || lastBar.close
      : lastBar.close;

    finalizeCloseTrade(oldPos, 'manual', lastBar.close, lastBar, visibleEnd - 1, true);
    setPosition({
      side: nextSide,
      qty: oldPos.qty,
      initialQty: oldPos.qty,
      entryPrice: entry,
      entryBarIdx: visibleEnd - 1,
      entryTime: lastBar.timeLabel,
      sl: roundToTick(entry - nextDir * safeSL, instrument.tickSize),
      tp: roundToTick(entry + nextDir * safeTP, instrument.tickSize),
      initialRiskPts: safeSL,
      playbookId: selectedPlaybookId,
      context: captureContext(lastBar, analysis),
      realizedPartialGross: 0,
      realizedPartialFee: 0,
      realizedPartialNet: 0,
      realizedPartialQty: 0,
    });
    onToast(`一鍵反手完成！已轉為${nextSide === 'long' ? '做多' : '做空'} ${oldPos.qty} ${instrument.unitLabel} @ ${entry.toFixed(instrument.decimals)}`, 'info');
  };

  // TopstepX-style Personal Manual Account Lockout (贏夠/防上頭一鍵鎖倉收工)
  const handleManualLockout = () => {
    if (dailyLocked) return;
    setPlaying(false);
    if (position && lastBar) {
      finalizeCloseTrade(position, 'manual', lastBar.close, lastBar, visibleEnd - 1, true);
      setPosition(null);
    }
    setPendingOrders([]);
    setDailyLocked(true);
    onToast('已啟動「今日主動鎖倉保護」！已平倉撤單並鎖定落單，保住利潤與心態！', 'success');
  };

  const handleBreakeven = () => {
    if (!position) return;
    setPosition({ ...position, sl: position.entryPrice });
    onToast('止損已移至保本價 (BE)', 'info');
  };

  const handleNudgePosition = (field, deltaTicks) => {
    if (!position) return;
    const cur = position[field];
    if (cur == null) return;
    const nextVal = roundToTick(cur + deltaTicks * instrument.tickSize, instrument.tickSize);
    setPosition({ ...position, [field]: nextVal });
  };

  const handleTrailATR = () => {
    if (!position || !lastBar) return;
    const atr = Math.max(instrument.tickSize * 4, analysis.latestAtr || instrument.volScale);
    const trailDist = roundToTick(atr * 1.4, instrument.tickSize);
    const nextSl =
      position.side === 'long'
        ? Math.max(position.sl, roundToTick(lastBar.close - trailDist, instrument.tickSize))
        : Math.min(position.sl, roundToTick(lastBar.close + trailDist, instrument.tickSize));
    setPosition({ ...position, sl: nextSl });
    onToast(`止損已按 1.4×ATR 追蹤至 ${nextSl.toFixed(instrument.decimals)}`, 'info');
  };

  // Consolidated partial exit — banks realized partial profit inside active position so win-rate isn't distorted!
  const handleCloseHalf = () => {
    if (!position || position.qty <= 1 || !lastBar) {
      onToast('至少需持有 2 單位才能平半倉', 'warning');
      return;
    }
    const half = Math.floor(position.qty / 2);
    const dir = position.side === 'long' ? 1 : -1;
    const pGross = (lastBar.close - position.entryPrice) * dir * instrument.pointValue * half;
    const pFee = instrument.feePerSide * 2 * half;
    const pNet = pGross - pFee;

    setPosition({
      ...position,
      qty: position.qty - half,
      realizedPartialQty: (position.realizedPartialQty || 0) + half,
      realizedPartialGross: (position.realizedPartialGross || 0) + pGross,
      realizedPartialFee: (position.realizedPartialFee || 0) + pFee,
      realizedPartialNet: (position.realizedPartialNet || 0) + pNet,
    });
    onToast(
      `已分批平倉 ${half} ${instrument.unitLabel}（鎖定 ${pNet >= 0 ? '+' : '-'}$${Math.abs(pNet).toFixed(2)}，餘倉 ${position.qty - half} ${instrument.unitLabel}）`,
      pNet >= 0 ? 'success' : 'info'
    );
  };

  const handleAutoRisk = () => {
    const riskUsd = accountEquity * ((settings.riskPct || 0.5) / 100);
    const perUnit = Math.max(instrument.tickSize, parseFloat(slPts) || instrument.defaultSLPoints) * instrument.pointValue;
    const rec = Math.max(1, Math.floor(riskUsd / perUnit));
    setQty(rec);
    onToast(`依 ${settings.riskPct || 0.5}% 風控（$${riskUsd.toFixed(0)}）計算建議數量：${rec} ${instrument.unitLabel}`, 'info');
  };

  const handleSizeByATR = () => {
    const atr = analysis.latestAtr;
    if (!atr || atr <= 0) return;
    const sl = Math.max(instrument.tickSize * 4, roundToTick(atr * 1.5, instrument.tickSize));
    setSlPts(Number(sl.toFixed(instrument.decimals)));
    setTpPts(Number((sl * 2).toFixed(instrument.decimals)));
    onToast(`已按 1.5×ATR 設定止損 ${sl.toFixed(instrument.decimals)} 點 / 2R 目標 ${(sl * 2).toFixed(instrument.decimals)} 點`, 'info');
  };

  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setPlaying(false);
        const parsed = parseCSVToSession(String(reader.result), instrument);
        setSession(parsed);
        setVisibleEnd(parsed.warmupBars);
        setPosition(null);
        setPendingOrders([]);
        setSessionTrades([]);
        setSessionEnded(false);
        setDailyLocked(false);
        setResetSignal((n) => n + 1);
        onToast(`真實歷史 CSV 匯入成功（自動偵測 ${parsed.barSeconds}s · ${parsed.sessionBarCount} 根可交易 K 線）`, 'success');
      } catch (err) {
        onToast(`匯入失敗：${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePriceSelect = (p) => {
    const snapped = roundToTick(p, instrument.tickSize).toFixed(instrument.decimals);
    setLimitPrice(snapped);
    if (orderType === 'market') setOrderType('limit');
    onToast(`已填入委託價 ${snapped}（自動切換限價單）`, 'info');
  };

  const riskUsd = (parseFloat(slPts) || 0) * instrument.pointValue * (parseInt(qty, 10) || 1);
  const rewardUsd = (parseFloat(tpPts) || 0) * instrument.pointValue * (parseInt(qty, 10) || 1);
  const feeEst = instrument.feePerSide * 2 * (parseInt(qty, 10) || 1);
  const marginEst = instrument.marginPerUnit * (parseInt(qty, 10) || 1);

  const doneBars = Math.max(0, visibleEnd - session.warmupBars);
  const totalBars = session.sessionBarCount;
  const d = instrument.decimals;
  const tfLabel = session.barSeconds >= 60 ? `${Math.round(session.barSeconds / 60)}m` : `${session.barSeconds}s`;

  // Key Institutional Levels list for right rail
  const keyLevelRows = useMemo(() => {
    const kl = session.keyLevels;
    if (!kl || !lastBar) return [];
    const cur = lastBar.close;
    const items = [
      { code: 'PDH', name: '前日高點', price: kl.pdh, tone: 'c-orange' },
      { code: 'ONH', name: '隔夜高點', price: kl.onh, tone: 'c-up' },
      { code: 'NYO', name: '09:30 開盤價', price: kl.nyOpen, tone: 'c-blue' },
      { code: 'VWAP', name: 'RTH 錨定 VWAP', price: analysis.vwap?.[analysis.vwap.length - 1], tone: 'c-blue' },
      { code: 'MDO', name: '00:00 午夜開盤', price: kl.midnightOpen, tone: '' },
      { code: 'ONL', name: '隔夜低點', price: kl.onl, tone: 'c-down' },
      { code: 'PDL', name: '前日低點', price: kl.pdl, tone: 'c-orange' },
    ];
    return items
      .filter((x) => Number.isFinite(x.price))
      .map((x) => ({ ...x, distPts: x.price - cur }));
  }, [session.keyLevels, lastBar, analysis.vwap]);

  // Reusable workspace sub-panes (rendered inside Resizable Group on desktop or stacked on mobile)
  const chartPane = (
    <div className="futu-chart-pane">
      <div className="indicator-strip">
        <div className="ind-chips">
          {[
            ['ema9', '9 EMA'],
            ['ema21', '21 EMA'],
            ['ema20', '20 EMA'],
            ['vwap', 'RTH VWAP'],
            ['keyLevels', '關鍵價位'],
            ['liquidity', 'BSL/SSL & MSS'],
            ['fvg', 'FVG 區塊'],
            ['barCount', 'H1/H2/L1/L2'],
            ['paSignals', 'PA 訊號K'],
            ['paStructure', 'PA 結構/趨勢線'],
            ['volume', '成交量'],
          ].map(([k, label]) => (
            <button
              key={k}
              className={`ind-chip ${effectiveOverlays[k] ? 'active' : ''}`}
              disabled={blindMode && k !== 'volume'}
              onClick={() => setOverlays((o) => ({ ...o, [k]: !o[k] }))}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="chart-mode-pills">
          <Tooltip.Provider delayDuration={180}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  className={`mode-chip ${mtfSplit ? 'active-blue' : ''}`}
                  onClick={() => setMtfSplit((v) => !v)}
                >
                  <Columns2 size={12} /> 雙週期 MTF
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content side="bottom" sideOffset={6} className="radix-tooltip">
                  同步顯示 {htfLabel} ＋ {tfLabel} 雙視窗（零未來數據洩漏）
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>

            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  className={`mode-chip ${blindMode ? 'active-amber' : ''}`}
                  onClick={() => {
                    setBlindMode((v) => !v);
                    onToast(!blindMode ? '已開啟「純裸 K 盲測」：隱藏所有輔助圖層，檢驗真實盤感！' : '已恢復輔助圖層顯示', 'info');
                  }}
                >
                  {blindMode ? <EyeOff size={12} /> : <Eye size={12} />}
                  {blindMode ? '裸 K 盲測中' : '裸 K 模式'}
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content side="bottom" sideOffset={6} className="radix-tooltip">
                  一鍵關閉 EMA / FVG / 流動性輔助線，戒除對自動標記的依賴
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </Tooltip.Provider>
        </div>
      </div>

      <div className="chart-stage">
        {mtfSplit && isDesktop ? (
          <Group orientation="horizontal" className="mtf-split-group">
            <Panel defaultSize="42%" minSize="25%">
              <FutuChart
                bars={htfBars}
                analysis={htfAnalysis}
                instrument={instrument}
                overlays={{ ...effectiveOverlays, barCount: false, markers: false }}
                keyLevels={session.keyLevels}
                position={position}
                pendingOrders={pendingOrders}
                sessionTrades={[]}
                colorMode={settings.colorMode}
                timeframeLabel={htfLabel}
                enableDrawing={false}
                resetSignal={resetSignal}
                onPriceClick={handlePriceSelect}
              />
            </Panel>
            <Separator className="panel-resize-handle horizontal" />
            <Panel defaultSize="58%" minSize="35%">
              <FutuChart
                bars={visibleBars}
                analysis={analysis}
                instrument={instrument}
                overlays={effectiveOverlays}
                keyLevels={session.keyLevels}
                position={position}
                pendingOrders={pendingOrders}
                sessionTrades={sessionTrades}
                colorMode={settings.colorMode}
                timeframeLabel={`${tfLabel} 執行圖`}
                enableDrawing={true}
                resetSignal={resetSignal}
                onPriceClick={handlePriceSelect}
              />
            </Panel>
          </Group>
        ) : (
          <FutuChart
            bars={visibleBars}
            analysis={analysis}
            instrument={instrument}
            overlays={effectiveOverlays}
            keyLevels={session.keyLevels}
            position={position}
            pendingOrders={pendingOrders}
            sessionTrades={sessionTrades}
            colorMode={settings.colorMode}
            timeframeLabel={tfLabel}
            enableDrawing={true}
            resetSignal={resetSignal}
            onPriceClick={handlePriceSelect}
          />
        )}
      </div>

      <div className="replay-footer">
        <div className="replay-btns">
          <button
            className={`btn-play ${playing ? 'is-playing' : ''}`}
            id="btn-play-pause"
            onClick={() => setPlaying((p) => !p)}
            disabled={sessionEnded}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? '暫停' : '播放'}
          </button>
          <button className="btn-ghost-border" id="btn-step-bar" onClick={() => { setPlaying(false); stepForward(); }} disabled={sessionEnded}>
            <SkipForward size={14} /> 下一根 K 線
          </button>
          <div className="speed-pills mono">
            {[
              [1400, '0.7x'],
              [850, '1x'],
              [420, '2x'],
              [180, '4x'],
            ].map(([ms, lbl]) => (
              <button key={ms} className={`mini-chip ${speedMs === ms ? 'active' : ''}`} onClick={() => setSpeedMs(ms)}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="replay-progress-wrap">
          <div className="replay-progress-track">
            <div className="replay-progress-fill" style={{ width: `${Math.min(100, (doneBars / Math.max(1, totalBars)) * 100)}%` }} />
          </div>
          <span className="mono muted-xs">進度 {doneBars}/{totalBars} K</span>
          <button className="btn-ghost-border" id="btn-finish-session" onClick={() => handleFinishSession(true)} disabled={sessionEnded}>
            <Flag size={13} /> 提前結算復盤
          </button>
        </div>
      </div>
    </div>
  );

  const depthPane = (
    <aside className="futu-depth-pane">
      <div className="pane-tab-header">
        <button className={`pane-tab ${depthTab === 'levels' ? 'active' : ''}`} onClick={() => setDepthTab('levels')}>
          <Crosshair size={13} /> 關鍵價位 &amp; 結構
        </button>
        <button className={`pane-tab ${depthTab === 'book' ? 'active' : ''}`} onClick={() => setDepthTab('book')}>
          <Layers size={13} /> 模擬盤口
        </button>
      </div>

      {depthTab === 'levels' ? (
        <div className="radar-body">
          <div className="radar-card">
            <span className="radar-lbl">Always-In 主導方向</span>
            <strong className={analysis.alwaysIn === 'LONG' ? 'c-up' : analysis.alwaysIn === 'SHORT' ? 'c-down' : ''}>
              {analysis.alwaysInText}
            </strong>
          </div>

          <div className="radar-mini-grid mono">
            <div className="radar-mini-box">
              <span>ATR (14)</span>
              <strong>{analysis.latestAtr ? analysis.latestAtr.toFixed(d) : '—'}</strong>
            </div>
            <div className="radar-mini-box">
              <span>最新 MSS</span>
              <strong className={analysis.recentMSS?.slice(-1)?.[0]?.type === 'bull_mss' ? 'c-up' : analysis.recentMSS?.slice(-1)?.[0]?.type === 'bear_mss' ? 'c-down' : ''}>
                {analysis.recentMSS?.slice(-1)?.[0]
                  ? analysis.recentMSS.slice(-1)[0].type === 'bull_mss' ? '多頭 MSS↑' : '空頭 MSS↓'
                  : '等待位移'}
              </strong>
            </div>
          </div>

          <div className="radar-card">
            <div className="radar-card-head">
              <span className="radar-lbl">機構關鍵參考價（點擊填限價單）</span>
            </div>
            <div className="key-levels-list mono">
              {keyLevelRows.map((lv) => (
                <button
                  key={lv.code}
                  type="button"
                  className="key-level-row"
                  onClick={() => handlePriceSelect(lv.price)}
                >
                  <span className={`kl-code ${lv.tone}`}>{lv.code}</span>
                  <span className="kl-name">{lv.name}</span>
                  <span className="kl-price">{lv.price.toFixed(d)}</span>
                  <span className={`kl-dist ${lv.distPts >= 0 ? 'c-up' : 'c-down'}`}>
                    {lv.distPts >= 0 ? '+' : ''}{lv.distPts.toFixed(d)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="radar-card">
            <span className="radar-lbl">未回補 FVG 區域 ({analysis.activeFVGs.length})</span>
            {analysis.activeFVGs.length === 0 ? (
              <div className="muted-xs">目前無活躍缺口</div>
            ) : (
              analysis.activeFVGs.slice(-3).reverse().map((f, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="radar-item-btn mono"
                  onClick={() => handlePriceSelect(f.ce)}
                >
                  <span className={f.type === 'bull' ? 'c-up' : 'c-down'}>
                    {f.type === 'bull' ? '看漲 FVG+' : '看空 FVG-'}
                  </span>
                  <span>CE {f.ce.toFixed(d)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="book-body">
          <div className="sim-disclaimer-banner">
            <Info size={12} />
            <span>教學示意盤口（非真實 CME MBO 訂單流，切勿單憑委比下單）</span>
          </div>

          <div className="book-section mono">
            {bookData.asks.map((a) => (
              <button key={a.label} className="book-row ask-row" onClick={() => handlePriceSelect(a.price)}>
                <div className="depth-bar ask-bar" style={{ width: `${a.pct}%` }} />
                <span className="b-lvl">{a.label}</span>
                <span className="b-price c-down">{a.price.toFixed(d)}</span>
                <span className="b-size">{a.size}</span>
              </button>
            ))}
          </div>

          <div className="book-mid mono">
            <strong className={priceChange >= 0 ? 'c-up' : 'c-down'}>
              {lastBar ? lastBar.close.toFixed(d) : '—'}
            </strong>
            <span className="muted-xs">點差 1 Tick ({instrument.tickSize})</span>
          </div>

          <div className="book-section mono">
            {bookData.bids.map((b) => (
              <button key={b.label} className="book-row bid-row" onClick={() => handlePriceSelect(b.price)}>
                <div className="depth-bar bid-bar" style={{ width: `${b.pct}%` }} />
                <span className="b-lvl">{b.label}</span>
                <span className="b-price c-up">{b.price.toFixed(d)}</span>
                <span className="b-size">{b.size}</span>
              </button>
            ))}
          </div>

          <div className="tape-section">
            <div className="tape-head"><span>時間</span><span>模擬價</span><span>手數</span></div>
            <div className="tape-list mono">
              {bookData.tape.map((t) => (
                <div key={t.id} className="tape-row">
                  <span className="muted-xs">{t.time}</span>
                  <span className={t.side === 'buy' ? 'c-up' : 'c-down'}>{t.price.toFixed(d)}</span>
                  <span className={t.side === 'buy' ? 'c-up' : 'c-down'}>{t.size}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );

  const ticketPane = (
    <aside className="futu-ticket-pane">
      <div className="ticket-header">
        <span className="ticket-title">快速交易下單</span>
        <span className={`exec-pill ${realisticFill ? 'is-real' : ''}`}>
          {realisticFill ? '擬真點差+滑價' : '理想成交'}
        </span>
      </div>

      {dailyLocked && (
        <div className="risk-lock-banner">
          <Lock size={14} />
          <div>
            <strong>已觸發考核風控鎖倉</strong>
            <div>當日虧損或追蹤回撤已達紅線，禁止報復下單。</div>
          </div>
        </div>
      )}

      <div className="side-switch">
        <button
          type="button"
          className={`side-tab buy ${orderSide === 'long' ? 'active' : ''}`}
          onClick={() => setOrderSide('long')}
        >
          買入做多 Long
        </button>
        <button
          type="button"
          className={`side-tab sell ${orderSide === 'short' ? 'active' : ''}`}
          onClick={() => setOrderSide('short')}
        >
          賣出做空 Short
        </button>
      </div>

      <div className="ticket-body">
        <div className="ticket-row">
          <label className="t-label">訂單類型</label>
          <div className="seg-pills seg-full">
            {[
              ['market', '市價單'],
              ['limit', '限價單'],
              ['stop', '條件單'],
            ].map(([t, lbl]) => (
              <button key={t} type="button" className={`seg-pill ${orderType === t ? 'active' : ''}`} onClick={() => setOrderType(t)}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="ticket-row">
          <label className="t-label">
            {orderType === 'market'
              ? `預估成交價（${orderSide === 'long' ? 'Ask 買價' : 'Bid 賣價'}）`
              : '委託價格'}
          </label>
          {orderType === 'market' ? (
            <div className="price-readonly mono">
              {lastBar
                ? (realisticFill && orderSide === 'long' ? bookData.bestAsk : lastBar.close).toFixed(d)
                : '—'}
              <span className="muted-xs">{realisticFill ? '含 1t 點差' : '收盤市價'}</span>
            </div>
          ) : (
            <div className="stepper-box">
              <button
                type="button"
                onClick={() => setLimitPrice((p) => roundToTick((parseFloat(p) || lastBar.close) - instrument.tickSize, instrument.tickSize).toFixed(d))}
              >−</button>
              <input
                type="number"
                className="mono"
                step={instrument.tickSize}
                value={limitPrice}
                placeholder={lastBar?.close.toFixed(d)}
                onChange={(e) => setLimitPrice(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setLimitPrice((p) => roundToTick((parseFloat(p) || lastBar.close) + instrument.tickSize, instrument.tickSize).toFixed(d))}
              >+</button>
            </div>
          )}
        </div>

        <div className="ticket-row">
          <div className="t-label-row">
            <label className="t-label">下單數量 ({instrument.unitLabel})</label>
            <button type="button" className="link-btn" onClick={handleAutoRisk}>
              <ShieldCheck size={12} /> 自動風控 ({settings.riskPct || 0.5}%)
            </button>
          </div>
          <div className="stepper-box">
            <button type="button" onClick={() => setQty((q) => Math.max(1, Number(q) - 1))}>−</button>
            <input type="number" className="mono" min={1} max={500} value={qty} onChange={(e) => setQty(e.target.value)} />
            <button type="button" onClick={() => setQty((q) => Math.min(500, Number(q) + 1))}>+</button>
          </div>
          <div className="quick-qty-row mono">
            {(instrument.type === 'futures' ? [1, 2, 3, 5] : [10, 25, 50, 100]).map((n) => (
              <button key={n} type="button" className={`mini-chip ${Number(qty) === n ? 'active' : ''}`} onClick={() => setQty(n)}>
                {n}{instrument.unitLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="ticket-sltp">
          <div>
            <div className="t-label-row">
              <label className="t-label">止損 SL (點)</label>
              <button type="button" className="link-btn" onClick={handleSizeByATR}>1.5×ATR</button>
            </div>
            <input
              type="number"
              className="field-dark mono"
              step={instrument.tickSize}
              value={slPts}
              onChange={(e) => setSlPts(e.target.value)}
            />
          </div>
          <div>
            <label className="t-label">止盈 TP (點)</label>
            <input
              type="number"
              className="field-dark mono"
              step={instrument.tickSize}
              value={tpPts}
              onChange={(e) => setTpPts(e.target.value)}
            />
          </div>
        </div>

        <div className="rr-row">
          <span className="t-label">盈虧比快捷</span>
          <div className="rr-chips mono">
            {[1, 2, 3].map((rr) => (
              <button
                key={rr}
                type="button"
                className="mini-chip"
                onClick={() => setTpPts(Number(((parseFloat(slPts) || instrument.defaultSLPoints) * rr).toFixed(d)))}
              >
                1:{rr}R
              </button>
            ))}
          </div>
        </div>

        <div className="ticket-row">
          <label className="t-label">綁定策略劇本 (Playbook)</label>
          <select
            className="ctrl-select"
            style={{ width: '100%' }}
            value={selectedPlaybookId}
            onChange={(e) => setSelectedPlaybookId(e.target.value)}
          >
            <option value="">— 未指定（自由發揮）—</option>
            {playbooks.map((pb) => (
              <option key={pb.id} value={pb.id}>{pb.name}</option>
            ))}
          </select>
        </div>

        <div className="ticket-summary mono">
          <div><span>1R 風險</span><b className="c-down">-${riskUsd.toFixed(2)}</b></div>
          <div><span>目標盈利</span><b className="c-up">+${rewardUsd.toFixed(2)}</b></div>
          <div><span>預估保證金</span><b>${marginEst.toFixed(0)}</b></div>
          <div><span>雙邊手續費</span><b>${feeEst.toFixed(2)}</b></div>
        </div>

        <button
          type="button"
          id="btn-submit-order"
          disabled={dailyLocked || sessionEnded}
          className={`btn-submit-order ${orderSide === 'long' ? 'btn-buy-solid' : 'btn-sell-solid'}`}
          onClick={handlePlaceOrder}
        >
          {dailyLocked
            ? '當日風控已鎖倉'
            : `${orderType === 'market' ? '市價' : orderType === 'limit' ? '限價' : '條件'}${orderSide === 'long' ? '買入做多' : '賣出做空'} ${instrument.symbol}`}
        </button>
        <div className="hotkey-mini">快捷鍵：Space 播放 · → 單步 · F 全平 · ⌘K 指令</div>
      </div>
    </aside>
  );

  return (
    <div className="futu-terminal">
      {/* 1. INSTITUTIONAL QUOTE HEADER + SESSION CONTROLS */}
      <div className="futu-quote-header">
        <div className="quote-identity">
          <div className="sym-switcher">
            {INSTRUMENTS.map((i) => (
              <button
                key={i.symbol}
                className={`sym-pill ${i.symbol === instrument.symbol ? 'active' : ''}`}
                onClick={() => handleInstrumentSwitch(i.symbol)}
              >
                {i.symbol}
              </button>
            ))}
          </div>
          <div className="quote-price-block">
            <span className="quote-name">{instrument.code} · {instrument.name}</span>
            <div className="quote-nums mono">
              <strong className={`quote-big ${priceChange >= 0 ? 'c-up' : 'c-down'}`}>
                {lastBar ? lastBar.close.toFixed(d) : '—'}
              </strong>
              <span className={`quote-delta ${priceChange >= 0 ? 'c-up' : 'c-down'}`}>
                {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(d)} ({priceChange >= 0 ? '+' : ''}{priceChangePct.toFixed(2)}%)
              </span>
            </div>
          </div>
          <div className="quote-ohlc-mini mono">
            <span>高 <b>{sessionHigh.toFixed(d)}</b></span>
            <span>低 <b>{sessionLow.toFixed(d)}</b></span>
            <span>量 <b>{(sessionVol / 1000).toFixed(1)}K</b></span>
            <span className="kz-pill" style={{ color: kz.color, background: `${kz.color}22` }}>{kz.label}</span>
            <span className="clock-pill">{lastBar?.timeLabel} ET</span>
          </div>
        </div>

        <div className="session-ctrl-bar">
          <div className="seg-pills mode-switch-pill" title="切換新手專注模式（附白話教練）或 Pro 機構三欄終端">
            <button
              type="button"
              id="btn-mode-focus"
              className={`seg-pill ${uiMode === 'focus' ? 'active' : ''}`}
              onClick={() => setUiMode('focus')}
            >
              專注 Focus
            </button>
            <button
              type="button"
              id="btn-mode-pro"
              className={`seg-pill ${uiMode === 'pro' ? 'active' : ''}`}
              onClick={() => setUiMode('pro')}
            >
              機構 Pro
            </button>
          </div>

          <button
            type="button"
            className={`btn-prop-toggle ${propFirmMode ? 'active' : ''}`}
            onClick={() => {
              const next = !propFirmMode;
              setPropFirmMode(next);
              setDailyLocked(false);
              setPropPeakPnl(Math.max(0, liveSessionPnl));
              onToast(
                next
                  ? `已啟動 ${activePropPreset.name} 考核（日虧鎖 -$${activePropPreset.dailyLossLimit} / 回撤 -$${activePropPreset.trailingMaxDD}）`
                  : '已切換回一般訓練模式',
                'info'
              );
            }}
          >
            <ShieldAlert size={13} /> Prop 考核
          </button>

          <select
            className="ctrl-select"
            value={scenarioId}
            onChange={(e) => { setScenarioId(e.target.value); startFreshSession({ scenarioId: e.target.value }); }}
            aria-label="市場劇本選擇"
          >
            {SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>

          <div className="seg-pills">
            {[5, 10, 30, 60].map((m) => (
              <button
                key={m}
                className={`seg-pill ${durationMinutes === m ? 'active' : ''}`}
                onClick={() => { setDurationMinutes(m); startFreshSession({ durationMinutes: m }); }}
              >
                {m === 30 ? '半小時' : m === 60 ? '1小時' : `${m}分`}
              </button>
            ))}
          </div>

          <select
            className="ctrl-select ctrl-sm"
            value={barSeconds}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              setBarSeconds(v);
              startFreshSession({ barSeconds: v });
            }}
            aria-label="K線週期"
          >
            <option value={30}>30s</option>
            <option value={60}>1分</option>
            <option value={300}>5分</option>
          </select>

          {uiMode === 'pro' && (
            <button className="btn-ghost-border" onClick={() => fileInputRef.current?.click()} title="匯入真實歷史 OHLC CSV（自動辨識週期）">
              <Upload size={13} /> CSV
            </button>
          )}
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" hidden onChange={handleCSVUpload} />

          <button className="btn-orange" onClick={() => startFreshSession()}>
            <RefreshCw size={13} /> 隨機開局
          </button>
        </div>
      </div>

      {/* LIVE PLAIN-LANGUAGE AI COACH BAR (In Focus Mode — effortless real-time interpretation!) */}
      {uiMode === 'focus' && (
        <div className="focus-coach-bar">
          <span className="focus-coach-badge"><Sparkles size={13} /> 即時白話解讀</span>
          <span className="focus-coach-text">{liveCoachHint}</span>
        </div>
      )}

      {/* SELECTABLE PROP FIRM EXAM RISK HUD (Topstep / Apex / FTMO) */}
      {propFirmMode && (
        <div className={`prop-hud-bar ${dailyLocked ? 'is-locked' : ''}`}>
          <div className="prop-hud-title">
            <ShieldAlert size={14} />
            <select
              className="prop-preset-select"
              value={propPresetId}
              onChange={(e) => {
                setPropPresetId(e.target.value);
                setDailyLocked(false);
                const nextP = PROP_FIRM_PRESETS.find((p) => p.id === e.target.value);
                if (nextP) onToast(`已切換考核規則：${nextP.name}（${nextP.note}）`, 'info');
              }}
              aria-label="選擇 Prop Firm 考核規則"
            >
              {PROP_FIRM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {dailyLocked && <span className="prop-status-badge bad">已觸發風控鎖倉</span>}
            {!dailyLocked && liveSessionPnl >= propProfitTarget && <span className="prop-status-badge pass">達標通關！</span>}
          </div>
          <div className="prop-meters mono">
            <div className="prop-meter">
              <span>盈利進度</span>
              <strong className={liveSessionPnl >= 0 ? 'c-up' : 'c-down'}>
                {liveSessionPnl >= 0 ? '+' : '-'}${Math.abs(liveSessionPnl).toFixed(0)} / +${propProfitTarget.toLocaleString()}
              </strong>
            </div>
            <div className="prop-meter">
              <span>當日虧損紅線</span>
              <strong className={liveSessionPnl <= -dailyLossLimit * 0.7 ? 'c-down' : ''}>
                ${Math.max(0, -liveSessionPnl).toFixed(0)} / ${dailyLossLimit.toLocaleString()}
              </strong>
            </div>
            <div className="prop-meter">
              <span>追蹤最大回撤</span>
              <strong className={trailingDrawdownUsed >= trailingMaxDD * 0.7 ? 'c-down' : ''}>
                -${trailingDrawdownUsed.toFixed(0)} / -${trailingMaxDD.toLocaleString()}
              </strong>
            </div>
            <div className="prop-meter">
              <span>一致性 (≤{consistencyMaxPct}%)</span>
              <strong className={consistencyPct > consistencyMaxPct && sessionTrades.length >= 2 ? 'c-orange' : 'c-up'}>
                {sessionMetrics.netPnl > 0 ? `${consistencyPct}%` : '—'}
              </strong>
            </div>
            <div className="prop-meter">
              <span>合約上限</span>
              <strong>{activePropPreset.maxContracts} 口</strong>
            </div>
            {!dailyLocked && (
              <button
                type="button"
                id="btn-manual-lockout"
                className="btn-lockout-pill"
                onClick={handleManualLockout}
                title="TopstepX 招牌功能：贏夠或情緒波動時一鍵鎖倉，防止嘔返晒啲利潤"
              >
                <Lock size={12} /> 主動鎖倉收工
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. ADAPTIVE WORKSPACE: FOCUS (Clean 2-Pane) vs PRO (Full 3-Pane Institutional) */}
      {isDesktop ? (
        uiMode === 'focus' ? (
          <Group key="focus-group" orientation="horizontal" className="resizable-workspace-group">
            <Panel defaultSize="74%" minSize="55%">
              {chartPane}
            </Panel>
            <Separator className="panel-resize-handle horizontal" />
            <Panel defaultSize="26%" minSize="20%" maxSize="34%">
              {ticketPane}
            </Panel>
          </Group>
        ) : (
          <Group key="pro-group" orientation="horizontal" className="resizable-workspace-group">
            <Panel defaultSize="62%" minSize="38%">
              {chartPane}
            </Panel>
            <Separator className="panel-resize-handle horizontal" />
            <Panel defaultSize="19%" minSize="15%" maxSize="30%">
              {depthPane}
            </Panel>
            <Separator className="panel-resize-handle horizontal" />
            <Panel defaultSize="19%" minSize="17%" maxSize="30%">
              {ticketPane}
            </Panel>
          </Group>
        )
      ) : (
        <div className="futu-workspace">
          {chartPane}
          {uiMode === 'pro' && depthPane}
          {ticketPane}
        </div>
      )}

      {/* 3. BOTTOM MULTI-TAB ACCOUNT DOCK (WITH LIVE SL/TP EDITING!) */}
      <div className="futu-dock">
        <div className="dock-header">
          <div className="dock-tabs">
            <button className={`dock-tab ${dockTab === 'positions' ? 'active' : ''}`} onClick={() => setDockTab('positions')}>
              當前持倉 <span className="dock-count">{position ? 1 : 0}</span>
            </button>
            <button className={`dock-tab ${dockTab === 'orders' ? 'active' : ''}`} onClick={() => setDockTab('orders')}>
              掛單委託 <span className="dock-count">{pendingOrders.length}</span>
            </button>
            <button className={`dock-tab ${dockTab === 'fills' ? 'active' : ''}`} onClick={() => setDockTab('fills')}>
              當日成交 <span className="dock-count">{sessionTrades.length}</span>
            </button>
            <button className={`dock-tab ${dockTab === 'account' ? 'active' : ''}`} onClick={() => setDockTab('account')}>
              帳戶資金與風控
            </button>
          </div>
          <div className="dock-telemetry mono">
            <span>本場盈虧 <b className={liveSessionPnl >= 0 ? 'c-up' : 'c-down'}>{liveSessionPnl >= 0 ? '+' : '-'}${Math.abs(liveSessionPnl).toFixed(2)}</b></span>
            <span>勝率 <b>{sessionMetrics.count ? `${sessionMetrics.winRate.toFixed(0)}%` : '—'}</b></span>
          </div>
        </div>

        <div className="dock-body">
          {dockTab === 'positions' && (
            <div className="table-scroll">
              <table className="futu-table">
                <thead>
                  <tr>
                    <th>品種</th>
                    <th>方向</th>
                    <th>數量</th>
                    <th>開倉均價</th>
                    <th>最新價</th>
                    <th>動態調整止損 SL / 止盈 TP</th>
                    <th>浮動盈虧</th>
                    <th>當前 R</th>
                    <th>快捷管理</th>
                  </tr>
                </thead>
                <tbody>
                  {!position ? (
                    <tr><td colSpan={9} className="empty-td">目前空倉。可在右側落單、點擊 K 線或關鍵價位掛限價單，亦可按左側畫線工具先量度 2R 結構。</td></tr>
                  ) : (
                    <tr>
                      <td><strong>{instrument.code}</strong></td>
                      <td className={position.side === 'long' ? 'c-up' : 'c-down'}><strong>{position.side === 'long' ? '多單' : '空單'}</strong></td>
                      <td className="mono">
                        {position.qty} {instrument.unitLabel}
                        {position.realizedPartialQty > 0 && <span className="muted-xs"> (已平{position.realizedPartialQty})</span>}
                      </td>
                      <td className="mono">{position.entryPrice.toFixed(d)}</td>
                      <td className="mono">{lastBar?.close.toFixed(d)}</td>
                      <td className="mono">
                        <div className="inline-sltp-edit">
                          <span className="sl-edit-chip">
                            <button type="button" onClick={() => handleNudgePosition('sl', -4)}>−</button>
                            <b className="c-down">SL {position.sl?.toFixed(d)}</b>
                            <button type="button" onClick={() => handleNudgePosition('sl', 4)}>+</button>
                          </span>
                          <span className="sl-edit-chip">
                            <button type="button" onClick={() => handleNudgePosition('tp', -4)}>−</button>
                            <b className="c-up">TP {position.tp?.toFixed(d)}</b>
                            <button type="button" onClick={() => handleNudgePosition('tp', 4)}>+</button>
                          </span>
                        </div>
                      </td>
                      <td className={`mono ${posUnrealUsd >= 0 ? 'c-up' : 'c-down'}`}>
                        <strong>{posUnrealUsd >= 0 ? '+' : '-'}${Math.abs(posUnrealUsd).toFixed(2)}</strong>
                      </td>
                      <td className={`mono ${posUnrealR >= 0 ? 'c-up' : 'c-down'}`}>
                        {posUnrealR >= 0 ? '+' : ''}{posUnrealR.toFixed(2)}R
                      </td>
                      <td>
                        <div className="inline-actions">
                          <button className="btn-xs-outline" onClick={handleBreakeven}>保本 BE</button>
                          <button className="btn-xs-outline" onClick={handleTrailATR}>ATR 追蹤</button>
                          <button className="btn-xs-outline" onClick={handleCloseHalf}>平 50%</button>
                          <button className="btn-xs-outline" onClick={handleReversePosition} title="平倉並立即開立相反方向倉位">反手 Rev</button>
                          <button className="btn-xs-danger" onClick={handleFlatten}>全平</button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {dockTab === 'orders' && (
            <div className="table-scroll">
              <table className="futu-table">
                <thead>
                  <tr>
                    <th>委託時間</th>
                    <th>品種</th>
                    <th>類型</th>
                    <th>方向</th>
                    <th>委託價</th>
                    <th>數量</th>
                    <th>預設 SL / TP</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingOrders.length === 0 ? (
                    <tr><td colSpan={8} className="empty-td">尚無未成交掛單。點選 K 線圖或關鍵價位即可快速掛單{realisticFill && tradeThroughLimit ? '（擬真 FIFO：需穿價 1 Tick 觸發）' : ''}。</td></tr>
                  ) : (
                    pendingOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="mono">{ord.time}</td>
                        <td><strong>{ord.symbol}</strong></td>
                        <td>{ord.orderType === 'limit' ? '限價單' : '條件單'}</td>
                        <td className={ord.side === 'long' ? 'c-up' : 'c-down'}>{ord.side === 'long' ? '買多' : '賣空'}</td>
                        <td className="mono">{ord.price.toFixed(d)}</td>
                        <td className="mono">{ord.qty}</td>
                        <td className="mono">-{ord.slPts} / +{ord.tpPts}</td>
                        <td>
                          <button
                            className="btn-xs-danger"
                            onClick={() => {
                              setPendingOrders((p) => p.filter((x) => x.id !== ord.id));
                              onToast('已撤銷掛單', 'info');
                            }}
                          >
                            <X size={12} /> 撤單
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {dockTab === 'fills' && (
            <div className="table-scroll">
              <table className="futu-table">
                <thead>
                  <tr>
                    <th>時間</th>
                    <th>方向</th>
                    <th>數量</th>
                    <th>開倉 / 平倉</th>
                    <th>淨盈虧</th>
                    <th>R 倍數</th>
                    <th>進出理由標籤</th>
                    <th>復盤</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionTrades.length === 0 ? (
                    <tr><td colSpan={8} className="empty-td">本場尚未有已平倉成交。平倉後將自動進入 AI 理由歸因！</td></tr>
                  ) : (
                    sessionTrades.map((t) => (
                      <tr key={t.id}>
                        <td className="mono muted-xs">{t.entryTime}→{t.exitTime}</td>
                        <td className={t.side === 'long' ? 'c-up' : 'c-down'}>{t.side === 'long' ? '多' : '空'}</td>
                        <td className="mono">{t.qty}{t.hadPartialExit ? '*' : ''}</td>
                        <td className="mono">{t.entryPrice.toFixed(d)} / {t.exitPrice.toFixed(d)}</td>
                        <td className={`mono ${t.netPnl >= 0 ? 'c-up' : 'c-down'}`}>
                          {t.netPnl >= 0 ? '+' : '-'}${Math.abs(t.netPnl).toFixed(2)}
                        </td>
                        <td className={`mono ${t.rMultiple >= 0 ? 'c-up' : 'c-down'}`}>
                          {t.rMultiple >= 0 ? '+' : ''}{(t.rMultiple || 0).toFixed(2)}R
                        </td>
                        <td>
                          <div className="tag-inline-list">
                            {(t.entryTags || []).slice(0, 2).map((id) => {
                              const r = ENTRY_REASONS.find((x) => x.id === id);
                              return r ? <span key={id} className={`mini-tag ${r.type}`}>{r.label}</span> : null;
                            })}
                          </div>
                        </td>
                        <td>
                          <button
                            className="btn-xs-outline"
                            onClick={() =>
                              onOpenSingleReview(t, (updated) => {
                                setSessionTrades((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                              })
                            }
                          >
                            <Edit3 size={11} /> 標記
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {dockTab === 'account' && (
            <div className="account-dock-grid mono">
              <div className="acc-kpi">
                <span>模擬總淨值</span>
                <strong>${(accountEquity + posUnrealUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div className="acc-kpi">
                <span>持倉佔用保證金</span>
                <strong>${position ? (position.qty * instrument.marginPerUnit).toFixed(0) : '0'}</strong>
              </div>
              <div className="acc-kpi">
                <span>本場已實現盈虧</span>
                <strong className={sessionMetrics.netPnl >= 0 ? 'c-up' : 'c-down'}>
                  {sessionMetrics.netPnl >= 0 ? '+' : '-'}${Math.abs(sessionMetrics.netPnl).toFixed(2)}
                </strong>
              </div>
              <div className="acc-kpi">
                <span>本場平均 R</span>
                <strong className={sessionMetrics.avgR >= 0 ? 'c-up' : 'c-down'}>
                  {sessionMetrics.count ? `${sessionMetrics.avgR >= 0 ? '+' : ''}${sessionMetrics.avgR.toFixed(2)}R` : '—'}
                </strong>
              </div>
              <div className="acc-kpi">
                <span>本場紀律分</span>
                <strong className={sessionMetrics.disciplineScore >= 80 ? 'c-up' : 'c-down'}>
                  {sessionMetrics.disciplineScore} / 100
                </strong>
              </div>
              <div className="acc-kpi">
                <span>擬真撮合狀態</span>
                <strong className="c-blue">{realisticFill ? `1t點差 · ${slippageTicks}t滑價` : '關閉'}</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE-ONLY STICKY ONE-HANDED ACTION BAR (隨時隨地單手練習) */}
      <div className="mobile-sticky-bar">
        <button
          type="button"
          className={`mob-btn ${playing ? 'mob-amber' : ''}`}
          onClick={() => setPlaying((p) => !p)}
          disabled={sessionEnded}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? '暫停' : '播放'}
        </button>
        <button
          type="button"
          className="mob-btn"
          onClick={() => { setPlaying(false); stepForward(); }}
          disabled={sessionEnded}
        >
          <SkipForward size={14} /> 下一根
        </button>
        {position ? (
          <button type="button" className="mob-btn mob-danger" onClick={handleFlatten}>
            市價全平 ({posUnrealUsd >= 0 ? '+' : '-'}${Math.abs(posUnrealUsd).toFixed(0)})
          </button>
        ) : (
          <>
            <button
              type="button"
              className="mob-btn mob-buy"
              disabled={dailyLocked || sessionEnded}
              onClick={() => { setOrderSide('long'); setOrderType('market'); setTimeout(() => document.getElementById('btn-submit-order')?.click(), 0); }}
            >
              買多
            </button>
            <button
              type="button"
              className="mob-btn mob-sell"
              disabled={dailyLocked || sessionEnded}
              onClick={() => { setOrderSide('short'); setOrderType('market'); setTimeout(() => document.getElementById('btn-submit-order')?.click(), 0); }}
            >
              賣空
            </button>
          </>
        )}
      </div>
    </div>
  );
}
