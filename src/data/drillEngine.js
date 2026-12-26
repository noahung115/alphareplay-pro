// AI Pattern Flash Drill Generator & Prop Firm Rule Presets
// Generates clean, recognizable Price Action & Institutional Liquidity setups bar-by-bar.
// When the user's entry direction & zone align with the optimal answer zone, the continuation
// follows a realistic high-probability institutional resolution (~80% follow-through to 2R).

import { roundToTick, formatNYTime } from './marketEngine';

export const PROP_FIRM_PRESETS = [
  {
    id: 'topstep_50k',
    name: 'Topstep 50K Combine',
    badge: 'Topstep 50K',
    accountSize: 50000,
    profitTarget: 3000,
    dailyLossLimit: 1000,
    trailingMaxDD: 2000,
    consistencyMaxPct: 50,
    maxContracts: 5,
    note: 'EOD 追蹤回撤 -$2,000 · 單日虧損上限 -$1,000 · 一致性 ≤50%',
  },
  {
    id: 'apex_50k',
    name: 'Apex 50K 盤中追蹤',
    badge: 'Apex 50K',
    accountSize: 50000,
    profitTarget: 3000,
    dailyLossLimit: 1500,
    trailingMaxDD: 2500,
    consistencyMaxPct: 30,
    maxContracts: 10,
    note: '盤中即時追蹤回撤 -$2,500 · 目標 +$3,000 · 一致性 ≤30%',
  },
  {
    id: 'ftmo_100k',
    name: 'FTMO 100K 兩階段',
    badge: 'FTMO 100K',
    accountSize: 100000,
    profitTarget: 10000,
    dailyLossLimit: 5000,
    trailingMaxDD: 10000,
    consistencyMaxPct: 40,
    maxContracts: 10,
    note: '每日最大虧損 -5% (-$5,000) · 總最大虧損 -10% (-$10,000)',
  },
];

function gaussian() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

const DRILL_PATTERNS = [
  {
    id: 'drill_h2_bull',
    name: '20 EMA 多頭二次回調 (H2 Bull Flag)',
    school: '價格行為學',
    difficulty: '新手必考',
    expectedAction: 'long',
    startMin: 580,
    setupPhases: [
      { bars: 7, drift: 0.08, vol: 0.7 },
      { bars: 8, drift: 0.95, vol: 1.15 }, // Strong breakout up
      { bars: 4, drift: -0.42, vol: 0.72 }, // Pullback 1
      { bars: 3, drift: 0.28, vol: 0.65 },  // H1 bounce
      { bars: 4, drift: -0.38, vol: 0.68 }, // Pullback 2 near 20 EMA
      { bars: 2, drift: 0.85, vol: 0.95 },  // H2 Signal bar!
    ],
    subtleHint: '留意均線（9/21 EMA）斜率方向，數下價格回踩均線係第幾次測試？',
    answerHint: '順勢回調 20 EMA 完成雙底牛旗（H2）並收出強陽線，高勝率順勢做多點！',
    wrongHint: '這波屬於明確多頭趨勢（Always-In Long），逆勢摸頂或錯過 20 EMA 二次回調都會大幅降低期望值。',
    waitHint: '大方向已明確轉多且完成標準兩段回調至 20 EMA，過度猶豫會錯過最佳 1:2R 順勢上車位。',
  },
  {
    id: 'drill_ict_ssl_fvg',
    name: '掃低流動性 + 位移 FVG 回踩 (SSL Sweep)',
    school: '機構流動性',
    difficulty: '核心實戰',
    expectedAction: 'long',
    startMin: 605,
    setupPhases: [
      { bars: 9, drift: -0.04, vol: 0.72 }, // Build equal lows (SSL)
      { bars: 4, drift: -1.25, vol: 1.45 }, // Sweep SSL hard
      { bars: 6, drift: 1.32, vol: 1.35 },  // Strong displacement + MSS + Bullish FVG
      { bars: 5, drift: -0.45, vol: 0.72 }, // Retrace right into FVG / Discount
      { bars: 2, drift: 0.62, vol: 0.85 },  // Rejection out of FVG!
    ],
    subtleHint: '睇下剛才係咪有插針掃穿前低（SSL）？之後實體動能有冇留低半透明 FVG 缺口？',
    answerHint: '先掃前低止損（SSL）再爆出大陽線位移（MSS），價格回踩 FVG 折價區止跌，正是機構標準做多訊號！',
    wrongHint: '下方流動性已經掃完並出現強勢結構反轉（MSS），此時順著舊跌勢追空等於幫機構接盤。',
    waitHint: '掃低 → 位移 → 回踩 FVG 三重共振已齊備，這正是黃金窗口最值得出手的 A+ 機會。',
  },
  {
    id: 'drill_silver_bullet_short',
    name: '10:00 黃金窗口掃高反殺 (BSL Sweep Short)',
    school: '機構流動性',
    difficulty: '核心實戰',
    expectedAction: 'short',
    startMin: 600,
    setupPhases: [
      { bars: 8, drift: 0.16, vol: 0.78 },
      { bars: 4, drift: 1.15, vol: 1.35 },  // Sweep BSL high
      { bars: 6, drift: -1.30, vol: 1.38 }, // Displacement down + MSS + Bearish FVG
      { bars: 5, drift: 0.44, vol: 0.72 },  // Retrace into Bearish FVG
      { bars: 2, drift: -0.68, vol: 0.88 }, // Rejection down!
    ],
    subtleHint: '留意前高（BSL）上方有冇出現假突破回收？觀察價格對新 FVG 同 VWAP 嘅反應。',
    answerHint: '紐約 10:00 窗口先上掃早盤高點（BSL），隨即強陰線跌破結構（MSS）並回測看空 FVG，極佳順勢做空位！',
    wrongHint: '早盤高點已被假突破掃完並出現強烈賣壓位移，此時硬做多會直接撞上機構派發區。',
    waitHint: '標準黃金窗口 BSL Sweep + FVG 回踩結構已成型，錯過會可惜這段高盈虧比空單。',
  },
  {
    id: 'drill_l2_bear',
    name: '空頭趨勢 20 EMA 熊旗反彈 (L2 Bear Flag)',
    school: '價格行為學',
    difficulty: '新手必考',
    expectedAction: 'short',
    startMin: 585,
    setupPhases: [
      { bars: 6, drift: -0.05, vol: 0.72 },
      { bars: 8, drift: -0.96, vol: 1.18 }, // Strong bear leg
      { bars: 4, drift: 0.40, vol: 0.72 },  // Bounce 1
      { bars: 3, drift: -0.25, vol: 0.65 },
      { bars: 4, drift: 0.36, vol: 0.68 },  // Bounce 2 to 20 EMA
      { bars: 2, drift: -0.82, vol: 0.92 }, // L2 Bear signal bar!
    ],
    subtleHint: '先睇 9/21 EMA 排列同 VWAP 位置——今次反彈靠近均線時，買盤實體係強定弱？',
    answerHint: '空頭主導下跌後兩段式反彈受阻 20 EMA（L2 熊旗），收出強陰線訊號 K 線，標準順勢做空！',
    wrongHint: '全場處於 Always-In Short 空頭趨勢，逆勢抄底接飛刀是新手爆倉第一名。',
    waitHint: '已經在 20 EMA 出現清晰的二次反彈受阻陰線，這就是高確定性的順勢空點。',
  },
  {
    id: 'drill_barbwire_wait',
    name: '鐵絲網窄幅震盪陷阱 (Barbwire Chop — 考紀律！)',
    school: '紀律風控',
    difficulty: '防虧錢必考',
    expectedAction: 'wait',
    startMin: 645,
    setupPhases: [
      { bars: 6, drift: 0.25, vol: 0.82 },
      { bars: 5, drift: -0.26, vol: 0.82 },
      { bars: 5, drift: 0.22, vol: 0.78 },
      { bars: 5, drift: -0.22, vol: 0.78 },
      { bars: 5, drift: 0.12, vol: 0.72 },
    ],
    subtleHint: '觀察最近 10 根 K 線嘅影線重疊程度同均線斜率——而家有冇清晰嘅單邊優勢？',
    answerHint: '滿分紀律！這種上下影線交錯、圍繞 20 EMA 來回拉鋸的「鐵絲網震盪」80% 突破都會失敗，空倉觀望就是最賺錢的操作！',
    wrongHint: '中伏了！這是典型的窄幅震盪（Barbwire），沒有明確方向與位移，無論做多還是做空都會被雙向掃止損＋磨損手續費。',
    waitHint: '滿分！在無優勢的震盪盤管住雙手，正是職業交易員與散戶的最大分水嶺。',
  },
  {
    id: 'drill_wedge_top_short',
    name: '楔形三推頂竭盡反轉 (Wedge Top MTR)',
    school: '價格行為學',
    difficulty: '進階波段',
    expectedAction: 'short',
    startMin: 615,
    setupPhases: [
      { bars: 5, drift: 0.72, vol: 0.95 },  // Push 1
      { bars: 3, drift: -0.35, vol: 0.70 },
      { bars: 5, drift: 0.50, vol: 0.85 },  // Push 2
      { bars: 3, drift: -0.28, vol: 0.70 },
      { bars: 4, drift: 0.24, vol: 0.80 },  // Push 3 exhaustion
      { bars: 4, drift: -0.82, vol: 1.10 }, // Trendline break + reversal
      { bars: 3, drift: 0.28, vol: 0.68 },  // Lower High test
      { bars: 2, drift: -0.78, vol: 0.92 }, // LH MTR trigger!
    ],
    subtleHint: '數一數剛才總共推高咗幾次？最新一次回測高點時，動能係增強定明顯收窄？',
    answerHint: '三推楔形動能遞減並跌破趨勢線後，回測形成 Lower High MTR 強陰線，以小止損博取 2.5R 波段反轉！',
    wrongHint: '上漲動能經歷三推竭盡並已跌破趨勢線，在 Lower High 位置繼續追多勝率極低。',
    waitHint: '三推竭盡＋破線＋二次回測失敗（MTR）已經完整確認，這是高盈虧比的反轉時機。',
  },
];

/**
 * Generates a complete Flash Drill round:
 * - Setup bars (bar-by-bar replay leads up to the decision point)
 * - Answer Zone (optimal price band + ideal direction)
 * - Helper `generateOutcomeBars` that builds continuation bars where aligned entries
 *   achieve realistically higher win rate (~80% vs ~25% for wrong/chased entries).
 */
export function generateFlashDrill(preferredId = null) {
  const pool = DRILL_PATTERNS;
  const pattern = preferredId
    ? pool.find((p) => p.id === preferredId) || pool[0]
    : pool[Math.floor(Math.random() * pool.length)];

  const tick = 0.25;
  const volScale = 1.75;
  let price = roundToTick(6030 + (Math.random() - 0.5) * 80, tick);
  const baseDayEpoch = Date.UTC(2026, 11, 22, 0, 0, 0) / 1000;

  const setupBars = [];
  let cursor = 0;

  for (const ph of pattern.setupPhases) {
    for (let k = 0; k < ph.bars; k++) {
      const nyMin = pattern.startMin + cursor;
      const utcTime = Math.floor(baseDayEpoch + nyMin * 60);
      const open = roundToTick(price + (Math.random() - 0.5) * 0.25, tick);
      const body = (ph.drift * 0.60 + gaussian() * 0.30) * volScale * ph.vol;
      const close = roundToTick(open + body, tick);
      const bodyHi = Math.max(open, close);
      const bodyLo = Math.min(open, close);
      const isDisplacement = Math.abs(ph.drift) >= 0.85;
      const wickMult = pattern.expectedAction === 'wait' ? 0.95 : isDisplacement ? 0.16 : 0.36;
      const high = roundToTick(bodyHi + Math.abs(gaussian()) * volScale * ph.vol * wickMult, tick);
      const low = roundToTick(bodyLo - Math.abs(gaussian()) * volScale * ph.vol * wickMult, tick);
      const volume = Math.round(900 + Math.abs(high - low) * 520 + Math.random() * 450);

      setupBars.push({
        time: utcTime,
        timeLabel: formatNYTime(nyMin),
        nyMinutes: nyMin,
        open,
        high: Math.max(high, bodyHi),
        low: Math.min(low, bodyLo),
        close,
        volume,
      });
      price = close;
      cursor++;
    }
  }

  const decisionBar = setupBars[setupBars.length - 1];
  const recent6 = setupBars.slice(-6);
  const localLow = Math.min(...recent6.map((b) => b.low));
  const localHigh = Math.max(...recent6.map((b) => b.high));
  const slDist = roundToTick(Math.max(3.0, Math.min(6.0, (localHigh - localLow) * 0.55)), tick);
  const tpDist = roundToTick(slDist * 2.0, tick);

  // Optimal answer zone around the decision bar close
  const zoneHalf = roundToTick(slDist * 0.45, tick);
  const answerZone = {
    direction: pattern.expectedAction,
    idealEntry: decisionBar.close,
    zoneLow: roundToTick(decisionBar.close - zoneHalf, tick),
    zoneHigh: roundToTick(decisionBar.close + zoneHalf, tick),
    slDist,
    tpDist,
    idealSL:
      pattern.expectedAction === 'long'
        ? roundToTick(decisionBar.close - slDist, tick)
        : roundToTick(decisionBar.close + slDist, tick),
    idealTP:
      pattern.expectedAction === 'long'
        ? roundToTick(decisionBar.close + tpDist, tick)
        : roundToTick(decisionBar.close - tpDist, tick),
  };

  return {
    id: `drill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    pattern,
    setupBars,
    decisionIdx: setupBars.length - 1,
    answerZone,
    tick,
    pointValue: 5.0,
    feeRT: 1.24,
  };
}

/**
 * Generates the post-decision bar-by-bar continuation (14 bars) based on user's decision & entry alignment.
 * - Aligned with optimal setup direction & entry zone -> ~82% probability of clean institutional follow-through
 * - Wrong direction or trading in Barbwire chop -> ~78% probability of chop/stop-out
 * - Waiting on Barbwire chop -> choppy range that proves patience paid off!
 */
export function generateDrillResolution(drill, userAction, userEntryPrice) {
  const { pattern, setupBars, answerZone, tick } = drill;
  const lastBar = setupBars[setupBars.length - 1];
  const baseDayEpoch = Date.UTC(2026, 11, 22, 0, 0, 0) / 1000;
  const volScale = 1.8;

  const isCorrectDir = userAction === pattern.expectedAction;
  const inAnswerZone =
    userAction !== 'wait' &&
    userEntryPrice != null &&
    userEntryPrice >= answerZone.zoneLow &&
    userEntryPrice <= answerZone.zoneHigh;

  // Determine true market continuation direction with realistic probability edge
  let targetDir = 0; // +1 bull, -1 bear, 0 chop
  if (pattern.expectedAction === 'wait') {
    // Choppy whipsaw that punishes both longs and shorts
    targetDir = 0;
  } else {
    const baseEdge = isCorrectDir ? (inAnswerZone ? 0.84 : 0.72) : 0.80;
    const followsAnswer = Math.random() < baseEdge;
    const answerSign = pattern.expectedAction === 'long' ? 1 : -1;
    targetDir = followsAnswer ? answerSign : -answerSign;
  }

  const outcomeBars = [];
  let price = lastBar.close;

  for (let i = 1; i <= 14; i++) {
    const nyMin = lastBar.nyMinutes + i;
    const utcTime = Math.floor(baseDayEpoch + nyMin * 60);
    const open = roundToTick(price + (Math.random() - 0.5) * 0.25, tick);

    let drift = 0;
    if (targetDir === 0) {
      // Whipsaw chop
      drift = (i % 3 === 0 ? 0.75 : i % 3 === 1 ? -0.82 : 0.15);
    } else {
      // Slight realistic breathe on bar 1-2, then institutional expansion
      drift = i <= 2 ? targetDir * 0.25 : targetDir * 0.92;
    }

    const body = (drift * 0.62 + gaussian() * 0.36) * volScale;
    const close = roundToTick(open + body, tick);
    const bodyHi = Math.max(open, close);
    const bodyLo = Math.min(open, close);
    const high = roundToTick(bodyHi + Math.abs(gaussian()) * volScale * 0.45, tick);
    const low = roundToTick(bodyLo - Math.abs(gaussian()) * volScale * 0.45, tick);
    const volume = Math.round(1050 + Math.abs(high - low) * 580 + Math.random() * 480);

    outcomeBars.push({
      time: utcTime,
      timeLabel: formatNYTime(nyMin),
      nyMinutes: nyMin,
      open,
      high: Math.max(high, bodyHi),
      low: Math.min(low, bodyLo),
      close,
      volume,
    });
    price = close;
  }

  return {
    outcomeBars,
    isCorrectDir,
    inAnswerZone,
    marketDir: targetDir,
  };
}
