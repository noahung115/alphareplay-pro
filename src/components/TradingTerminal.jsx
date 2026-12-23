import { useEffect, useMemo, useRef, useState } from 'react';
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
  X,
  Edit3,
} from 'lucide-react';
import FutuChart from './FutuChart';
import {
  INSTRUMENTS,
  SCENARIOS,
  generateSession,
  parseCSVToSession,
  analyzeVisibleBars,
  buildOrderBookAndTape,
  getKillZoneLabel,
  roundToTick,
} from '../data/marketEngine';
import { ENTRY_REASONS, EXIT_REASONS } from '../data/curriculum';
import { suggestEntryReasons, suggestExitReason, computeMetrics } from '../data/aiCoach';

export default function TradingTerminal({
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
  const [speedMs, setSpeedMs] = useState(900);

  const [overlays, setOverlays] = useState({
    ema20: true,
    vwap: true,
    fvg: true,
    liquidity: true,
    barCount: false,
    volume: true,
    markers: true,
  });

  const [session, setSession] = useState(() =>
    generateSession({ instrument: INSTRUMENTS[0], scenarioId: 'mixed', durationMinutes: 10, barSeconds: 60 })
  );
  const [visibleEnd, setVisibleEnd] = useState(() => 48);
  const [playing, setPlaying] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  // Order & Position state
  const [orderSide, setOrderSide] = useState('long'); // 'long' | 'short'
  const [orderType, setOrderType] = useState('market'); // 'market' | 'limit' | 'stop'
  const [limitPrice, setLimitPrice] = useState('');
  const [qty, setQty] = useState(INSTRUMENTS[0].defaultQty);
  const [slPts, setSlPts] = useState(INSTRUMENTS[0].defaultSLPoints);
  const [tpPts, setTpPts] = useState(INSTRUMENTS[0].defaultTPPoints);
  const [selectedPlaybookId, setSelectedPlaybookId] = useState(playbooks[0]?.id || '');

  const [position, setPosition] = useState(null);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [sessionTrades, setSessionTrades] = useState([]);

  // Sub-pane tabs (Futu style)
  const [depthTab, setDepthTab] = useState('book'); // 'book' | 'radar'
  const [dockTab, setDockTab] = useState('positions'); // 'positions' | 'orders' | 'fills' | 'account'

  const timerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Sync external launch request (e.g. from Home watchlist, Academy lesson, or My Strategies playbook)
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
    if (initialLaunch.overlays) {
      setOverlays((prev) => ({ ...prev, ...initialLaunch.overlays }));
    }
    if (initialLaunch.playbookId) {
      setSelectedPlaybookId(initialLaunch.playbookId);
    }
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
    setLimitPrice('');
    onConsumeLaunch?.();
  }, [initialLaunch]);

  // Derived visible data & live technical analysis
  const visibleBars = useMemo(() => session.bars.slice(0, visibleEnd), [session, visibleEnd]);
  const lastBar = visibleBars[visibleBars.length - 1];
  const analysis = useMemo(() => analyzeVisibleBars(visibleBars), [visibleBars]);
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
  const kz = lastBar ? getKillZoneLabel(lastBar.nyMinutes) : { label: '常規時段', color: '#6E7F9C' };
  const sessionMetrics = useMemo(() => computeMetrics(sessionTrades), [sessionTrades]);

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
    setLimitPrice('');
    onToast(`已載入新測驗：${nextInst.symbol} · ${nextDur} 分鐘`);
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
    const nearEMA = emaNow != null && Math.abs(bar.close - emaNow) <= instrument.volScale * 0.9;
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

  const finalizeCloseTrade = (pos, trigger, exitPrice, bar, barIdx, suppressSingleModal = false) => {
    const dir = pos.side === 'long' ? 1 : -1;
    const grossPnl = (exitPrice - pos.entryPrice) * dir * instrument.pointValue * pos.qty;
    const fee = instrument.feePerSide * 2 * pos.qty;
    const netPnl = grossPnl - fee;
    const riskUsd = Math.max(1, pos.initialRiskPts * instrument.pointValue * pos.qty);

    const trade = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      symbol: instrument.symbol,
      side: pos.side,
      qty: pos.qty,
      entryPrice: pos.entryPrice,
      exitPrice,
      entryBarIdx: pos.entryBarIdx,
      exitBarIdx: barIdx,
      entryTime: pos.entryTime,
      exitTime: bar.timeLabel,
      grossPnl,
      fee,
      netPnl,
      rMultiple: netPnl / riskUsd,
      closeTrigger: trigger,
      playbookId: pos.playbookId || '',
      entryTags: suggestEntryReasons({ side: pos.side, ...pos.context }),
      exitTags: [suggestExitReason({ closeTrigger: trigger, netPnl })],
      scenarioLabel: session.scenario.label,
      note: '',
      contextAlwaysIn: pos.context.alwaysIn,
    };

    setSessionTrades((prev) => [trade, ...prev]);
    onRecordTrade(trade);

    const label = trigger === 'tp' ? '止盈成交' : trigger === 'sl' ? '止損觸發' : trigger === 'eod' ? '時限平倉' : '市價平倉';
    onToast(`${label}：${netPnl >= 0 ? '+' : '-'}$${Math.abs(netPnl).toFixed(2)} (${trade.rMultiple >= 0 ? '+' : ''}${trade.rMultiple.toFixed(2)}R)`);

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
    const nextAn = analyzeVisibleBars(nextSlice);

    let activePos = position;
    let remainingOrders = [...pendingOrders];

    // 1. Check pending Limit / Stop orders first if flat
    if (!activePos && remainingOrders.length > 0) {
      for (let i = 0; i < remainingOrders.length; i++) {
        const ord = remainingOrders[i];
        let triggered = false;
        if (ord.orderType === 'limit') {
          triggered = ord.side === 'long' ? nextBar.low <= ord.price : nextBar.high >= ord.price;
        } else if (ord.orderType === 'stop') {
          triggered = ord.side === 'long' ? nextBar.high >= ord.price : nextBar.low <= ord.price;
        }
        if (triggered) {
          const dir = ord.side === 'long' ? 1 : -1;
          activePos = {
            side: ord.side,
            qty: ord.qty,
            entryPrice: ord.price,
            entryBarIdx: nextIdx,
            entryTime: nextBar.timeLabel,
            sl: roundToTick(ord.price - dir * ord.slPts, instrument.tickSize),
            tp: roundToTick(ord.price + dir * ord.tpPts, instrument.tickSize),
            initialRiskPts: ord.slPts,
            playbookId: ord.playbookId,
            context: captureContext(nextBar, nextAn),
          };
          remainingOrders.splice(i, 1);
          setPosition(activePos);
          setPendingOrders(remainingOrders);
          setDockTab('positions');
          onToast(`掛單觸發成交！${ord.side === 'long' ? '做多' : '做空'} ${ord.qty} ${instrument.unitLabel} @ ${ord.price.toFixed(instrument.decimals)}`);
          break;
        }
      }
    }

    // 2. Check active position SL / TP intrabar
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
      }
    }

    const updatedEnd = nextIdx + 1;
    setVisibleEnd(updatedEnd);

    if (updatedEnd >= session.bars.length) {
      setPlaying(false);
      // Close any leftover position at end of session
      let closedFinal = [];
      if (activePos && !position) {
        // already handled above
      }
      setTimeout(() => {
        handleFinishSession(false, updatedEnd);
      }, 60);
    }
  };

  // Playback interval
  useEffect(() => {
    if (!playing) {
      clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      stepForward();
    }, speedMs);
    return () => clearInterval(timerRef.current);
  });

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); setPlaying(false); stepForward(); }
      else if (e.key.toLowerCase() === 'f' && position) { handleFlatten(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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
      },
      (updatedTrades) => {
        setSessionTrades(updatedTrades);
      }
    );
    if (early) onToast('已提前結算，正在生成 AI 復盤總結');
  };

  const handlePlaceOrder = () => {
    if (sessionEnded) {
      onToast('本場測驗已結束，請點擊「隨機開局」開始新測驗');
      return;
    }
    const safeQty = Math.max(1, parseInt(qty, 10) || 1);
    const safeSL = Math.max(instrument.tickSize, parseFloat(slPts) || instrument.defaultSLPoints);
    const safeTP = Math.max(instrument.tickSize, parseFloat(tpPts) || instrument.defaultTPPoints);

    if (orderType === 'market') {
      if (position) {
        if (position.side === orderSide) {
          onToast('已有同方向持倉（請先平倉或調整止盈止損）');
          return;
        }
        // Opposite side closes current position
        handleFlatten();
        return;
      }
      const dir = orderSide === 'long' ? 1 : -1;
      const entry = lastBar.close;
      setPosition({
        side: orderSide,
        qty: safeQty,
        entryPrice: entry,
        entryBarIdx: visibleEnd - 1,
        entryTime: lastBar.timeLabel,
        sl: roundToTick(entry - dir * safeSL, instrument.tickSize),
        tp: roundToTick(entry + dir * safeTP, instrument.tickSize),
        initialRiskPts: safeSL,
        playbookId: selectedPlaybookId,
        context: captureContext(lastBar, analysis),
      });
      setDockTab('positions');
      onToast(`市價${orderSide === 'long' ? '買入做多' : '賣出做空'} ${safeQty} ${instrument.unitLabel} ${instrument.symbol} @ ${entry.toFixed(instrument.decimals)}`);
    } else {
      // Limit or Stop pending order
      const parsedP = parseFloat(limitPrice);
      if (!Number.isFinite(parsedP) || parsedP <= 0) {
        onToast('請輸入有效委託價格（或直接點擊五檔盤口／K線圖填價）');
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
      onToast(`已提交${orderType === 'limit' ? '限價單' : '條件單'}：${orderSide === 'long' ? '買' : '賣'} ${safeQty} @ ${snapped.toFixed(instrument.decimals)}`);
    }
  };

  const handleFlatten = () => {
    if (!position || !lastBar) return;
    const pos = position;
    setPosition(null);
    finalizeCloseTrade(pos, 'manual', lastBar.close, lastBar, visibleEnd - 1, false);
  };

  const handleBreakeven = () => {
    if (!position) return;
    setPosition({ ...position, sl: position.entryPrice });
    onToast('止損已移至保本價 (BE)');
  };

  const handleCloseHalf = () => {
    if (!position || position.qty <= 1) {
      onToast('至少需持有 2 單位才能平半倉');
      return;
    }
    const half = Math.floor(position.qty / 2);
    const partialPos = { ...position, qty: half };
    setPosition({ ...position, qty: position.qty - half });
    finalizeCloseTrade(partialPos, 'partial', lastBar.close, lastBar, visibleEnd - 1, true);
  };

  const handleAutoRisk = () => {
    const riskUsd = accountEquity * ((settings.riskPct || 0.5) / 100);
    const perUnit = Math.max(instrument.tickSize, parseFloat(slPts) || instrument.defaultSLPoints) * instrument.pointValue;
    const rec = Math.max(1, Math.floor(riskUsd / perUnit));
    setQty(rec);
    onToast(`依 ${settings.riskPct || 0.5}% 風控（$${riskUsd.toFixed(0)}）計算建議數量：${rec} ${instrument.unitLabel}`);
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
        onToast(`CSV 匯入成功（${parsed.sessionBarCount} 根可交易 K 線）`);
      } catch (err) {
        onToast(`匯入失敗：${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePriceSelect = (p) => {
    const snapped = roundToTick(p, instrument.tickSize).toFixed(instrument.decimals);
    setLimitPrice(snapped);
    if (orderType === 'market') setOrderType('limit');
    onToast(`已填入委託價 ${snapped}（自動切換為限價單）`);
  };

  const riskUsd = (parseFloat(slPts) || 0) * instrument.pointValue * (parseInt(qty, 10) || 1);
  const rewardUsd = (parseFloat(tpPts) || 0) * instrument.pointValue * (parseInt(qty, 10) || 1);
  const feeEst = instrument.feePerSide * 2 * (parseInt(qty, 10) || 1);
  const marginEst = instrument.marginPerUnit * (parseInt(qty, 10) || 1);

  const posUnrealUsd = position && lastBar
    ? (lastBar.close - position.entryPrice) * (position.side === 'long' ? 1 : -1) * instrument.pointValue * position.qty
    : 0;
  const posUnrealR = position
    ? posUnrealUsd / Math.max(1, position.initialRiskPts * instrument.pointValue * position.qty)
    : 0;

  const doneBars = Math.max(0, visibleEnd - session.warmupBars);
  const totalBars = session.sessionBarCount;
  const d = instrument.decimals;

  return (
    <div className="futu-terminal">
      {/* 1. FUTU-STYLE QUOTE HEADER + SESSION CONTROLS */}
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
            <span>總量 <b>{(sessionVol / 1000).toFixed(1)}K</b></span>
            <span className="kz-pill" style={{ color: kz.color, background: `${kz.color}22` }}>{kz.label}</span>
            <span className="clock-pill">{lastBar?.timeLabel} ET</span>
          </div>
        </div>

        <div className="session-ctrl-bar">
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

          <button className="btn-ghost-border" onClick={() => fileInputRef.current?.click()} title="匯入 TradingView / Databento OHLC CSV">
            <Upload size={13} /> CSV
          </button>
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" hidden onChange={handleCSVUpload} />

          <button className="btn-orange" onClick={() => startFreshSession()}>
            <RefreshCw size={13} /> 隨機開局
          </button>
        </div>
      </div>

      {/* 2. FUTU 3-COLUMN WORKSPACE: CHART | LV2 ORDER BOOK & TAPE | ORDER TICKET */}
      <div className="futu-workspace">
        {/* LEFT: TRADINGVIEW CHART + REPLAY BAR */}
        <div className="futu-chart-pane">
          <div className="indicator-strip">
            <div className="ind-chips">
              {[
                ['ema20', '20 EMA'],
                ['vwap', 'VWAP'],
                ['liquidity', 'BSL/SSL'],
                ['fvg', 'FVG 缺口'],
                ['barCount', 'H1/H2/L1/L2'],
                ['volume', '成交量'],
                ['markers', '成交標記'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  className={`ind-chip ${overlays[k] ? 'active' : ''}`}
                  onClick={() => setOverlays((o) => ({ ...o, [k]: !o[k] }))}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="muted-xs">點擊 K 線價位可自動填入限價單</span>
          </div>

          <div className="chart-stage">
            <FutuChart
              bars={visibleBars}
              analysis={analysis}
              instrument={instrument}
              overlays={overlays}
              position={position}
              pendingOrders={pendingOrders}
              sessionTrades={sessionTrades}
              colorMode={settings.colorMode}
              onPriceClick={handlePriceSelect}
            />
            {sessionEnded && (
              <div className="ended-overlay-pill">
                <span>本場測驗已結束（{session.scenario.revealTitle || session.scenario.label}）</span>
                <button
                  className="btn-orange btn-xs"
                  onClick={() => onOpenSessionReview({ trades: sessionTrades, durationMinutes: session.durationMinutes, scenario: session.scenario, symbol: instrument.symbol }, setSessionTrades)}
                >
                  查看 AI 復盤總結
                </button>
              </div>
            )}
          </div>

          <div className="replay-transport">
            <div className="transport-left">
              <button
                className={`btn-play-ctrl ${playing ? 'is-playing' : ''}`}
                id="btn-play-toggle"
                onClick={() => (sessionEnded ? handleFinishSession(false) : setPlaying((p) => !p))}
              >
                {playing ? <Pause size={14} /> : <Play size={14} />}
                <span>{playing ? '暫停' : '播放'}</span>
              </button>
              <button className="btn-ghost-border" id="btn-step-bar" onClick={() => { setPlaying(false); stepForward(); }}>
                <SkipForward size={14} /> +1 K線
              </button>
              <select className="ctrl-select ctrl-sm" value={speedMs} onChange={(e) => setSpeedMs(Number(e.target.value))}>
                <option value={1600}>0.5×</option>
                <option value={900}>1×</option>
                <option value={450}>2×</option>
                <option value={200}>5×</option>
                <option value={95}>10×</option>
              </select>
            </div>

            <div className="transport-progress">
              <div className="prog-bar">
                <div className="prog-fill" style={{ width: `${Math.min(100, (doneBars / Math.max(1, totalBars)) * 100)}%` }} />
              </div>
              <span className="mono muted-xs">{doneBars}/{totalBars} bars</span>
            </div>

            <button className="btn-ghost-border" onClick={() => handleFinishSession(true)}>
              <Flag size={13} /> 提前結算 AI 總結
            </button>
          </div>
        </div>

        {/* MIDDLE: FUTU LV2 ORDER BOOK + TIME & SALES / AI RADAR */}
        <div className="futu-depth-pane">
          <div className="pane-tabs">
            <button className={`pane-tab ${depthTab === 'book' ? 'active' : ''}`} onClick={() => setDepthTab('book')}>
              <Layers size={13} /> 五檔盤口
            </button>
            <button className={`pane-tab ${depthTab === 'radar' ? 'active' : ''}`} onClick={() => setDepthTab('radar')}>
              <Radar size={13} /> AI 盤勢雷達
            </button>
          </div>

          {depthTab === 'book' ? (
            <div className="orderbook-body">
              <div className="ob-section-label">
                <span>LV2 深度擺盤（點擊填價）</span>
                <span className="mono">{instrument.exchange}</span>
              </div>
              <div className="ob-rows">
                {bookData.asks.map((row) => (
                  <button key={row.label} className="ob-row ob-ask" onClick={() => handlePriceSelect(row.price)}>
                    <span className="ob-bar ob-bar-ask" style={{ width: `${row.pct}%` }} />
                    <span className="ob-lvl">{row.label}</span>
                    <span className="ob-price mono c-down">{row.price.toFixed(d)}</span>
                    <span className="ob-qty mono">{row.size}</span>
                  </button>
                ))}
              </div>

              {/* Futu Buy/Sell Ratio Bar */}
              <div className="ob-mid-bar">
                <div className="ob-ratio-labels mono">
                  <span className="c-up">買盤 {bookData.buyRatio}%</span>
                  <span className="ob-spread">價差 {instrument.tickSize}</span>
                  <span className="c-down">賣盤 {100 - bookData.buyRatio}%</span>
                </div>
                <div className="ob-ratio-track">
                  <div className="ob-ratio-buy" style={{ width: `${bookData.buyRatio}%` }} />
                  <div className="ob-ratio-sell" style={{ width: `${100 - bookData.buyRatio}%` }} />
                </div>
              </div>

              <div className="ob-rows">
                {bookData.bids.map((row) => (
                  <button key={row.label} className="ob-row ob-bid" onClick={() => handlePriceSelect(row.price)}>
                    <span className="ob-bar ob-bar-bid" style={{ width: `${row.pct}%` }} />
                    <span className="ob-lvl">{row.label}</span>
                    <span className="ob-price mono c-up">{row.price.toFixed(d)}</span>
                    <span className="ob-qty mono">{row.size}</span>
                  </button>
                ))}
              </div>

              <div className="ob-section-label" style={{ marginTop: 8 }}>
                <span>逐筆成交明細</span>
                <span className="mono">價 / 量</span>
              </div>
              <div className="tape-list mono">
                {bookData.tape.map((t) => (
                  <div key={t.id} className="tape-row">
                    <span className="tape-time">{t.time}</span>
                    <span className={t.side === 'buy' ? 'c-up' : 'c-down'}>
                      {t.price.toFixed(d)} {t.side === 'buy' ? '↑' : '↓'}
                    </span>
                    <span className="tape-size">{t.size}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="radar-body">
              <div className="radar-card">
                <span className="radar-k">Al Brooks Always-In 方向</span>
                <strong className={`radar-v ${analysis.alwaysIn === 'LONG' ? 'c-up' : analysis.alwaysIn === 'SHORT' ? 'c-down' : 'c-orange'}`}>
                  {analysis.alwaysInText}
                </strong>
              </div>
              <div className="radar-card">
                <span className="radar-k">最新 K 線型態 &amp; 計數</span>
                <strong className="radar-v">
                  {analysis.barTypes[analysis.barTypes.length - 1]?.label || '—'} · {analysis.counts.slice(-1)[0]?.label || '無計數'}
                </strong>
              </div>
              <div className="radar-card">
                <span className="radar-k">活躍 ICT FVG 缺口（{analysis.activeFVGs.length}）</span>
                {analysis.activeFVGs.slice(-3).map((f, i) => (
                  <div key={i} className="radar-mini mono">
                    <span className={f.type === 'bull' ? 'c-up' : 'c-down'}>{f.type === 'bull' ? '看漲 FVG+' : '看空 FVG-'}</span>
                    <span>{f.bottom.toFixed(d)} – {f.top.toFixed(d)}</span>
                  </div>
                ))}
                {analysis.activeFVGs.length === 0 && <span className="muted-xs">目前無未回補缺口</span>}
              </div>
              <div className="radar-card">
                <span className="radar-k">近期流動性掃蕩 (Sweep)</span>
                {analysis.recentSweeps.slice(-2).map((s, i) => (
                  <div key={i} className="radar-mini mono">
                    <span className="c-orange">剛掃 {s.type}</span>
                    <span>@ {s.price.toFixed(d)}</span>
                  </div>
                ))}
                {analysis.recentSweeps.length === 0 && <span className="muted-xs">近 6 根 K 線未出現掃流動性</span>}
              </div>
              <div className="radar-card">
                <span className="radar-k">價格與 20 EMA / VWAP 距離</span>
                <div className="radar-mini mono">
                  <span>vs EMA20</span>
                  <span>{lastBar && analysis.ema20[visibleEnd - 1] ? `${(lastBar.close - analysis.ema20[visibleEnd - 1]).toFixed(d)} pt` : '—'}</span>
                </div>
                <div className="radar-mini mono">
                  <span>vs VWAP</span>
                  <span>{lastBar && analysis.vwap[visibleEnd - 1] ? `${(lastBar.close - analysis.vwap[visibleEnd - 1]).toFixed(d)} pt` : '—'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: FUTU PROFESSIONAL ORDER TICKET */}
        <aside className="futu-ticket-pane">
          <div className="ticket-side-tabs">
            <button
              className={`side-tab side-buy ${orderSide === 'long' ? 'active' : ''}`}
              onClick={() => setOrderSide('long')}
            >
              買入做多
            </button>
            <button
              className={`side-tab side-sell ${orderSide === 'short' ? 'active' : ''}`}
              onClick={() => setOrderSide('short')}
            >
              賣出做空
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
                  <button
                    key={t}
                    className={`seg-pill ${orderType === t ? 'active' : ''}`}
                    onClick={() => {
                      setOrderType(t);
                      if (t !== 'market' && !limitPrice && lastBar) {
                        setLimitPrice(lastBar.close.toFixed(d));
                      }
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="ticket-row">
              <label className="t-label">委託價格 ({instrument.symbol})</label>
              {orderType === 'market' ? (
                <div className="market-price-box mono">
                  <span>對手最優市價</span>
                  <strong>{lastBar ? lastBar.close.toFixed(d) : '—'}</strong>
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
                <label className="t-label">止損 SL (點數)</label>
                <input
                  type="number"
                  className="field-dark mono"
                  step={instrument.tickSize}
                  value={slPts}
                  onChange={(e) => setSlPts(e.target.value)}
                />
              </div>
              <div>
                <label className="t-label">止盈 TP (點數)</label>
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
              <span className="t-label">預設盈虧比</span>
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
              <label className="t-label">綁定交易策略 (Playbook)</label>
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
              className={`btn-submit-order ${orderSide === 'long' ? 'btn-buy-solid' : 'btn-sell-solid'}`}
              onClick={handlePlaceOrder}
            >
              {orderType === 'market' ? '市價' : orderType === 'limit' ? '限價' : '條件'}
              {orderSide === 'long' ? '買入做多' : '賣出做空'} {instrument.symbol}
            </button>
            <div className="hotkey-mini">快捷鍵：Space 播放 · → 單步 · F 全平</div>
          </div>
        </aside>
      </div>

      {/* 3. FUTU BOTTOM MULTI-TAB ACCOUNT DOCK (4 RICH TABS!) */}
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
            <span>本場盈虧 <b className={sessionMetrics.netPnl >= 0 ? 'c-up' : 'c-down'}>{sessionMetrics.netPnl >= 0 ? '+' : '-'}${Math.abs(sessionMetrics.netPnl).toFixed(2)}</b></span>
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
                    <th>最新市價</th>
                    <th>止損 SL / 止盈 TP</th>
                    <th>浮動盈虧</th>
                    <th>當前 R</th>
                    <th>快捷管理</th>
                  </tr>
                </thead>
                <tbody>
                  {!position ? (
                    <tr><td colSpan={9} className="empty-td">目前空倉。可在右側下單面板進場，或點擊五檔盤口掛限價單。</td></tr>
                  ) : (
                    <tr>
                      <td><strong>{instrument.code}</strong></td>
                      <td className={position.side === 'long' ? 'c-up' : 'c-down'}><strong>{position.side === 'long' ? '多單' : '空單'}</strong></td>
                      <td className="mono">{position.qty} {instrument.unitLabel}</td>
                      <td className="mono">{position.entryPrice.toFixed(d)}</td>
                      <td className="mono">{lastBar?.close.toFixed(d)}</td>
                      <td className="mono">
                        <span className="c-down">{position.sl?.toFixed(d)}</span> / <span className="c-up">{position.tp?.toFixed(d)}</span>
                      </td>
                      <td className={`mono ${posUnrealUsd >= 0 ? 'c-up' : 'c-down'}`}>
                        <strong>{posUnrealUsd >= 0 ? '+' : '-'}${Math.abs(posUnrealUsd).toFixed(2)}</strong>
                      </td>
                      <td className={`mono ${posUnrealR >= 0 ? 'c-up' : 'c-down'}`}>
                        {posUnrealR >= 0 ? '+' : ''}{posUnrealR.toFixed(2)}R
                      </td>
                      <td>
                        <div className="inline-actions">
                          <button className="btn-xs-outline" onClick={handleBreakeven}>移至保本</button>
                          <button className="btn-xs-outline" onClick={handleCloseHalf}>平 50%</button>
                          <button className="btn-xs-danger" onClick={handleFlatten}>市價全平</button>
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
                    <tr><td colSpan={8} className="empty-td">尚無未成交掛單。點選五檔盤口任意價位或選擇「限價單 / 條件單」即可掛單！</td></tr>
                  ) : (
                    pendingOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="mono">{ord.time} ET</td>
                        <td><strong>{ord.symbol}</strong></td>
                        <td><span className="tag-pill">{ord.orderType === 'limit' ? '限價單 Limit' : '條件單 Stop'}</span></td>
                        <td className={ord.side === 'long' ? 'c-up' : 'c-down'}><strong>{ord.side === 'long' ? '買入' : '賣出'}</strong></td>
                        <td className="mono">{ord.price.toFixed(d)}</td>
                        <td className="mono">{ord.qty}</td>
                        <td className="mono">-{ord.slPts} / +{ord.tpPts} pt</td>
                        <td>
                          <button
                            className="btn-xs-danger"
                            onClick={() => {
                              setPendingOrders((prev) => prev.filter((x) => x.id !== ord.id));
                              onToast('已撤銷委託掛單');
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
                    <th>時間 (ET)</th>
                    <th>方向</th>
                    <th>數量</th>
                    <th>進場 → 出場</th>
                    <th>淨盈虧</th>
                    <th>R 倍數</th>
                    <th>AI / 進出理由標籤</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionTrades.length === 0 ? (
                    <tr><td colSpan={8} className="empty-td">本場尚未有已平倉成交紀錄。</td></tr>
                  ) : (
                    sessionTrades.map((t) => (
                      <tr key={t.id}>
                        <td className="mono">{t.entryTime} → {t.exitTime}</td>
                        <td className={t.side === 'long' ? 'c-up' : 'c-down'}><strong>{t.side === 'long' ? '多' : '空'}</strong></td>
                        <td className="mono">{t.qty}</td>
                        <td className="mono">{t.entryPrice.toFixed(d)} → {t.exitPrice.toFixed(d)}</td>
                        <td className={`mono ${t.netPnl >= 0 ? 'c-up' : 'c-down'}`}>
                          <strong>{t.netPnl >= 0 ? '+' : '-'}${Math.abs(t.netPnl).toFixed(2)}</strong>
                        </td>
                        <td className={`mono ${t.rMultiple >= 0 ? 'c-up' : 'c-down'}`}>
                          {t.rMultiple >= 0 ? '+' : ''}{t.rMultiple.toFixed(2)}R
                        </td>
                        <td>
                          <div className="tags-inline">
                            {(t.entryTags || []).map((id) => {
                              const meta = ENTRY_REASONS.find((r) => r.id === id);
                              return meta ? <span key={id} className={`tag-pill tag-${meta.type}`}>{meta.label}</span> : null;
                            })}
                            {(t.exitTags || []).map((id) => {
                              const meta = EXIT_REASONS.find((r) => r.id === id);
                              return meta ? <span key={id} className={`tag-pill tag-${meta.type}`}>{meta.label}</span> : null;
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
                            <Edit3 size={11} /> 理由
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
              <div className="acc-tile">
                <span>模擬總淨值</span>
                <strong>${(accountEquity + posUnrealUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div className="acc-tile">
                <span>可用購買力</span>
                <strong>${Math.max(0, accountEquity - (position ? position.qty * instrument.marginPerUnit : 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div className="acc-tile">
                <span>佔用保證金</span>
                <strong>${position ? (position.qty * instrument.marginPerUnit).toFixed(2) : '0.00'}</strong>
              </div>
              <div className="acc-tile">
                <span>本場已實現淨盈虧</span>
                <strong className={sessionMetrics.netPnl >= 0 ? 'c-up' : 'c-down'}>
                  {sessionMetrics.netPnl >= 0 ? '+' : '-'}${Math.abs(sessionMetrics.netPnl).toFixed(2)}
                </strong>
              </div>
              <div className="acc-tile">
                <span>本場累計手續費</span>
                <strong>${sessionTrades.reduce((s, t) => s + (t.fee || 0), 0).toFixed(2)}</strong>
              </div>
              <div className="acc-tile">
                <span>本場紀律分數</span>
                <strong className="c-orange">{sessionMetrics.disciplineScore} / 100</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
