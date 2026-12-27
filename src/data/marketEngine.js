// Market instruments, volatility-clustered intraday OHLCV generator (11 archetypes + randomized perturbations),
// institutional key levels (PDH/PDL/ONH/ONL/NY Open/Midnight Open), zero-lookahead MTF bar aggregation,
// intelligent CSV importer (auto timeframe detection), and RTH-anchored VWAP / ATR / Multi-FVG / MSS / H1-H2 engine.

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
    defaultQty: 2,
    defaultSLPoints: 4.0,
    defaultTPPoints: 8.0,
    volScale: 1.85,
    roundStep: 25,
    decimals: 2,
    unitLabel: '口',
    dayChangePct: 0.42,
    sparkline: [6017, 6019, 6015, 6021, 6025, 6023, 6028, 6026, 6031, 6034, 6030, 6035, 6038, 6036, 6040, 6039, 6044, 6042.5],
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
    roundStep: 100,
    decimals: 2,
    unitLabel: '口',
    dayChangePct: -0.34,
    sparkline: [21538, 21545, 21520, 21530, 21512, 21495, 21505, 21488, 21492, 21476, 21484, 21470, 21462, 21474, 21458, 21468, 21460, 21465],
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
    roundStep: 25,
    decimals: 2,
    unitLabel: '口',
    dayChangePct: 0.41,
    sparkline: [6018, 6020, 6016, 6022, 6024, 6027, 6025, 6030, 6033, 6031, 6036, 6039, 6037, 6041, 6040, 6043, 6041, 6042.5],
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
    roundStep: 5,
    decimals: 2,
    unitLabel: '股',
    dayChangePct: 0.39,
    sparkline: [600.1, 600.4, 599.9, 600.6, 600.9, 600.7, 601.2, 601.5, 601.1, 601.6, 601.9, 601.8, 602.1, 602.0, 602.5, 602.2, 602.4],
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
    roundStep: 5,
    decimals: 2,
    unitLabel: '股',
    dayChangePct: 1.85,
    sparkline: [140.6, 140.9, 140.4, 141.1, 141.5, 141.2, 141.9, 142.3, 142.0, 142.6, 142.4, 142.9, 143.1, 142.8, 143.4, 143.0, 143.2],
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
    roundStep: 5,
    decimals: 2,
    unitLabel: '股',
    dayChangePct: -0.28,
    sparkline: [523.3, 523.5, 523.0, 523.2, 522.8, 522.5, 522.7, 522.3, 522.4, 522.0, 522.2, 521.9, 521.6, 522.0, 521.7, 521.9, 521.8],
  },
];

export const SCENARIOS = [
  {
    id: 'mixed',
    label: '隨機市場盲測（推薦 · 11 種結構）',
    category: 'random',
    shortDesc: '隨機抽取 11 種實盤原型並隨機鏡像與節奏擾動，杜絕背版',
    startHourET: 9,
    startMinuteET: 30,
  },
  {
    id: 'trend_open_bull',
    label: '開盤趨勢日（Trend From Open）',
    category: 'archetype',
    shortDesc: '開盤強突破後沿 20 EMA / RTH VWAP 階梯上行',
    startHourET: 9,
    startMinuteET: 30,
    revealTitle: '開盤多頭趨勢日（Price Action Trend From Open）',
    revealLesson:
      '美盤開盤強勢 Breakout 轉入窄通道：20 EMA 與 RTH VWAP 全程托底，逆勢摸頂極易被掃。最佳策略為辨認 Always-In Long 後等待 H1/H2 回調順勢做多。',
    phases: [
      { ratio: 0.12, drift: -0.04, vol: 0.9, style: 'range' },
      { ratio: 0.19, drift: 0.86, vol: 1.38, style: 'spike' },
      { ratio: 0.13, drift: -0.24, vol: 0.78, style: 'pullback' },
      { ratio: 0.26, drift: 0.56, vol: 0.96, style: 'channel' },
      { ratio: 0.11, drift: -0.20, vol: 0.74, style: 'pullback' },
      { ratio: 0.19, drift: 0.48, vol: 0.88, style: 'channel' },
    ],
  },
  {
    id: 'cpi_sweep_reversal',
    label: 'CPI 急殺洗盤 V 轉日（Liquidity Sweep）',
    category: 'archetype',
    shortDesc: '先造等低 SSL，數據急殺掃損後強位移 MSS 反轉',
    startHourET: 8,
    startMinuteET: 30,
    revealTitle: '宏觀數據掃流動性 V 轉（SSL Sweep + MSS）',
    revealLesson:
      '價格先在下方築出 Equal Lows，數據公佈急殺擊穿止損；爆出強勢位移與 MSS 留下看漲 FVG 後，回踩缺口進場具備極佳盈虧比（注意數據時段止損滑價）。',
    phases: [
      { ratio: 0.21, drift: -0.02, vol: 0.75, style: 'range' },
      { ratio: 0.13, drift: -1.24, vol: 1.95, style: 'spike' },
      { ratio: 0.18, drift: 1.18, vol: 1.6, style: 'spike' },
      { ratio: 0.13, drift: -0.34, vol: 0.88, style: 'pullback' },
      { ratio: 0.35, drift: 0.64, vol: 1.0, style: 'channel' },
    ],
  },
  {
    id: 'ict_silver_bullet',
    label: '紐約 10:00 黃金窗口模型（10–11 ET）',
    category: 'archetype',
    shortDesc: '10:00–11:00 ET 窗口掃高 BSL + 位移 MSS + Bearish FVG',
    startHourET: 10,
    startMinuteET: 0,
    revealTitle: '紐約 10:00–11:00 黃金窗口反轉模型（BSL Sweep + FVG）',
    revealLesson:
      '10:00 窗口先上衝掃掉早盤 BSL 流動性，隨即強陰線位移並破位 MSS 留下 Bearish FVG，限價回補缺口做空瞄準對側 SSL 或前低。',
    phases: [
      { ratio: 0.19, drift: 0.40, vol: 0.9, style: 'channel' },
      { ratio: 0.12, drift: 0.96, vol: 1.28, style: 'spike' },
      { ratio: 0.21, drift: -1.10, vol: 1.48, style: 'spike' },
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
    revealTitle: '楔形三推頂反轉（Wedge Top / LH MTR）',
    revealLesson:
      '三推上漲動能遞減後有效跌破趨勢線與 20 EMA，回測形成 Lower High MTR，標準 40% 勝率博取 2.5R+ 的波段結構。',
    phases: [
      { ratio: 0.16, drift: 0.66, vol: 1.1, style: 'channel' },
      { ratio: 0.08, drift: -0.35, vol: 0.75, style: 'pullback' },
      { ratio: 0.14, drift: 0.48, vol: 0.95, style: 'channel' },
      { ratio: 0.08, drift: -0.30, vol: 0.75, style: 'pullback' },
      { ratio: 0.12, drift: 0.28, vol: 0.85, style: 'exhaustion' },
      { ratio: 0.14, drift: -0.88, vol: 1.38, style: 'spike' },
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
    revealTitle: '交易區間震盪日（80% 邊緣突破失敗）',
    revealLesson:
      '震盪區間內約 80% 邊緣突破會失敗拉回！切忌在區間邊緣追突破，應待假突破失敗（FBO）反向輕倉或保持空倉觀望。',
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
      '全場由賣方掌控，任何反彈陽線多數只是 L1/L2 熊旗。順勢於 20 EMA 下方或 Bearish FVG 放空方為正解，嚴禁抄底接飛刀。',
    phases: [
      { ratio: 0.12, drift: 0.08, vol: 0.85, style: 'range' },
      { ratio: 0.22, drift: -0.92, vol: 1.38, style: 'spike' },
      { ratio: 0.12, drift: 0.24, vol: 0.72, style: 'pullback' },
      { ratio: 0.28, drift: -0.60, vol: 1.0, style: 'channel' },
      { ratio: 0.10, drift: 0.20, vol: 0.70, style: 'pullback' },
      { ratio: 0.16, drift: -0.52, vol: 0.95, style: 'channel' },
    ],
  },
  {
    id: 'opening_drive_gap',
    label: '跳空回補後反攻（Gap Fill & Go）',
    category: 'archetype',
    shortDesc: '早盤高開先回補開盤缺口與 VWAP，獲支撐後二段爆發',
    startHourET: 9,
    startMinuteET: 30,
    openingGapMult: 2.6,
    revealTitle: '跳空缺口回補反攻（Gap Fill → VWAP Bounce）',
    revealLesson:
      '高開後追高容易被回測止損；機構常回補開盤價/VWAP 吸籌後才啟動主升段，耐心等 5m 止跌訊號再切入。',
    phases: [
      { ratio: 0.15, drift: 0.32, vol: 1.25, style: 'exhaustion' },
      { ratio: 0.24, drift: -0.78, vol: 1.15, style: 'pullback' },
      { ratio: 0.12, drift: 0.05, vol: 0.82, style: 'range' },
      { ratio: 0.27, drift: 0.88, vol: 1.32, style: 'spike' },
      { ratio: 0.22, drift: 0.52, vol: 0.95, style: 'channel' },
    ],
  },
  {
    id: 'midnight_judas',
    label: '午夜開盤假突破（Midnight Open Judas）',
    category: 'archetype',
    shortDesc: '美盤初段故意衝越午夜開盤價與隔夜高點，隨即反殺',
    startHourET: 9,
    startMinuteET: 30,
    revealTitle: '午夜開盤價假動作（Judas Swing 誘多反殺）',
    revealLesson:
      '美盤 09:30–09:50 常見假突破 ONH/Midnight Open 吸引追高盤，一旦出現長上影與 MSS 跌破，順勢回空目標對準 ONL/PDL。',
    phases: [
      { ratio: 0.18, drift: 0.74, vol: 1.25, style: 'spike' },
      { ratio: 0.10, drift: 0.14, vol: 0.95, style: 'exhaustion' },
      { ratio: 0.22, drift: -1.04, vol: 1.48, style: 'spike' },
      { ratio: 0.14, drift: 0.30, vol: 0.80, style: 'pullback' },
      { ratio: 0.36, drift: -0.64, vol: 1.02, style: 'channel' },
    ],
  },
  {
    id: 'fomc_two_sided',
    label: 'FOMC 雙向掃止損（Two-Sided Whip）',
    category: 'archetype',
    shortDesc: '先向上暴力插針再向下急殺掃兩邊止損，最後才出真方向',
    startHourET: 14,
    startMinuteET: 0,
    revealTitle: 'FOMC 雙向洗盤日（雙掃 BSL + SSL 後真位移）',
    revealLesson:
      '重大利率決議前 10 分鐘雙向劇烈洗盤且滑價極大！老手會等待「兩邊流動性都掃完」並走出真實 MSS 與 5m 收盤後才進場。',
    phases: [
      { ratio: 0.16, drift: 0.02, vol: 0.65, style: 'range' },
      { ratio: 0.11, drift: 1.35, vol: 2.15, style: 'spike' },
      { ratio: 0.13, drift: -1.55, vol: 2.25, style: 'spike' },
      { ratio: 0.14, drift: 0.18, vol: 1.15, style: 'exhaustion' },
      { ratio: 0.16, drift: 0.95, vol: 1.40, style: 'spike' },
      { ratio: 0.30, drift: 0.62, vol: 1.05, style: 'channel' },
    ],
  },
  {
    id: 'power_hour_breakout',
    label: '尾市 Power Hour 突破（14:30–15:30 ET）',
    category: 'archetype',
    shortDesc: '中段窄幅收斂壓縮波動率，尾盤放量突破單邊加速',
    startHourET: 14,
    startMinuteET: 30,
    revealTitle: '收斂壓縮 → 尾盤單邊爆發（Volatility Squeeze Breakout）',
    revealLesson:
      '波動率極度壓縮（Inside Bars + 低 ATR）往往預示大行情。切忌在壓縮區間頻繁磨損手續費，等待放量突破趨勢 K 線後順勢跟隨。',
    phases: [
      { ratio: 0.34, drift: 0.03, vol: 0.56, style: 'range' },
      { ratio: 0.10, drift: -0.46, vol: 0.92, style: 'pullback' },
      { ratio: 0.24, drift: 1.08, vol: 1.50, style: 'spike' },
      { ratio: 0.10, drift: -0.22, vol: 0.80, style: 'pullback' },
      { ratio: 0.22, drift: 0.72, vol: 1.12, style: 'channel' },
    ],
  },
  {
    id: 'failed_bo_squeeze',
    label: '區間假破位逼空（Failed Breakout Squeeze）',
    category: 'archetype',
    shortDesc: '跌破前低誘空後迅速收回區間，空頭回補引發暴力逼空',
    startHourET: 10,
    startMinuteET: 15,
    revealTitle: '假跌破逼空行情（Failed Breakdown → Short Squeeze）',
    revealLesson:
      '區間下緣跌破缺乏延續（Follow-through），反被大陽線吞沒收回時，追空盤集體止損成為最猛烈的買盤燃料。',
    phases: [
      { ratio: 0.24, drift: -0.10, vol: 0.85, style: 'range' },
      { ratio: 0.14, drift: -0.84, vol: 1.28, style: 'exhaustion' },
      { ratio: 0.20, drift: 1.12, vol: 1.52, style: 'spike' },
      { ratio: 0.12, drift: -0.18, vol: 0.78, style: 'pullback' },
      { ratio: 0.30, drift: 0.76, vol: 1.08, style: 'channel' },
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

// Heavy-tailed Student-t-like shock for realistic fat-tail wicks & spikes
function fatTailRandom() {
  const g = gaussianRandom();
  return Math.random() < 0.09 ? g * (1.45 + Math.random() * 0.75) : g;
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
  if (h >= 10 && h < 11) return { label: 'NY 10–11 黃金窗口', color: '#F59E0B', hot: true };
  if (h >= 8.5 && h < 10) return { label: 'NY AM 開盤窗口', color: '#10B981', hot: true };
  if (h >= 11 && h < 12) return { label: '倫敦收盤窗口', color: '#3B82F6', hot: false };
  if (h >= 14 && h < 15.5) return { label: '美盤尾市 Power Hour', color: '#F59E0B', hot: true };
  if (h >= 2 && h < 5) return { label: '倫敦時段', color: '#3B82F6', hot: true };
  return { label: '常規盤中時段', color: '#64748B', hot: false };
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
  const sessionBarCount = Math.max(14, Math.round((durationMinutes * 60) / effectiveBarSeconds));
  // Ensure enough warmup bars to form solid 5m HTF context (at least 60 bars for 1m)
  const warmupBars = effectiveBarSeconds <= 60 ? 60 : 40;

  const tick = instrument.tickSize;
  const baseVol = instrument.volScale * Math.sqrt(effectiveBarSeconds / 60);
  let price = roundToTick(instrument.basePrice * (1 + (Math.random() - 0.5) * 0.014), tick);

  const baseDayEpoch = Date.UTC(2026, 11, 22, 0, 0, 0) / 1000;
  const sessionStartMin = chosenScenario.startHourET * 60 + chosenScenario.startMinuteET;
  const bars = [];

  // GARCH-like volatility state that persists across adjacent bars
  let garchVol = 1.0;
  const preDrift = (Math.random() - 0.5) * 0.16;
  const waveFreq = 0.22 + Math.random() * 0.22;

  for (let i = 0; i < warmupBars; i++) {
    const offsetSec = (i - warmupBars) * effectiveBarSeconds;
    const nyMin = sessionStartMin + offsetSec / 60;
    const utcTime = Math.floor(baseDayEpoch + nyMin * 60);
    const wave = Math.sin(i * waveFreq) * 0.26 + preDrift;
    const { bar, nextGarch } = makeBar(
      price,
      wave,
      baseVol * 0.80 * garchVol,
      'range',
      tick,
      nyMin,
      utcTime,
      effectiveBarSeconds,
      true,
      garchVol,
      instrument.roundStep
    );
    bars.push(bar);
    price = bar.close;
    garchVol = nextGarch;
  }

  // Derive realistic Overnight High/Low & Prior Day High/Low from warmup context
  const onh = Math.max(...bars.map((b) => b.high));
  const onl = Math.min(...bars.map((b) => b.low));
  const onRange = Math.max(baseVol * 4, onh - onl);
  const pdh = roundToTick(onh + onRange * (0.35 + Math.random() * 0.45), tick);
  const pdl = roundToTick(onl - onRange * (0.35 + Math.random() * 0.45), tick);
  const midnightOpen = bars[Math.floor(warmupBars * 0.35)]?.open || bars[0].open;

  const flipDir = scenarioId === 'mixed' && Math.random() < 0.5 ? -1 : 1;

  // Optional opening gap on Gap & Go or randomly in mixed mode
  if (chosenScenario.openingGapMult) {
    price = roundToTick(price + chosenScenario.openingGapMult * baseVol * flipDir, tick);
  }
  const nyOpen = price;

  // Perturb phase ratios slightly in mixed mode so traders cannot memorize exact bar indices
  const rawPhases = chosenScenario.phases || [{ ratio: 1, drift: 0, vol: 1, style: 'range' }];
  const jittered = rawPhases.map((p) => ({
    ...p,
    ratio: p.ratio * (0.82 + Math.random() * 0.36),
    drift: p.drift * (0.82 + Math.random() * 0.36),
  }));
  const ratioSum = jittered.reduce((s, p) => s + p.ratio, 0) || 1;
  const phases = jittered.map((p) => ({ ...p, ratio: p.ratio / ratioSum }));

  let cursor = 0;
  for (let pIdx = 0; pIdx < phases.length; pIdx++) {
    const p = phases[pIdx];
    const count = pIdx === phases.length - 1
      ? sessionBarCount - cursor
      : Math.max(2, Math.round(sessionBarCount * p.ratio));
    for (let k = 0; k < count && cursor < sessionBarCount; k++) {
      const nyMin = sessionStartMin + (cursor * effectiveBarSeconds) / 60;
      const utcTime = Math.floor(baseDayEpoch + nyMin * 60);
      const { bar, nextGarch } = makeBar(
        price,
        p.drift * flipDir * (0.72 + Math.random() * 0.56),
        baseVol * p.vol * garchVol,
        p.style,
        tick,
        nyMin,
        utcTime,
        effectiveBarSeconds,
        false,
        garchVol,
        instrument.roundStep
      );
      bars.push(bar);
      price = bar.close;
      garchVol = nextGarch;
      cursor++;
    }
  }

  let revealTitle = chosenScenario.revealTitle;
  let revealLesson = chosenScenario.revealLesson;
  if (flipDir === -1) {
    revealTitle = `${revealTitle}（鏡像反轉版）`;
    revealLesson = `${revealLesson} 注：本次盲測已自動進行多空鏡像與節奏擾動，專練即時結構判讀！`;
  }

  return {
    bars,
    warmupBars,
    sessionBarCount,
    durationMinutes,
    barSeconds: effectiveBarSeconds,
    openRefPrice: nyOpen,
    keyLevels: {
      pdh,
      pdl,
      onh: roundToTick(onh, tick),
      onl: roundToTick(onl, tick),
      nyOpen: roundToTick(nyOpen, tick),
      midnightOpen: roundToTick(midnightOpen, tick),
    },
    scenario: {
      ...chosenScenario,
      revealTitle,
      revealLesson,
      flipped: flipDir === -1,
    },
    isCSV: false,
  };
}

function makeBar(prevClose, driftFactor, vol, style, tick, nyMin, utcTime, barSeconds, isWarmup, garchVol, roundStep = 25) {
  const open = roundToTick(prevClose + (Math.random() - 0.5) * vol * 0.06, tick);

  // Mild magnetic pull near institutional quarter/round numbers (e.g., 6050.00 / 6025.00)
  const nearestRound = Math.round(open / roundStep) * roundStep;
  const distToRound = nearestRound - open;
  const roundPull = Math.abs(distToRound) < vol * 1.4 && Math.abs(distToRound) > tick * 2
    ? Math.sign(distToRound) * vol * 0.09
    : 0;

  const shock = fatTailRandom();
  let body = (driftFactor * 0.42 + shock * 0.48) * vol + roundPull;
  if (style === 'spike') body = (driftFactor * 0.74 + shock * 0.36) * vol;
  else if (style === 'exhaustion') body = (driftFactor * 0.24 + shock * 0.36) * vol;
  else if (style === 'pullback') body = (driftFactor * 0.44 + shock * 0.32) * vol;

  const close = roundToTick(open + body, tick);
  const bodyHigh = Math.max(open, close);
  const bodyLow = Math.min(open, close);

  let upWickMult = style === 'exhaustion' ? 0.98 : style === 'spike' ? 0.24 : 0.48;
  let dnWickMult = style === 'exhaustion' ? 0.98 : style === 'spike' ? 0.24 : 0.48;
  if (style === 'spike' && driftFactor > 0) upWickMult = 0.15;
  if (style === 'spike' && driftFactor < 0) dnWickMult = 0.15;

  const high = roundToTick(bodyHigh + Math.abs(fatTailRandom()) * vol * upWickMult, tick);
  const low = roundToTick(bodyLow - Math.abs(fatTailRandom()) * vol * dnWickMult, tick);

  const range = Math.max(tick, high - low);
  const relShock = Math.min(2.2, range / Math.max(tick, vol));
  // Volatility clustering update (mean-reverting GARCH(1,1)-style)
  const nextGarch = Math.max(0.68, Math.min(1.65, 0.72 * garchVol + 0.18 + 0.14 * relShock));

  const volume = Math.max(
    180,
    Math.round((950 + relShock * 1350 + Math.random() * 680) * (barSeconds / 60))
  );

  return {
    bar: {
      time: utcTime,
      timeLabel: formatNYTime(nyMin),
      nyMinutes: nyMin,
      open,
      high: Math.max(high, bodyHigh),
      low: Math.min(low, bodyLow),
      close,
      volume,
      isWarmup,
    },
    nextGarch,
  };
}

/**
 * Zero-lookahead Multi-Timeframe aggregation (e.g., builds live 5m bars from visible 1m / 30s bars).
 */
export function aggregateBars(bars, targetSeconds = 300) {
  if (!bars || bars.length === 0) return [];
  const buckets = [];
  let curBucketKey = null;
  let cur = null;

  for (const b of bars) {
    const key = Math.floor(b.time / targetSeconds) * targetSeconds;
    if (key !== curBucketKey) {
      if (cur) buckets.push(cur);
      curBucketKey = key;
      cur = {
        time: key,
        timeLabel: b.timeLabel,
        nyMinutes: b.nyMinutes,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume,
        isWarmup: b.isWarmup,
      };
    } else {
      cur.high = Math.max(cur.high, b.high);
      cur.low = Math.min(cur.low, b.low);
      cur.close = b.close;
      cur.volume += b.volume;
    }
  }
  if (cur) buckets.push(cur);
  return buckets;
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

  const parsedRows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/"/g, ''));
    const o = parseFloat(cols[iOpen]);
    const h = parseFloat(cols[iHigh]);
    const l = parseFloat(cols[iLow]);
    const c = parseFloat(cols[iClose]);
    if (!Number.isFinite(o) || !Number.isFinite(h) || !Number.isFinite(l) || !Number.isFinite(c)) continue;
    const rawTime = iTime >= 0 ? cols[iTime] : '';
    let parsedEpoch = null;
    if (rawTime) {
      if (/^\d{9,13}$/.test(rawTime)) {
        const n = Number(rawTime);
        parsedEpoch = n > 1e12 ? Math.floor(n / 1000) : n;
      } else {
        const d = Date.parse(rawTime);
        if (Number.isFinite(d)) parsedEpoch = Math.floor(d / 1000);
      }
    }
    const v = iVol >= 0 ? Math.max(100, parseFloat(cols[iVol]) || 1000) : 1000;
    parsedRows.push({ rawTime, parsedEpoch, o, h, l, c, v });
  }

  if (parsedRows.length < 30) throw new Error('有效 K 線不足 30 筆');

  // Auto-detect bar interval in seconds from median timestamp delta
  let detectedBarSec = 60;
  const deltas = [];
  for (let i = 1; i < Math.min(parsedRows.length, 40); i++) {
    const prev = parsedRows[i - 1].parsedEpoch;
    const cur = parsedRows[i].parsedEpoch;
    if (prev && cur && cur > prev && cur - prev <= 86400) deltas.push(cur - prev);
  }
  if (deltas.length >= 3) {
    deltas.sort((a, b) => a - b);
    detectedBarSec = deltas[Math.floor(deltas.length / 2)] || 60;
  }

  const baseDayEpoch = Date.UTC(2026, 11, 22, 9, 30, 0) / 1000;
  const allBars = parsedRows.map((r, idx) => {
    let timeLabel = formatNYTime(570 + Math.round((idx * detectedBarSec) / 60));
    let nyMin = 570 + Math.round((idx * detectedBarSec) / 60);
    if (r.rawTime.includes(':')) {
      const m = r.rawTime.match(/(\d{1,2}):(\d{2})/);
      if (m) {
        timeLabel = `${m[1].padStart(2, '0')}:${m[2]}`;
        nyMin = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      }
    }
    return {
      time: r.parsedEpoch || baseDayEpoch + idx * detectedBarSec,
      timeLabel,
      nyMinutes: nyMin,
      open: r.o,
      high: Math.max(r.o, r.h, r.l, r.c),
      low: Math.min(r.o, r.h, r.l, r.c),
      close: r.c,
      volume: r.v,
      isWarmup: false,
    };
  });

  // Allow up to 260 bars for rich historical context
  const maxTotal = 260;
  let slice = allBars;
  if (allBars.length > maxTotal) {
    const start = Math.floor(Math.random() * (allBars.length - maxTotal));
    slice = allBars.slice(start, start + maxTotal);
  }
  const warmupBars = Math.min(60, Math.floor(slice.length * 0.32));
  slice.forEach((b, idx) => { b.isWarmup = idx < warmupBars; });

  const warmSlice = slice.slice(0, warmupBars);
  const onh = Math.max(...warmSlice.map((b) => b.high));
  const onl = Math.min(...warmSlice.map((b) => b.low));
  const tick = instrument.tickSize;

  return {
    bars: slice,
    warmupBars,
    sessionBarCount: slice.length - warmupBars,
    durationMinutes: Math.max(5, Math.round(((slice.length - warmupBars) * detectedBarSec) / 60)),
    barSeconds: detectedBarSec,
    openRefPrice: slice[warmupBars]?.open || slice[warmupBars - 1]?.close || slice[0].open,
    keyLevels: {
      pdh: roundToTick(onh + (onh - onl) * 0.35, tick),
      pdl: roundToTick(onl - (onh - onl) * 0.35, tick),
      onh: roundToTick(onh, tick),
      onl: roundToTick(onl, tick),
      nyOpen: slice[warmupBars]?.open || slice[0].open,
      midnightOpen: slice[0].open,
    },
    scenario: {
      id: 'csv_custom',
      label: `真實歷史 CSV (${instrument.symbol} · ${detectedBarSec >= 60 ? `${Math.round(detectedBarSec / 60)}m` : `${detectedBarSec}s`})`,
      category: 'csv',
      revealTitle: `自訂真實歷史數據回放（自動辨識週期：${detectedBarSec}s）`,
      revealLesson: '這是你匯入的真實歷史 CSV 區段。建議完成進出理由標籤復盤，累積滿 20 筆以上樣本檢驗真實期望值。',
    },
    isCSV: true,
  };
}

/**
 * Simulated 5-level depth & tape (explicitly flagged as simulated educational UI, NOT real CME MBO).
 * Bid1 = bar.close, Ask1 = bar.close + 1 tick (realistic spread).
 */
export function buildOrderBookAndTape(bar, instrument, seedOffset = 0) {
  if (!bar) return { asks: [], bids: [], buyRatio: 50, tape: [], bestBid: 0, bestAsk: 0, isSimulated: true };
  const tick = instrument.tickSize;
  const bestBid = roundToTick(bar.close, tick);
  const bestAsk = roundToTick(bar.close + tick, tick);

  let s = Math.abs(Math.floor(bar.time * 13 + bar.volume * 7 + seedOffset * 31)) || 12345;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };

  const asks = [];
  const bids = [];
  let totalAsk = 0;
  let totalBid = 0;

  // Neutral realistic liquidity distribution (no misleading directional bias that teaches false DOM myths)
  for (let lvl = 1; lvl <= 5; lvl++) {
    const askP = roundToTick(bestAsk + (lvl - 1) * tick, tick);
    const bidP = roundToTick(bestBid - (lvl - 1) * tick, tick);
    const baseSize = instrument.type === 'futures' ? 32 : 420;
    const askVol = Math.max(4, Math.round(baseSize * (0.5 + rand() * 1.35) + lvl * 9));
    const bidVol = Math.max(4, Math.round(baseSize * (0.5 + rand() * 1.35) + lvl * 9));
    totalAsk += askVol;
    totalBid += bidVol;
    asks.push({ level: lvl, label: `賣${lvl}`, price: askP, size: askVol });
    bids.push({ level: lvl, label: `買${lvl}`, price: bidP, size: bidVol });
  }

  const maxLvlSize = Math.max(1, ...asks.map((a) => a.size), ...bids.map((b) => b.size));
  asks.reverse();
  asks.forEach((a) => { a.pct = Math.round((a.size / maxLvlSize) * 100); });
  bids.forEach((b) => { b.pct = Math.round((b.size / maxLvlSize) * 100); });

  const buyRatio = Math.round((totalBid / Math.max(1, totalBid + totalAsk)) * 100);
  const isBull = bar.close >= bar.open;
  const tape = [];
  for (let i = 0; i < 10; i++) {
    const r = rand();
    const side = r < (isBull ? 0.56 : 0.44) ? 'buy' : 'sell';
    const pOffset = (rand() - 0.5) * Math.min(bar.high - bar.low, tick * 4);
    const printPrice = roundToTick(Math.max(bar.low, Math.min(bar.high, bar.close + pOffset)), tick);
    const size = instrument.type === 'futures'
      ? Math.max(1, Math.round(1 + rand() * 20))
      : Math.max(10, Math.round((1 + rand() * 16) * 10));
    const sec = String(Math.max(0, 58 - i * 5)).padStart(2, '0');
    tape.push({
      id: `${bar.time}-${i}`,
      time: `${bar.timeLabel}:${sec}`,
      price: printPrice,
      size,
      side,
    });
  }

  return { asks, bids, buyRatio, totalBid, totalAsk, tape, bestBid, bestAsk, isSimulated: true };
}

/**
 * Technical analysis over visible bars:
 * - 20 EMA
 * - RTH-Anchored VWAP (resets at session open index `anchorIdx`)
 * - ATR(14)
 * - Multi-FVG (with 50% CE midpoint & Inversion detection)
 * - Swing BSL/SSL Liquidity & Sweeps
 * - MSS (Market Structure Shift with displacement)
 * - Refined H1/H2/L1/L2 bar counting (resets on new swing extreme)
 */
export function analyzeVisibleBars(bars, anchorIdx = 0) {
  const n = bars.length;
  const ema9 = new Array(n).fill(null);
  const ema20 = new Array(n).fill(null);
  const ema21 = new Array(n).fill(null);
  const vwap = new Array(n).fill(null);
  const atr14 = new Array(n).fill(null);
  const k9 = 2 / (9 + 1);
  const k20 = 2 / (20 + 1);
  const k21 = 2 / (21 + 1);

  let cumPV = 0;
  let cumV = 0;
  let trSum = 0;

  for (let i = 0; i < n; i++) {
    const b = bars[i];
    ema9[i] = i === 0 ? b.close : b.close * k9 + ema9[i - 1] * (1 - k9);
    ema20[i] = i === 0 ? b.close : b.close * k20 + ema20[i - 1] * (1 - k20);
    ema21[i] = i === 0 ? b.close : b.close * k21 + ema21[i - 1] * (1 - k21);

    // Reset VWAP cleanly at RTH session open anchorIdx
    if (i === anchorIdx) {
      cumPV = 0;
      cumV = 0;
    }
    const typical = (b.high + b.low + b.close) / 3;
    cumPV += typical * b.volume;
    cumV += b.volume;
    vwap[i] = cumV > 0 ? cumPV / cumV : b.close;

    // Wilder-like ATR(14)
    const prevClose = i > 0 ? bars[i - 1].close : b.open;
    const tr = Math.max(b.high - b.low, Math.abs(b.high - prevClose), Math.abs(b.low - prevClose));
    if (i < 14) {
      trSum += tr;
      atr14[i] = trSum / (i + 1);
    } else {
      atr14[i] = (atr14[i - 1] * 13 + tr) / 14;
    }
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
    else if (bodyRatio > 0.65) label = isBull ? '強勢陽線 Trend' : '強勢陰線 Trend';
    return { bodyRatio, isBull, label };
  });

  // Multi-FVG with 50% CE and Inversion FVG tracking
  const fvgs = [];
  for (let i = 2; i < n; i++) {
    const b1 = bars[i - 2];
    const b2 = bars[i - 1];
    const b3 = bars[i];
    const midRange = b2.high - b2.low;
    if (midRange <= 0) continue;

    if (b3.low > b1.high && b3.low - b1.high >= midRange * 0.08) {
      const top = b3.low;
      const bottom = b1.high;
      const ce = (top + bottom) / 2;
      let mitigated = false;
      let ceTouched = false;
      let inversed = false;
      for (let j = i + 1; j < n; j++) {
        if (bars[j].low <= ce) ceTouched = true;
        if (bars[j].close < bottom) { inversed = true; mitigated = true; break; }
      }
      fvgs.push({ type: 'bull', startIdx: i - 1, startTime: b2.time, top, bottom, ce, ceTouched, mitigated, inversed });
    }
    if (b1.low > b3.high && b1.low - b3.high >= midRange * 0.08) {
      const top = b1.low;
      const bottom = b3.high;
      const ce = (top + bottom) / 2;
      let mitigated = false;
      let ceTouched = false;
      let inversed = false;
      for (let j = i + 1; j < n; j++) {
        if (bars[j].high >= ce) ceTouched = true;
        if (bars[j].close > top) { inversed = true; mitigated = true; break; }
      }
      fvgs.push({ type: 'bear', startIdx: i - 1, startTime: b2.time, top, bottom, ce, ceTouched, mitigated, inversed });
    }
  }

  // Swings (BSL/SSL) & Sweeps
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

  // Market Structure Shift (MSS) detection: displacement candle body closing beyond opposing swing
  const mssEvents = [];
  for (let i = 4; i < n; i++) {
    const b = bars[i];
    const bt = barTypes[i];
    if (bt.bodyRatio < 0.55) continue;
    if (bt.isBull) {
      const prevHigh = [...swings].reverse().find((s) => s.type === 'BSL' && s.idx < i - 1 && s.idx >= i - 16);
      if (prevHigh && b.close > prevHigh.price && bars[i - 1].close <= prevHigh.price) {
        mssEvents.push({ type: 'bull_mss', idx: i, time: b.time, price: prevHigh.price });
      }
    } else {
      const prevLow = [...swings].reverse().find((s) => s.type === 'SSL' && s.idx < i - 1 && s.idx >= i - 16);
      if (prevLow && b.close < prevLow.price && bars[i - 1].close >= prevLow.price) {
        mssEvents.push({ type: 'bear_mss', idx: i, time: b.time, price: prevLow.price });
      }
    }
  }

  // Refined H1/H2/L1/L2 bar counting: resets properly on new swing extreme
  const counts = [];
  let bullPB = 0, bearPB = 0, inBullPB = false, inBearPB = false;
  let bullSwingHigh = -Infinity, bearSwingLow = Infinity;

  for (let i = 5; i < n; i++) {
    const b = bars[i];
    const p = bars[i - 1];
    const e = ema20[i];
    const ePrev = ema20[i - 4];
    const atr = atr14[i] || 1;
    const slope = e - ePrev;
    const trendUp = slope > atr * 0.12 && b.close >= e - atr * 0.55;
    const trendDn = slope < -atr * 0.12 && b.close <= e + atr * 0.55;

    if (trendUp) {
      bearPB = 0; inBearPB = false; bearSwingLow = Infinity;
      if (b.high > bullSwingHigh) {
        bullSwingHigh = b.high;
        bullPB = 0;
        inBullPB = false;
      } else if (b.high < p.high) {
        inBullPB = true;
      } else if (inBullPB && b.high > p.high) {
        bullPB++;
        inBullPB = false;
        if (bullPB <= 3) counts.push({ idx: i, time: b.time, label: `H${bullPB}`, dir: 'long', price: b.low });
      }
    } else if (trendDn) {
      bullPB = 0; inBullPB = false; bullSwingHigh = -Infinity;
      if (b.low < bearSwingLow) {
        bearSwingLow = b.low;
        bearPB = 0;
        inBearPB = false;
      } else if (b.low > p.low) {
        inBearPB = true;
      } else if (inBearPB && b.low < p.low) {
        bearPB++;
        inBearPB = false;
        if (bearPB <= 3) counts.push({ idx: i, time: b.time, label: `L${bearPB}`, dir: 'short', price: b.high });
      }
    } else {
      bullPB = 0; bearPB = 0; inBullPB = false; inBearPB = false;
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

  // Price Action Signal Bars (Pin Bar, Engulfing, Breakout Inside Bar)
  const paSignals = [];
  for (let i = 2; i < n; i++) {
    const b = bars[i];
    const p = bars[i - 1];
    const atr = atr14[i] || 1;
    const range = Math.max(0.0001, b.high - b.low);
    const body = Math.abs(b.close - b.open);
    const bodyRatio = body / range;
    const upWick = b.high - Math.max(b.open, b.close);
    const dnWick = Math.min(b.open, b.close) - b.low;
    const isBull = b.close > b.open;
    const prevBull = p.close > p.open;
    const prevRange = Math.max(0.0001, p.high - p.low);

    if (range >= atr * 0.55 && dnWick / range >= 0.55 && bodyRatio <= 0.36 && (b.close - b.low) / range >= 0.55) {
      paSignals.push({ idx: i, time: b.time, kind: 'pin_bull', label: 'Pin↑', dir: 'long' });
    } else if (range >= atr * 0.55 && upWick / range >= 0.55 && bodyRatio <= 0.36 && (b.high - b.close) / range >= 0.55) {
      paSignals.push({ idx: i, time: b.time, kind: 'pin_bear', label: 'Pin↓', dir: 'short' });
    } else if (
      isBull && !prevBull && bodyRatio >= 0.56 && range >= atr * 0.72 &&
      b.close > p.open && b.open <= p.close + atr * 0.15
    ) {
      paSignals.push({ idx: i, time: b.time, kind: 'engulf_bull', label: '吞沒↑', dir: 'long' });
    } else if (
      !isBull && prevBull && bodyRatio >= 0.56 && range >= atr * 0.72 &&
      b.close < p.open && b.open >= p.close - atr * 0.15
    ) {
      paSignals.push({ idx: i, time: b.time, kind: 'engulf_bear', label: '吞沒↓', dir: 'short' });
    } else if (b.high <= p.high && b.low >= p.low && prevRange >= atr * 1.05) {
      paSignals.push({ idx: i, time: b.time, kind: 'ib', label: 'IB', dir: 'neutral' });
    }
  }

  // Price Action Swing Structure (HH / LH / HL / LL) & Auto Trendlines
  const highSwings = swings.filter((s) => s.type === 'BSL');
  const lowSwings = swings.filter((s) => s.type === 'SSL');
  const structurePoints = [];
  for (let i = 1; i < highSwings.length; i++) {
    const cur = highSwings[i];
    const prev = highSwings[i - 1];
    structurePoints.push({
      idx: cur.idx,
      time: cur.time,
      price: cur.price,
      pos: 'high',
      label: cur.price >= prev.price ? 'HH' : 'LH',
    });
  }
  for (let i = 1; i < lowSwings.length; i++) {
    const cur = lowSwings[i];
    const prev = lowSwings[i - 1];
    structurePoints.push({
      idx: cur.idx,
      time: cur.time,
      price: cur.price,
      pos: 'low',
      label: cur.price >= prev.price ? 'HL' : 'LL',
    });
  }
  structurePoints.sort((a, b) => a.idx - b.idx);

  const highLine = highSwings.length >= 2 ? [highSwings[highSwings.length - 2], highSwings[highSwings.length - 1]] : null;
  const lowLine = lowSwings.length >= 2 ? [lowSwings[lowSwings.length - 2], lowSwings[lowSwings.length - 1]] : null;

  return {
    ema9,
    ema20,
    ema21,
    vwap,
    atr14,
    latestAtr: atr14[n - 1] || 0,
    barTypes,
    fvgs,
    activeFVGs: fvgs.filter((f) => !f.mitigated).slice(-4),
    swings,
    activeSwings: swings.filter((s) => s.sweptAt === -1).slice(-4),
    recentSweeps: swings.filter((s) => s.sweptAt >= n - 6),
    mssEvents,
    recentMSS: mssEvents.filter((m) => m.idx >= n - 8),
    counts,
    paSignals: paSignals.slice(-14),
    paStructure: {
      points: structurePoints.slice(-10),
      highLine,
      lowLine,
    },
    alwaysIn,
    alwaysInText,
  };
}
