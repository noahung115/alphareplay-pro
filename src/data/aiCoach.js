// AI Coaching, Playbook attribution, strategy validation matrix, and localStorage persistence.

import { ENTRY_REASONS, EXIT_REASONS, DEFAULT_PLAYBOOKS } from './curriculum';

const KEYS = {
  trades: 'alphareplay_pro_trades_v1',
  playbooks: 'alphareplay_pro_playbooks_v1',
  videos: 'alphareplay_pro_videos_v1',
  quizzes: 'alphareplay_pro_quizzes_v1',
  settings: 'alphareplay_pro_settings_v1',
};

const safeRead = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const safeWrite = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
};

export const Storage = {
  getTrades: () => safeRead(KEYS.trades, []),
  saveTrades: (list) => safeWrite(KEYS.trades, list),
  getPlaybooks: () => safeRead(KEYS.playbooks, DEFAULT_PLAYBOOKS),
  savePlaybooks: (list) => safeWrite(KEYS.playbooks, list),
  getVideoUrls: () => safeRead(KEYS.videos, {}),
  saveVideoUrls: (map) => safeWrite(KEYS.videos, map),
  getQuizzes: () => safeRead(KEYS.quizzes, {}),
  saveQuizzes: (map) => safeWrite(KEYS.quizzes, map),
  getSettings: () =>
    safeRead(KEYS.settings, {
      startingEquity: 50000,
      riskPct: 0.5,
      autoTagOnClose: true,
      colorMode: 'us', // 'us' = green up / red down, 'hk' = red up / green down
      realisticExecution: true, // 1-tick spread + realistic stop slippage + FIFO trade-through limit
      slippageTicks: 1,
      tradeThroughLimit: true,
      dailyLossLimit: 1000,
      trailingMaxDD: 2000,
      propProfitTarget: 3000,
      apiEndpoint: '',
      apiKey: '',
    }),
  saveSettings: (s) => safeWrite(KEYS.settings, s),
};

export function suggestEntryReasons(ctx) {
  const s = new Set();
  const { side, alwaysIn, recentCount, nearEMA, inFVG, recentSweep, killZone } = ctx || {};
  if (side === 'long') {
    if (recentCount?.startsWith('H')) s.add('ab_h2');
    if (alwaysIn === 'LONG') s.add('ab_bo');
    if (nearEMA) s.add('ab_ema20');
    if (inFVG === 'bull') s.add('ict_fvg');
    if (recentSweep === 'SSL') s.add('ict_sweep');
    if (killZone?.includes('Silver Bullet')) s.add('ict_sb');
    if (alwaysIn === 'SHORT') s.add('emo_catch');
  } else {
    if (recentCount?.startsWith('L')) s.add('ab_l2');
    if (alwaysIn === 'SHORT') s.add('ab_bo');
    if (nearEMA) s.add('ab_ema20');
    if (inFVG === 'bear') s.add('ict_fvg');
    if (recentSweep === 'BSL') s.add('ict_sweep');
    if (killZone?.includes('Silver Bullet')) s.add('ict_sb');
    if (alwaysIn === 'LONG') s.add('emo_catch');
  }
  return Array.from(s);
}

export function suggestExitReason(trade) {
  if (trade.closeTrigger === 'tp') return 'ex_2r';
  if (trade.closeTrigger === 'sl') return trade.netPnl >= 0 ? 'ex_trail' : 'ex_sl';
  if (trade.closeTrigger === 'eod') return 'ex_eod';
  return trade.netPnl >= 0 ? 'ex_sig' : 'ex_fear';
}

export function computeMetrics(trades) {
  if (!trades || trades.length === 0) {
    return {
      count: 0, wins: 0, losses: 0, winRate: 0, netPnl: 0,
      grossWin: 0, grossLoss: 0, profitFactor: 0, avgR: 0,
      expectancyUsd: 0, maxDrawdown: 0, mistakeCount: 0, disciplineScore: 100,
    };
  }

  let wins = 0, losses = 0, grossWin = 0, grossLoss = 0, sumR = 0;
  let peak = 0, equity = 0, maxDrawdown = 0, mistakeCount = 0;

  const entryMistakes = new Set(ENTRY_REASONS.filter((r) => r.type === 'mistake').map((r) => r.id));
  const exitMistakes = new Set(EXIT_REASONS.filter((r) => r.type === 'mistake').map((r) => r.id));

  for (const t of trades) {
    const pnl = t.netPnl || 0;
    equity += pnl;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDrawdown) maxDrawdown = dd;
    if (pnl > 0) { wins++; grossWin += pnl; }
    else if (pnl < 0) { losses++; grossLoss += Math.abs(pnl); }
    sumR += t.rMultiple || 0;

    if ((t.entryTags || []).some((id) => entryMistakes.has(id)) || (t.exitTags || []).some((id) => exitMistakes.has(id))) {
      mistakeCount++;
    }
  }

  const count = trades.length;
  const winRate = (wins / count) * 100;
  const netPnl = grossWin - grossLoss;
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 9.99 : 0;
  const avgR = sumR / count;
  const expectancyUsd = netPnl / count;
  const disciplineScore = Math.max(20, Math.round(100 - (mistakeCount / count) * 65));

  return {
    count, wins, losses, winRate, netPnl, grossWin, grossLoss,
    profitFactor, avgR, expectancyUsd, maxDrawdown, mistakeCount, disciplineScore,
  };
}

export function buildTagValidation(trades) {
  const entryMap = new Map();
  const exitMap = new Map();
  for (const r of ENTRY_REASONS) entryMap.set(r.id, { ...r, count: 0, wins: 0, netPnl: 0, sumR: 0 });
  for (const r of EXIT_REASONS) exitMap.set(r.id, { ...r, count: 0, wins: 0, netPnl: 0, sumR: 0 });

  for (const t of trades) {
    for (const id of t.entryTags || []) {
      const row = entryMap.get(id);
      if (!row) continue;
      row.count++;
      if (t.netPnl > 0) row.wins++;
      row.netPnl += t.netPnl;
      row.sumR += t.rMultiple || 0;
    }
    for (const id of t.exitTags || []) {
      const row = exitMap.get(id);
      if (!row) continue;
      row.count++;
      if (t.netPnl > 0) row.wins++;
      row.netPnl += t.netPnl;
      row.sumR += t.rMultiple || 0;
    }
  }

  const fin = (m) =>
    Array.from(m.values())
      .filter((r) => r.count > 0)
      .map((r) => ({
        ...r,
        winRate: Number(((r.wins / r.count) * 100).toFixed(1)),
        avgR: Number((r.sumR / r.count).toFixed(2)),
        netPnl: Number(r.netPnl.toFixed(2)),
        sampleStatus: r.count >= 20 ? 'validated' : r.count >= 10 ? 'building' : 'low',
      }))
      .sort((a, b) => b.netPnl - a.netPnl);

  return { byEntry: fin(entryMap), byExit: fin(exitMap) };
}

export function computePlaybookStats(playbook, trades) {
  const matched = trades.filter(
    (t) =>
      t.playbookId === playbook.id ||
      (!t.playbookId && (playbook.matchEntryTags || []).some((tag) => (t.entryTags || []).includes(tag)))
  );
  return { trades: matched, metrics: computeMetrics(matched) };
}

export function generateSessionReview(sessionTrades, durationMinutes, scenario) {
  const m = computeMetrics(sessionTrades);
  const insights = [];
  const actions = [];

  if (m.count === 0) {
    return {
      grade: '—',
      headline: '本場未執行交易（紀律觀望）',
      summary: '沒有明確 A+ 機會時保持空倉本身就是職業交易員的核心素質。建議檢查是否有遺漏 20 EMA 回調或 FVG 機會。',
      insights: ['空倉避開了無效震盪與手續費損耗。'],
      actions: ['想累積手感可開啟「H1/H2 訊號」與「FVG 缺口」輔助，先鎖定 1 個 Playbook 專練！'],
      metrics: m,
    };
  }

  let score = 52;
  if (m.netPnl > 0) score += 20;
  if (m.avgR >= 0.4) score += 12;
  else if (m.avgR >= 0) score += 5;
  else score -= 12;
  if (m.profitFactor >= 1.8) score += 12;
  else if (m.profitFactor < 0.8) score -= 12;
  score += Math.round((m.disciplineScore - 70) * 0.35);

  const maxRec = durationMinutes <= 10 ? 3 : durationMinutes <= 30 ? 5 : 7;
  if (m.count > maxRec) {
    score -= 10;
    insights.push(`過度交易警示：${durationMinutes} 分鐘內成交 ${m.count} 筆（建議上限 ${maxRec} 筆）。`);
    actions.push('下一場設定「最多 2–3 筆」上限，只打符合 Playbook 的 A+ 單。');
  }

  let revenge = 0;
  for (let i = 1; i < sessionTrades.length; i++) {
    if (sessionTrades[i - 1].netPnl < 0 && sessionTrades[i].entryBarIdx - sessionTrades[i - 1].exitBarIdx <= 2) {
      revenge++;
    }
  }
  if (revenge > 0) {
    score -= 8 * revenge;
    insights.push(`偵測到 ${revenge} 次疑似「報復性追單」（止損後 2 根 K 線內迅速重進）。`);
    actions.push('止損後強制暫停播放並深呼吸，至少等 3 根 K 線重新判斷 Always-In。');
  }

  const counterTrend = sessionTrades.filter(
    (t) => (t.contextAlwaysIn === 'LONG' && t.side === 'short') || (t.contextAlwaysIn === 'SHORT' && t.side === 'long')
  );
  if (counterTrend.length > 0) {
    const ctPnl = counterTrend.reduce((a, b) => a + b.netPnl, 0);
    insights.push(`逆勢單統計：${counterTrend.length} 筆逆 Always-In 操作（合計 ${ctPnl >= 0 ? '+' : ''}$${ctPnl.toFixed(1)}）。`);
    if (ctPnl < 0) actions.push('在 Al Brooks 窄通道中嚴禁逆勢猜頂底，優先順勢回調。');
  }

  if (m.avgR > 0 && m.winRate < 50) {
    insights.push(`高盈虧比優勢：勝率 ${m.winRate.toFixed(0)}% 但平均期望值達 +${m.avgR.toFixed(2)}R，標準機構波段表現！`);
  } else if (m.avgR < 0 && m.winRate >= 50) {
    insights.push(`「賺小賠大」警號：勝率 ${m.winRate.toFixed(0)}% 仍虧損，主因提早平倉或扛單。`);
    actions.push('堅持 1:2R Bracket 止盈止損，止損一旦設好絕不拉寬。');
  }

  if (actions.length === 0) {
    actions.push('保持現有執行節奏，將每筆交易歸檔至「我的策略」累積滿 30 筆進行跨劇本驗證！');
  }

  const grade = score >= 88 ? 'A+' : score >= 78 ? 'A' : score >= 68 ? 'B' : score >= 55 ? 'C' : 'D';
  const headline =
    m.netPnl > 0
      ? `表現優秀！淨利 +$${m.netPnl.toFixed(1)}（平均 ${m.avgR >= 0 ? '+' : ''}${m.avgR.toFixed(2)}R）`
      : `復盤修正：淨虧 -$${Math.abs(m.netPnl).toFixed(1)}（平均 ${m.avgR.toFixed(2)}R）`;
  const summary = `本場 ${durationMinutes} 分鐘測驗共成交 ${m.count} 筆（${m.wins} 勝 ${m.losses} 負，勝率 ${m.winRate.toFixed(1)}%，PF ${m.profitFactor.toFixed(2)}）。`;

  return { grade, headline, summary, insights, actions, metrics: m };
}

export async function askExternalAICoach(prompt, settings) {
  if (!settings?.apiEndpoint || !settings?.apiKey) return null;
  const resp = await fetch(settings.apiEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
    body: JSON.stringify({
      model: settings.model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: '你是資深 MES 期貨日內交易教練，精通 Al Brooks 價格行為學與 ICT 2022/Silver Bullet。請以專業繁體中文精簡點評並註明僅供模擬教學參考。' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!resp.ok) throw new Error(`API HTTP ${resp.status}`);
  const data = await resp.json();
  return data.choices?.[0]?.message?.content || null;
}

export function getDemoTrades() {
  const now = Date.now();
  const h = 3600 * 1000;
  return [
    { id: 'demo-1', isDemo: true, timestamp: now - 1 * h, symbol: 'MES', side: 'long', qty: 2, entryPrice: 6042.5, exitPrice: 6050.75, entryTime: '10:12', exitTime: '10:28', grossPnl: 82.5, fee: 2.48, netPnl: 80.02, rMultiple: 2.0, closeTrigger: 'tp', playbookId: 'pb-ict-sb', entryTags: ['ict_sb', 'ict_fvg', 'ict_sweep'], exitTags: ['ex_liq', 'ex_2r'], scenarioLabel: '紐約 10:00 Silver Bullet', note: '掃前低 SSL 後位移留下看漲 FVG，限價單精準接貨。', contextAlwaysIn: 'LONG' },
    { id: 'demo-2', isDemo: true, timestamp: now - 3 * h, symbol: 'MES', side: 'long', qty: 2, entryPrice: 6031.25, exitPrice: 6039.75, entryTime: '09:44', exitTime: '10:03', grossPnl: 85, fee: 2.48, netPnl: 82.52, rMultiple: 2.06, closeTrigger: 'tp', playbookId: 'pb-ab-h2l2', entryTags: ['ab_h2', 'ab_ema20'], exitTags: ['ex_mm'], scenarioLabel: '經典開盤趨勢日', note: '20 EMA 托底二次進場 H2，訊號陽線飽滿。', contextAlwaysIn: 'LONG' },
    { id: 'demo-3', isDemo: true, timestamp: now - 5 * h, symbol: 'MES', side: 'short', qty: 2, entryPrice: 6064.0, exitPrice: 6068.25, entryTime: '10:41', exitTime: '10:45', grossPnl: -42.5, fee: 2.48, netPnl: -44.98, rMultiple: -1.12, closeTrigger: 'sl', playbookId: '', entryTags: ['emo_catch', 'emo_fomo'], exitTags: ['ex_sl'], scenarioLabel: '經典開盤趨勢日', note: '見連升 4 根陽線硬摸頂，秒掃止損。', contextAlwaysIn: 'LONG' },
    { id: 'demo-4', isDemo: true, timestamp: now - 8 * h, symbol: 'MES', side: 'short', qty: 1, entryPrice: 6058.5, exitPrice: 6048.0, entryTime: '10:18', exitTime: '10:40', grossPnl: 52.5, fee: 1.24, netPnl: 51.26, rMultiple: 2.56, closeTrigger: 'tp', playbookId: 'pb-ab-wedge', entryTags: ['ab_wedge', 'ab_mtr'], exitTags: ['ex_2r'], scenarioLabel: '楔形三推頂反轉', note: '三推竭盡跌破趨勢線，LH MTR 拿滿 2.5R。', contextAlwaysIn: 'SHORT' },
    { id: 'demo-5', isDemo: true, timestamp: now - 12 * h, symbol: 'MNQ', side: 'long', qty: 1, entryPrice: 21422.0, exitPrice: 21406.5, entryTime: '11:02', exitTime: '11:09', grossPnl: -31, fee: 1.24, netPnl: -32.24, rMultiple: -1.07, closeTrigger: 'sl', playbookId: '', entryTags: ['emo_noplan', 'emo_revenge'], exitTags: ['ex_fear'], scenarioLabel: '窄幅震盪假突破日', note: '錯過上一單手癢追邊緣假突破。', contextAlwaysIn: 'TRADING_RANGE' },
    { id: 'demo-6', isDemo: true, timestamp: now - 16 * h, symbol: 'MES', side: 'short', qty: 2, entryPrice: 6028.0, exitPrice: 6019.25, entryTime: '09:55', exitTime: '10:14', grossPnl: 87.5, fee: 2.48, netPnl: 85.02, rMultiple: 2.13, closeTrigger: 'tp', playbookId: 'pb-ab-h2l2', entryTags: ['ab_l2', 'ict_fvg'], exitTags: ['ex_2r', 'ex_trail'], scenarioLabel: '強勢空頭趨勢日', note: '雙刀流共振：20 EMA L2 + 看空 FVG。', contextAlwaysIn: 'SHORT' },
    { id: 'demo-7', isDemo: true, timestamp: now - 20 * h, symbol: 'MES', side: 'long', qty: 2, entryPrice: 6015.0, exitPrice: 6024.0, entryTime: '08:42', exitTime: '08:58', grossPnl: 90, fee: 2.48, netPnl: 87.52, rMultiple: 2.19, closeTrigger: 'tp', playbookId: 'pb-ict-cpi', entryTags: ['ict_sweep', 'ict_ote'], exitTags: ['ex_liq'], scenarioLabel: 'CPI 急殺洗盤 V 轉日', note: 'SSL 掃完＋強位移 MSS，OTE 折價區進場。', contextAlwaysIn: 'LONG' },
    { id: 'demo-8', isDemo: true, timestamp: now - 26 * h, symbol: 'MNQ', side: 'short', qty: 1, entryPrice: 21512.0, exitPrice: 21478.0, entryTime: '10:15', exitTime: '10:36', grossPnl: 68, fee: 1.24, netPnl: 66.76, rMultiple: 2.23, closeTrigger: 'tp', playbookId: 'pb-ict-sb', entryTags: ['ict_sb', 'ict_fvg'], exitTags: ['ex_2r'], scenarioLabel: '紐約 10:00 Silver Bullet', note: '標準 10:15 掃高回補 Bearish FVG。', contextAlwaysIn: 'SHORT' },
    { id: 'demo-9', isDemo: true, timestamp: now - 32 * h, symbol: 'MES', side: 'long', qty: 1, entryPrice: 6048.5, exitPrice: 6044.5, entryTime: '10:08', exitTime: '10:13', grossPnl: -20, fee: 1.24, netPnl: -21.24, rMultiple: -1.06, closeTrigger: 'sl', playbookId: 'pb-ict-sb', entryTags: ['ict_fvg'], exitTags: ['ex_sl'], scenarioLabel: '紐約 10:00 Silver Bullet', note: '標準止損，嚴格執行計劃無遺憾。', contextAlwaysIn: 'TRADING_RANGE' },
    { id: 'demo-10', isDemo: true, timestamp: now - 40 * h, symbol: 'SPY', side: 'long', qty: 50, entryPrice: 601.4, exitPrice: 602.7, entryTime: '09:40', exitTime: '10:05', grossPnl: 65, fee: 0, netPnl: 65, rMultiple: 2.17, closeTrigger: 'tp', playbookId: 'pb-ab-h2l2', entryTags: ['ab_h2', 'ab_bo'], exitTags: ['ex_2r'], scenarioLabel: '經典開盤趨勢日', note: '開盤突破回踩 VWAP + H2 順勢做多。', contextAlwaysIn: 'LONG' },
  ];
}
