// Market instruments, Futu-style LV2 5-level order book & Time & Sales tape synthesis,
// intraday OHLCV session generator with Unix UTC timestamps for lightweight-charts v5,
// CSV importer, and real-time Al Brooks + ICT + VWAP technical analysis.

export const INSTRUMENTS = [
  {
    symbol: 'MES',
    code: 'MES主連',
    name: '微型標普500期貨',
    exchange: 'CME',
    type: 'futures',
    basePrice: 6042.5,
    tickSize: 0.25,
    pointValue: 5.0,
    marginPerUnit: 50,
    feePerSide: 0.62,
    defaultQty: 1,
    defaultSLPoints: 4.0,
    defaultTPPoints: 8.0,
    volScale: 1.85,
    decimals: 2,
    unitLabel: '口',
    dayChangePct: 0.42,
  },
  {
    symbol: 'MNQ',
    code: 'MNQ主連',
    name: '微型納指100期貨',
    exchange: 'CME',
    type: 'futures',
    basePrice: 21465.0,
    tickSize: 0.25,
    pointValue: 2.0,
    marginPerUnit: 100,
    feePerSide: 0.62,
    defaultQty: 1,
    defaultSLPoints: 15.0,
    defaultTPPoints: 30.0,
    volScale: 8.4,
    decimals: 2,
    unitLabel: '口',
    dayChangePct: 0.68,
  },
  {
    symbol: 'ES',
    code: 'ES主連',
    name: '標準E-mini標普',
    exchange: 'CME',
    type: 'futures',
    basePrice: 6042.5,
    tickSize: 0.25,
    pointValue: 50.0,
    marginPerUnit: 500,
    feePerSide: 2.25,
    defaultQty: 1,
    defaultSLPoints: 3.0,
    defaultTPPoints: 6.0,
    volScale: 1.85,
    decimals: 2,
    unitLabel: '口',
    dayChangePct: 0.42,
  },
  {
    symbol: 'SPY',
    code: 'SPY.US',
    name: '標普500指數ETF',
    exchange: 'ARCA',
    type: 'stock',
    basePrice: 602.4,
    tickSize: 0.01,
    pointValue: 1.0,
    marginPerUnit: 150,
    feePerSide: 0.0,
    defaultQty: 50,
    defaultSLPoints: 0.6,
    defaultTPPoints: 1.2,
    volScale: 0.22,
    decimals: 2,
    unitLabel: '股',
    dayChangePct: 0.39,
  },
  {
    symbol: 'NVDA',
    code: 'NVDA.US',
    name: '英偉達 NVIDIA',
    exchange: 'NASDAQ',
    type: 'stock',
    basePrice: 143.2,
    tickSize: 0.01,
    pointValue: 1.0,
    marginPerUnit: 36,
    feePerSide: 0.0,
    defaultQty: 40,
    defaultSLPoints: 0.8,
    defaultTPPoints: 1.6,
    volScale: 0.29,
    decimals: 2,
    unitLabel: '股',
    dayChangePct: 1.85,
  },
  {
    symbol: 'QQQ',
    code: 'QQQ.US',
    name: '納指100 ETF',
    exchange: 'NASDAQ',
    type: 'stock',
    basePrice: 521.8,
    tickSize: 0.01,
    pointValue: 1.0,
    marginPerUnit: 130,
    feePerSide: 0.0,
    defaultQty: 40,
    defaultSLPoints: 0.7,
    defaultTPPoints: 1.4,
    volScale: 0.24,
    decimals: 2,
    unitLabel: '股',
    dayChangePct: 0.64,
  },
];

export const SCENARIOS = [
  {
    id: 'mixed',
    label: '隨機市場盲測（推薦）',
    category: 'random',
    shortDesc: '隨機抽取牛/熊趨勢、區間或掃流動性反轉劇本並隨機鏡像',
    startHourET: 9,
    startMinuteET: 30,
  },
  {
    id: 'trend_open_bull',
    label: '經典開盤趨勢日（Trend From Open）',
    category: 'archetype',
    shortDesc: '開盤突破後沿 20 EMA / VWAP 形成 H1/H2 階梯上行',
    startHourET: 9,
    startMinuteET: 30,
    revealTitle: '經典開盤多頭趨勢日（Al Brooks Trend From Open）',
    revealLesson:
      '美股開盤強勢 Breakout + 窄通道上行：20 EMA 全程托底，逆勢空單極易被掃。最佳打法為辨認 Always-In Long 後在 H1/H2 回調訊號順勢做多。',
    phases: [
      { ratio: 0.14, drift: -0.05, vol: 0.9, style: 'range' },
      { ratio: 0.18, drift: 0.88, vol: 1.35, style: 'spike' },
      { ratio: 0.14, drift: -0.22, vol: 0.75, style: 'pullback' },
      { ratio: 0.26, drift: 0.56, vol: 0.95, style: 'channel' },
      { ratio: 0.10, drift: -0.18, vol: 0.7, style: 'pullback' },
      { ratio: 0.18, drift: 0.46, vol: 0.85, style: 'channel' },
    ],
  },
  {
    id: 'cpi_sweep_reversal',
    label: 'CPI 急殺洗盤 V 轉日（Liquidity Sweep）',
    category: 'archetype',
    shortDesc: '先造等低 SSL，急殺誘空後大陽線強勢位移 V 轉',
    startHourET: 8,
    startMinuteET: 30,
    revealTitle: 'CPI 數據掃流動性 V 轉（ICT Judas Swing / SSL Sweep）',
    revealLesson:
      '價格先在下方築出 Equal Lows（SSL），隨後急殺擊穿前低觸發止損；爆出強勢位移與 MSS 留下看漲 FVG 後，回補缺口做多具極高盈虧比。',
    phases: [
      { ratio: 0.22, drift: -0.02, vol: 0.75, style: 'range' },
      { ratio: 0.14, drift: -1.18, vol: 1.85, style: 'spike' },
      { ratio: 0.18, drift: 1.18, vol: 1.55, style: 'spike' },
      { ratio: 0.12, drift: -0.32, vol: 0.85, style: 'pullback' },
      { ratio: 0.34, drift: 0.64, vol: 1.0, style: 'channel' },
    ],
  },
  {
    id: 'ict_silver_bullet',
    label: '紐約 10:00 Silver Bullet 模型',
    category: 'archetype',
    shortDesc: '10:00–11:00 ET 窗口出現掃高 BSL + MSS + Bearish FVG',
    startHourET: 10,
    startMinuteET: 0,
    revealTitle: 'ICT NY AM Silver Bullet（10:00–11:00 ET 看空模型）',
    revealLesson:
      '10:00–11:00 銀彈窗口先上衝掃掉早盤 BSL 流動性，隨即強勢陰線位移並破位 MSS 留下 Bearish FVG，限價回補缺口放空瞄準對側 SSL。',
    phases: [
      { ratio: 0.20, drift: 0.38, vol: 0.9, style: 'channel' },
      { ratio: 0.12, drift: 0.94, vol: 1.25, style: 'spike' },
      { ratio: 0.20, drift: -1.08, vol: 1.45, style: 'spike' },
      { ratio: 0.14, drift: 0.34, vol: 0.78, style: 'pullback' },
      { ratio: 0.34, drift: -0.70, vol: 1.05, style: 'channel' },
    ],
  },
  {
    id: 'ab_wedge_reversal',
    label: '楔形三推頂反轉（Wedge Top MTR）',
    category: 'archetype',
    shortDesc: '三推竭盡跌破趨勢線後形成 LH MTR 走出波段回落',
    startHourET: 9,
    startMinuteET: 45,
    revealTitle: 'Al Brooks 楔形三推頂反轉（Wedge Top / LH MTR）',
    revealLesson:
      '三推上漲動能遞減後有效跌破趨勢線與 20 EMA，回測形成 Lower High MTR，標準 40% 勝率博取 2.5R+ 的波段結構。',
    phases: [
      { ratio: 0.16, drift: 0.66, vol: 1.1, style: 'channel' },
      { ratio: 0.08, drift: -0.35, vol: 0.75, style: 'pullback' },
      { ratio: 0.14, drift: 0.48, vol: 0.95, style: 'channel' },
      { ratio: 0.08, drift: -0.30, vol: 0.75, style: 'pullback' },
      { ratio: 0.12, drift: 0.28, vol: 0.85, style: 'exhaustion' },
      { ratio: 0.14, drift: -0.85, vol: 1.35, style: 'spike' },
      { ratio: 0.08, drift: 0.28, vol: 0.72, style: 'pullback' },
      { ratio: 0.20, drift: -0.66, vol: 1.0, style: 'channel' },
    ],
  },
  {
    id: 'range_barbwire',
    label: '窄幅震盪假突破日（Trading Range）',
    category: 'archetype',
    shortDesc: '上下邊緣反覆刺穿拉回，專考耐心與 80% 區間鐵律',
    startHourET: 10,
    startMinuteET: 30,
    revealTitle: 'Al Brooks 交易區間震盪日（80% 突破失敗）',
    revealLesson:
      '區間內約 80% 邊緣突破會失敗拉回！切忌追突破，應在上下緣假突破（FBO）反向輕倉快進快出。',
    phases: [
      { ratio: 0.18, drift: 0.38, vol: 0.95, style: 'range' },
      { ratio: 0.18, drift: -0.40, vol: 0.95, style: 'range' },
      { ratio: 0.16, drift: 0.42, vol: 1.05, style: 'exhaustion' },
      { ratio: 0.18, drift: -0.44, vol: 1.05, style: 'range' },
      { ratio: 0.15, drift: 0.36, vol: 0.9, style: 'range' },
      { ratio: 0.15, drift: -0.32, vol: 0.85, style: 'range' },
    ],
  },
  {
    id: 'bear_trend_day',
    label: '強勢空頭趨勢日（Bear Trend Day）',
    category: 'archetype',
    shortDesc: '開盤急破後反彈受阻 20 EMA，L1/L2 連續殺跌',
    startHourET: 9,
    startMinuteET: 30,
    revealTitle: '強勢空頭趨勢日（Always-In Short / L2 Bear Flags）',
    revealLesson:
      '全場由賣方掌控，任何反彈綠 K 多數只是 L1/L2 熊旗。順勢於 20 EMA 下方或 Bearish FVG 放空方為正解。',
    phases: [
      { ratio: 0.12, drift: 0.08, vol: 0.85, style: 'range' },
      { ratio: 0.22, drift: -0.90, vol: 1.35, style: 'spike' },
      { ratio: 0.12, drift: 0.24, vol: 0.72, style: 'pullback' },
      { ratio: 0.28, drift: -0.60, vol: 1.0, style: 'channel' },
      { ratio: 0.10, drift: 0.20, vol: 0.70, style: 'pullback' },
      { ratio: 0.16, drift: -0.52, vol: 0.95, style: 'channel' },
    ],
  },
];

export function roundToTick(val, tick) {
  return Math.round(val / tick) * tick;
}

function gaussianRandom() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

export function formatNYTime(totalMinutes) {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getKillZoneLabel(totalMinutes) {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = wrapped / 60;
  if (h >= 10 && h < 11) return { label: 'Silver Bullet 10–11', color: '#FF7A1A', hot: true };
  if (h >= 8.5 && h < 10) return { label: 'NY AM Kill Zone', color: '#00C076', hot: true };
  if (h >= 11 && h < 12) return { label: 'London Close KZ', color: '#2997FF', hot: false };
  if (h >= 14 && h < 15) return { label: 'PM Silver Bullet', color: '#FF7A1A', hot: true };
  if (h >= 2 && h < 5) return { label: 'London Kill Zone', color: '#2997FF', hot: true };
  return { label: '常規盤中時段', color: '#6E7F9C', hot: false };
}

export function generateSession({
  instrument,
  scenarioId = 'mixed',
  durationMinutes = 10,
  barSeconds = 60,
}) {
  let chosenScenario = SCENARIOS.find((s) => s.id === scenarioId);
  if (!chosenScenario || chosenScenario.id === 'mixed') {
    const pool = SCENARIOS.filter((s) => s.category === 'archetype');
    chosenScenario = pool[Math.floor(Math.random() * pool.length)];
  }

  const effectiveBarSeconds = durationMinutes <= 5 && barSeconds >= 60 ? 30 : barSeconds;
  const sessionBarCount = Math.max(12, Math.round((durationMinutes * 60) / effectiveBarSeconds));
  const warmupBars = 48;

  const tick = instrument.tickSize;
  const baseVol = instrument.volScale * Math.sqrt(effectiveBarSeconds / 60);
  let price = roundToTick(instrument.basePrice * (1 + (Math.random() - 0.5) * 0.012), tick);

  // Use a clean UTC base day so lightweight-charts renders NY clock labels directly
  const baseDayEpoch = Date.UTC(2026, 11, 22, 0, 0, 0) / 1000;
  const sessionStartMin = chosenScenario.startHourET * 60 + chosenScenario.startMinuteET;
  const bars = [];

  const preDrift = (Math.random() - 0.5) * 0.14;
  for (let i = 0; i < warmupBars; i++) {
    const offsetSec = (i - warmupBars) * effectiveBarSeconds;
    const nyMin = sessionStartMin + offsetSec / 60;
    const utcTime = Math.floor(baseDayEpoch + nyMin * 60);
    const wave = Math.sin(i * 0.34) * 0.28 + preDrift;
    const bar = makeBar(price, wave, baseVol * 0.82, 'range', tick, nyMin, utcTime, effectiveBarSeconds, true);
    bars.push(bar);
    price = bar.close;
  }

  const flipDir = scenarioId === 'mixed' && Math.random() < 0.5 ? -1 : 1;
  const phases = chosenScenario.phases || [{ ratio: 1, drift: 0, vol: 1, style: 'range' }];
  let cursor = 0;

  for (let pIdx = 0; pIdx < phases.length; pIdx++) {
    const p = phases[pIdx];
    const count = pIdx === phases.length - 1
      ? sessionBarCount - cursor
      : Math.max(2, Math.round(sessionBarCount * p.ratio));
    for (let k = 0; k < count && cursor < sessionBarCount; k++) {
      const nyMin = sessionStartMin + (cursor * effectiveBarSeconds) / 60;
      const utcTime = Math.floor(baseDayEpoch + nyMin * 60);
      const bar = makeBar(
        price,
        p.drift * flipDir * (0.72 + Math.random() * 0.56),
        baseVol * p.vol,
        p.style,
        tick,
        nyMin,
        utcTime,
        effectiveBarSeconds,
        false
      );
      bars.push(bar);
      price = bar.close;
      cursor++;
    }
  }

  let revealTitle = chosenScenario.revealTitle;
  let revealLesson = chosenScenario.revealLesson;
  if (flipDir === -1) {
    revealTitle = `${revealTitle}（鏡像反轉版）`;
    revealLesson = `${revealLesson} 注：本次盲測已自動進行多空鏡像，專練即時判讀結構！`;
  }

  return {
    bars,
    warmupBars,
    sessionBarCount,
    durationMinutes,
    barSeconds: effectiveBarSeconds,
    openRefPrice: bars[warmupBars - 1]?.close || bars[0].open,
    scenario: {
      ...chosenScenario,
      revealTitle,
      revealLesson,
      flipped: flipDir === -1,
    },
    isCSV: false,
  };
}

function makeBar(prevClose, driftFactor, vol, style, tick, nyMin, utcTime, barSeconds, isWarmup) {
  const open = roundToTick(prevClose + (Math.random() - 0.5) * vol * 0.08, tick);
  let body = (driftFactor * 0.42 + gaussianRandom() * 0.50) * vol;
  if (style === 'spike') body = (driftFactor * 0.72 + gaussianRandom() * 0.35) * vol;
  else if (style === 'exhaustion') body = (driftFactor * 0.25 + gaussianRandom() * 0.38) * vol;
  else if (style === 'pullback') body = (driftFactor * 0.45 + gaussianRandom() * 0.32) * vol;

  const close = roundToTick(open + body, tick);
  const bodyHigh = Math.max(open, close);
  const bodyLow = Math.min(open, close);

  let upWickMult = style === 'exhaustion' ? 0.95 : style === 'spike' ? 0.24 : 0.48;
  let dnWickMult = style === 'exhaustion' ? 0.95 : style === 'spike' ? 0.24 : 0.48;
  if (style === 'spike' && driftFactor > 0) upWickMult = 0.16;
  if (style === 'spike' && driftFactor < 0) dnWickMult = 0.16;

  const high = roundToTick(bodyHigh + Math.abs(gaussianRandom()) * vol * upWickMult, tick);
  const low = roundToTick(bodyLow - Math.abs(gaussianRandom()) * vol * dnWickMult, tick);

  const range = Math.max(tick, high - low);
  const volume = Math.max(
    180,
    Math.round((950 + (range / Math.max(tick, vol)) * 1250 + Math.random() * 650) * (barSeconds / 60))
  );

  return {
    time: utcTime,
    timeLabel: formatNYTime(nyMin),
    nyMinutes: nyMin,
    open,
    high: Math.max(high, bodyHigh),
    low: Math.min(low, bodyLow),
    close,
    volume,
    isWarmup,
  };
}

export function parseCSVToSession(csvText, instrument) {
  const lines = csvText.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 30) throw new Error('CSV 數據至少需要 30 根 K 線');

  const header = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/"/g, ''));
  const findCol = (names) => header.findIndex((h) => names.some((n) => h.includes(n)));
  const iTime = findCol(['time', 'date', 'ts']);
  const iOpen = findCol(['open']);
  const iHigh = findCol(['high']);
  const iLow = findCol(['low']);
  const iClose = findCol(['close']);
  const iVol = findCol(['vol']);
  if (iOpen < 0 || iHigh < 0 || iLow < 0 || iClose < 0) {
    throw new Error('找不到 open, high, low, close 欄位');
  }

  const baseDayEpoch = Date.UTC(2026, 11, 22, 9, 30, 0) / 1000;
  const allBars = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/"/g, ''));
    const o = parseFloat(cols[iOpen]);
    const h = parseFloat(cols[iHigh]);
    const l = parseFloat(cols[iLow]);
    const c = parseFloat(cols[iClose]);
    if (!Number.isFinite(o) || !Number.isFinite(h) || !Number.isFinite(l) || !Number.isFinite(c)) continue;
    const rawTime = iTime >= 0 ? cols[iTime] : `${i}`;
    let timeLabel = formatNYTime(570 + i);
    let nyMin = 570 + i;
    if (rawTime.includes(':')) {
      const m = rawTime.match(/(\d{1,2}):(\d{2})/);
      if (m) {
        timeLabel = `${m[1].padStart(2, '0')}:${m[2]}`;
        nyMin = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      }
    }
    const v = iVol >= 0 ? Math.max(100, parseFloat(cols[iVol]) || 1000) : 1000;
    allBars.push({
      time: baseDayEpoch + i * 60,
      timeLabel,
      nyMinutes: nyMin,
      open: o,
      high: Math.max(o, h, l, c),
      low: Math.min(o, h, l, c),
      close: c,
      volume: v,
      isWarmup: false,
    });
  }

  if (allBars.length < 30) throw new Error('有效 K 線不足 30 筆');
  const maxTotal = 120;
  let slice = allBars;
  if (allBars.length > maxTotal) {
    const start = Math.floor(Math.random() * (allBars.length - maxTotal));
    slice = allBars.slice(start, start + maxTotal);
  }
  const warmupBars = Math.min(40, Math.floor(slice.length * 0.4));
  slice.forEach((b, idx) => { b.isWarmup = idx < warmupBars; });

  return {
    bars: slice,
    warmupBars,
    sessionBarCount: slice.length - warmupBars,
    durationMinutes: slice.length - warmupBars,
    barSeconds: 60,
    openRefPrice: slice[warmupBars - 1]?.close || slice[0].open,
    scenario: {
      id: 'csv_custom',
      label: `自訂歷史 CSV (${instrument.symbol})`,
      category: 'csv',
      revealTitle: '自訂真實歷史數據回放',
      revealLesson: '這是你匯入的真實歷史 CSV 區段。建議完成標籤復盤以累積策略驗證樣本。',
    },
    isCSV: true,
  };
}

/**
 * Generates Futu-style LV2 5-Level Order Book + Buy/Sell pressure ratio + Time & Sales tape
 * derived dynamically from the current bar's price, momentum, and volume.
 */
export function buildOrderBookAndTape(bar, instrument, seedOffset = 0) {
  if (!bar) return { asks: [], bids: [], buyRatio: 50, tape: [] };
  const tick = instrument.tickSize;
  const price = bar.close;
  const isBull = bar.close >= bar.open;
  const momentum = Math.min(1, Math.abs(bar.close - bar.open) / Math.max(tick, bar.high - bar.low));

  // Deterministic pseudo-random based on bar time & seed so UI doesn't jitter unnecessarily
  let s = Math.abs(Math.floor(bar.time * 13 + bar.volume * 7 + seedOffset * 31)) || 12345;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };

  const asks = [];
  const bids = [];
  let totalAsk = 0;
  let totalBid = 0;

  for (let lvl = 1; lvl <= 5; lvl++) {
    const askP = roundToTick(price + lvl * tick, tick);
    const bidP = roundToTick(price - (lvl - 1) * tick, tick);
    const baseSize = instrument.type === 'futures' ? 28 : 420;
    const askBias = isBull ? 0.82 : 1.18 + momentum * 0.2;
    const bidBias = isBull ? 1.18 + momentum * 0.2 : 0.82;
    const askVol = Math.max(3, Math.round((baseSize * (0.45 + rand() * 1.4) + lvl * 8) * askBias));
    const bidVol = Math.max(3, Math.round((baseSize * (0.45 + rand() * 1.4) + lvl * 8) * bidBias));
    totalAsk += askVol;
    totalBid += bidVol;
    asks.push({ level: lvl, label: `賣${lvl}`, price: askP, size: askVol });
    bids.push({ level: lvl, label: `買${lvl}`, price: bidP, size: bidVol });
  }

  const maxLvlSize = Math.max(1, ...asks.map((a) => a.size), ...bids.map((b) => b.size));
  asks.reverse(); // Display Ask5 down to Ask1 like Futu!
  asks.forEach((a) => { a.pct = Math.round((a.size / maxLvlSize) * 100); });
  bids.forEach((b) => { b.pct = Math.round((b.size / maxLvlSize) * 100); });

  const buyRatio = Math.round((totalBid / Math.max(1, totalBid + totalAsk)) * 100);

  // Generate 10 Time & Sales tick prints inside current bar range
  const tape = [];
  for (let i = 0; i < 10; i++) {
    const r = rand();
    const side = r < (isBull ? 0.62 : 0.38) ? 'buy' : 'sell';
    const pOffset = (rand() - 0.5) * Math.min(bar.high - bar.low, tick * 4);
    const printPrice = roundToTick(Math.max(bar.low, Math.min(bar.high, price + pOffset)), tick);
    const size = instrument.type === 'futures'
      ? Math.max(1, Math.round(1 + rand() * 24))
      : Math.max(10, Math.round((1 + rand() * 18) * 10));
    const sec = String(Math.max(0, 58 - i * 5)).padStart(2, '0');
    tape.push({
      id: `${bar.time}-${i}`,
      time: `${bar.timeLabel}:${sec}`,
      price: printPrice,
      size,
      side,
    });
  }

  return { asks, bids, buyRatio, totalBid, totalAsk, tape };
}

/**
 * Technical analysis over visible bars: EMA20, VWAP, ICT FVGs, Swing BSL/SSL & Sweeps, Al Brooks H1/H2/L1/L2.
 */
export function analyzeVisibleBars(bars) {
  const n = bars.length;
  const ema20 = new Array(n).fill(null);
  const vwap = new Array(n).fill(null);
  const k = 2 / (20 + 1);

  let cumPV = 0;
  let cumV = 0;
  for (let i = 0; i < n; i++) {
    const b = bars[i];
    ema20[i] = i === 0 ? b.close : b.close * k + ema20[i - 1] * (1 - k);
    const typical = (b.high + b.low + b.close) / 3;
    cumPV += typical * b.volume;
    cumV += b.volume;
    vwap[i] = cumV > 0 ? cumPV / cumV : b.close;
  }

  const barTypes = bars.map((b, i) => {
    const range = Math.max(0.0001, b.high - b.low);
    const body = Math.abs(b.close - b.open);
    const bodyRatio = body / range;
    const isBull = b.close > b.open;
    let label = '普通 K 線';
    if (i > 0) {
      const p = bars[i - 1];
      if (b.high <= p.high && b.low >= p.low) label = '孕線 Inside Bar';
      else if (b.high >= p.high && b.low <= p.low) label = '外包 Outside Bar';
    }
    if (bodyRatio < 0.25) label = '十字星 Doji';
    else if (bodyRatio > 0.68) label = isBull ? '強勢陽線 Bull Trend' : '強勢陰線 Bear Trend';
    return { bodyRatio, isBull, label };
  });

  const fvgs = [];
  for (let i = 2; i < n; i++) {
    const b1 = bars[i - 2];
    const b2 = bars[i - 1];
    const b3 = bars[i];
    const midRange = b2.high - b2.low;
    if (midRange <= 0) continue;
    if (b3.low > b1.high && b3.low - b1.high >= midRange * 0.12) {
      let mitigated = false;
      for (let j = i + 1; j < n; j++) if (bars[j].low <= b1.high) { mitigated = true; break; }
      fvgs.push({ type: 'bull', startIdx: i - 1, time: b2.time, top: b3.low, bottom: b1.high, mitigated });
    }
    if (b1.low > b3.high && b1.low - b3.high >= midRange * 0.12) {
      let mitigated = false;
      for (let j = i + 1; j < n; j++) if (bars[j].high >= b1.low) { mitigated = true; break; }
      fvgs.push({ type: 'bear', startIdx: i - 1, time: b2.time, top: b1.low, bottom: b3.high, mitigated });
    }
  }

  const swings = [];
  for (let i = 2; i < n - 1; i++) {
    const b = bars[i];
    if (b.high > bars[i - 1].high && b.high > bars[i - 2].high && b.high >= bars[i + 1].high) {
      let sweptAt = -1;
      for (let j = i + 2; j < n; j++) if (bars[j].high > b.high) { sweptAt = j; break; }
      swings.push({ type: 'BSL', idx: i, time: b.time, price: b.high, sweptAt });
    }
    if (b.low < bars[i - 1].low && b.low < bars[i - 2].low && b.low <= bars[i + 1].low) {
      let sweptAt = -1;
      for (let j = i + 2; j < n; j++) if (bars[j].low < b.low) { sweptAt = j; break; }
      swings.push({ type: 'SSL', idx: i, time: b.time, price: b.low, sweptAt });
    }
  }

  const counts = [];
  let bullPB = 0, bearPB = 0, inBullPB = false, inBearPB = false;
  for (let i = 5; i < n; i++) {
    const b = bars[i];
    const p = bars[i - 1];
    const e = ema20[i];
    const ePrev = ema20[i - 4];
    const trendUp = e > ePrev && b.close >= e * 0.998;
    const trendDn = e < ePrev && b.close <= e * 1.002;
    if (trendUp) {
      bearPB = 0; inBearPB = false;
      if (b.high < p.high) inBullPB = true;
      else if (inBullPB && b.high > p.high) {
        bullPB++; inBullPB = false;
        if (bullPB <= 3) counts.push({ idx: i, time: b.time, label: `H${bullPB}`, dir: 'long', price: b.low });
        if (bullPB >= 3) bullPB = 0;
      }
    } else if (trendDn) {
      bullPB = 0; inBullPB = false;
      if (b.low > p.low) inBearPB = true;
      else if (inBearPB && b.low < p.low) {
        bearPB++; inBearPB = false;
        if (bearPB <= 3) counts.push({ idx: i, time: b.time, label: `L${bearPB}`, dir: 'short', price: b.high });
        if (bearPB >= 3) bearPB = 0;
      }
    }
  }

  let alwaysIn = 'TRADING_RANGE';
  let alwaysInText = '區間震盪 (Trading Range)';
  if (n >= 12) {
    const last = bars[n - 1];
    const eNow = ema20[n - 1];
    const e8 = ema20[n - 9];
    const recent = bars.slice(-8);
    const bullCount = recent.filter((x) => x.close > x.open).length;
    const aboveEMA = recent.filter((x, idx) => x.close > ema20[n - 8 + idx]).length;
    if (last.close > eNow && eNow > e8 && (bullCount >= 5 || aboveEMA >= 6)) {
      alwaysIn = 'LONG';
      alwaysInText = '偏多主導 (Always-In Long)';
    } else if (last.close < eNow && eNow < e8 && (bullCount <= 3 || aboveEMA <= 2)) {
      alwaysIn = 'SHORT';
      alwaysInText = '偏空主導 (Always-In Short)';
    }
  }

  return {
    ema20,
    vwap,
    barTypes,
    fvgs,
    activeFVGs: fvgs.filter((f) => !f.mitigated),
    swings,
    activeSwings: swings.filter((s) => s.sweptAt === -1).slice(-4),
    recentSweeps: swings.filter((s) => s.sweptAt >= n - 6),
    counts,
    alwaysIn,
    alwaysInText,
  };
}
