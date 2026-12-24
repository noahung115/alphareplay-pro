import { useMemo, useState } from 'react';
import {
  Target,
  BarChart3,
  ClipboardList,
  Plus,
  Play,
  Download,
  Trash2,
  Database,
  Edit3,
  Sparkles,
  CheckCircle2,
  XCircle,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { ENTRY_REASONS, EXIT_REASONS } from '../data/curriculum';
import { computeMetrics, buildTagValidation, computePlaybookStats } from '../data/aiCoach';

export default function StrategiesView({
  initialSubTab,
  onConsumeSubTab,
  playbooks,
  onAddPlaybook,
  onDeletePlaybook,
  trades,
  onLoadDemo,
  onClearTrades,
  onDeleteTrade,
  onEditTrade,
  onPracticePlaybook,
  onToast,
}) {
  const [subTab, setSubTab] = useState(['playbooks','analytics','log'].includes(initialSubTab) ? initialSubTab : 'playbooks'); // 'playbooks' | 'analytics' | 'log'
  const [showCreatePB, setShowCreatePB] = useState(false);
  const [logFilter, setLogFilter] = useState('all');
  const [pbFilter, setPbFilter] = useState('all');

  // New Playbook form state
  const [pbForm, setPbForm] = useState({
    name: '',
    school: 'ICT × Al Brooks',
    market: 'MES',
    timeframe: '1m / 5m',
    targetRR: '1 : 2.0R',
    summary: '',
    entryRuleText: '',
    exitRuleText: '',
    avoidRuleText: '',
    scenarioId: 'mixed',
  });

  if (initialSubTab && initialSubTab !== subTab) {
    if (['playbooks', 'analytics', 'log'].includes(initialSubTab)) setSubTab(initialSubTab);
    onConsumeSubTab?.();
  }

  const entryMistakes = useMemo(
    () => new Set(ENTRY_REASONS.filter((r) => r.type === 'mistake').map((r) => r.id)),
    []
  );
  const exitMistakes = useMemo(
    () => new Set(EXIT_REASONS.filter((r) => r.type === 'mistake').map((r) => r.id)),
    []
  );

  const metrics = useMemo(() => computeMetrics(trades), [trades]);
  const { byEntry, byExit } = useMemo(() => buildTagValidation(trades), [trades]);

  const equitySeries = useMemo(() => {
    const chrono = trades.slice().reverse();
    let acc = 0;
    return [
      { idx: '0', pnl: 0 },
      ...chrono.map((t, i) => {
        acc += t.netPnl || 0;
        return { idx: `#${i + 1}`, pnl: Number(acc.toFixed(2)), sym: t.symbol };
      }),
    ];
  }, [trades]);

  // TradeZella / TopstepX-style Daily P&L Calendar Heatmap for the current month
  const pnlCalendar = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const byDay = new Map();
    for (const t of trades) {
      const dt = new Date(t.timestamp || Date.now());
      if (dt.getFullYear() === year && dt.getMonth() === month) {
        const day = dt.getDate();
        const cur = byDay.get(day) || { pnl: 0, count: 0, wins: 0 };
        cur.pnl += t.netPnl || 0;
        cur.count += 1;
        if ((t.netPnl || 0) > 0) cur.wins += 1;
        byDay.set(day, cur);
      }
    }

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ empty: true, key: `e-${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const info = byDay.get(d);
      cells.push({
        empty: false,
        key: `d-${d}`,
        day: d,
        isToday: d === now.getDate(),
        pnl: info?.pnl ?? null,
        count: info?.count ?? 0,
        winRate: info && info.count > 0 ? Math.round((info.wins / info.count) * 100) : 0,
      });
    }
    return { label: `${year} 年 ${month + 1} 月`, cells };
  }, [trades]);

  const filteredLog = useMemo(() => {
    return trades.filter((t) => {
      if (pbFilter !== 'all' && t.playbookId !== pbFilter) return false;
      if (logFilter === 'win') return t.netPnl > 0;
      if (logFilter === 'loss') return t.netPnl < 0;
      if (logFilter === 'mistake') {
        return (
          (t.entryTags || []).some((id) => entryMistakes.has(id)) ||
          (t.exitTags || []).some((id) => exitMistakes.has(id))
        );
      }
      return true;
    });
  }, [trades, logFilter, pbFilter, entryMistakes, exitMistakes]);

  const handleCreatePlaybook = (e) => {
    e.preventDefault();
    if (!pbForm.name.trim()) {
      onToast('請輸入策略名稱');
      return;
    }
    const splitLines = (txt) => txt.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const created = {
      id: `pb-custom-${Date.now()}`,
      name: pbForm.name.trim(),
      school: pbForm.school,
      market: pbForm.market || 'MES',
      timeframe: pbForm.timeframe || '1m',
      targetRR: pbForm.targetRR || '1 : 2R',
      scenarioId: pbForm.scenarioId || 'mixed',
      matchEntryTags: [],
      summary: pbForm.summary.trim() || '個人自訂日內交易策略劇本。',
      entryRules: splitLines(pbForm.entryRuleText),
      exitRules: splitLines(pbForm.exitRuleText),
      avoidRules: splitLines(pbForm.avoidRuleText),
      isCustom: true,
    };
    onAddPlaybook(created);
    setShowCreatePB(false);
    setPbForm({
      name: '', school: 'ICT × Al Brooks', market: 'MES', timeframe: '1m / 5m',
      targetRR: '1 : 2.0R', summary: '', entryRuleText: '', exitRuleText: '', avoidRuleText: '', scenarioId: 'mixed',
    });
    onToast(`已新增策略劇本「${created.name}」`);
  };

  const handleExportCSV = () => {
    if (trades.length === 0) {
      onToast('尚無交易紀錄可匯出');
      return;
    }
    const header = ['id', 'symbol', 'side', 'qty', 'entryPrice', 'exitPrice', 'netPnl', 'rMultiple', 'playbookId', 'entryTags', 'exitTags', 'note'];
    const rows = trades.map((t) => [
      t.id, t.symbol, t.side, t.qty, t.entryPrice, t.exitPrice,
      (t.netPnl || 0).toFixed(2), (t.rMultiple || 0).toFixed(2),
      t.playbookId || '',
      (t.entryTags || []).join('|'),
      (t.exitTags || []).join('|'),
      `"${(t.note || '').replace(/"/g, '""')}"`,
    ].join(','));
    const blob = new Blob([`${header.join(',')}\n${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `alphareplay-strategies-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    onToast('已匯出 CSV 交易與策略日誌');
  };

  // AI Clean-discipline comparison
  const cleanTrades = useMemo(
    () =>
      trades.filter(
        (t) =>
          !(t.entryTags || []).some((id) => entryMistakes.has(id)) &&
          !(t.exitTags || []).some((id) => exitMistakes.has(id))
      ),
    [trades, entryMistakes, exitMistakes]
  );
  const cleanMetrics = useMemo(() => computeMetrics(cleanTrades), [cleanTrades]);
  const bestTag = byEntry[0];
  const worstTag = byEntry.length > 1 ? byEntry[byEntry.length - 1] : null;

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1>我的策略 · Playbook 與 AI 驗證中心</h1>
          <p className="muted-text">管理個人交易劇本、量化驗證進出場理由期望值，並匯出完整交易日誌。</p>
        </div>

        <div className="subtab-bar">
          <button className={`subtab-btn ${subTab === 'playbooks' ? 'active' : ''}`} onClick={() => setSubTab('playbooks')}>
            <Target size={15} /> 我的策略庫 ({playbooks.length})
          </button>
          <button className={`subtab-btn ${subTab === 'analytics' ? 'active' : ''}`} onClick={() => setSubTab('analytics')}>
            <BarChart3 size={15} /> AI 數據驗證
          </button>
          <button className={`subtab-btn ${subTab === 'log' ? 'active' : ''}`} onClick={() => setSubTab('log')}>
            <ClipboardList size={15} /> 完整交易日誌 ({trades.length})
          </button>
        </div>
      </div>

      {/* TAB 1: PLAYBOOK CARDS */}
      {subTab === 'playbooks' && (
        <div>
          <div className="toolbar-between">
            <div className="muted-text">每個策略卡片均自動串接你在「模擬交易」中綁定或符合標籤的真實數據，隨時淘汰負期望值招式。</div>
            <div className="inline-actions">
              {trades.length === 0 && (
                <button className="btn-ghost-border" onClick={onLoadDemo}>
                  <Database size={13} /> 載入 10 筆範例數據
                </button>
              )}
              <button className="btn-orange" onClick={() => setShowCreatePB((v) => !v)}>
                <Plus size={14} /> 新增自訂策略
              </button>
            </div>
          </div>

          {showCreatePB && (
            <form className="panel-box create-pb-form" onSubmit={handleCreatePlaybook}>
              <div className="panel-box-head">
                <h3>建立新的個人交易策略（Playbook）</h3>
              </div>
              <div className="pb-form-grid">
                <div>
                  <label className="t-label">策略名稱 *</label>
                  <input className="field-dark" required placeholder="例如：美股開盤 5m ORB 突破回踩" value={pbForm.name} onChange={(e) => setPbForm({ ...pbForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="t-label">所屬流派</label>
                  <select className="ctrl-select" style={{ width: '100%' }} value={pbForm.school} onChange={(e) => setPbForm({ ...pbForm, school: e.target.value })}>
                    <option value="ICT">ICT 聰明錢</option>
                    <option value="Al Brooks">Al Brooks 價格行為</option>
                    <option value="ICT × Al Brooks">ICT × Al Brooks 雙刀流</option>
                    <option value="自訂流派">自訂流派</option>
                  </select>
                </div>
                <div>
                  <label className="t-label">主打商品</label>
                  <input className="field-dark" value={pbForm.market} onChange={(e) => setPbForm({ ...pbForm, market: e.target.value })} />
                </div>
                <div>
                  <label className="t-label">目標盈虧比</label>
                  <input className="field-dark mono" value={pbForm.targetRR} onChange={(e) => setPbForm({ ...pbForm, targetRR: e.target.value })} />
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="t-label">策略核心摘要</label>
                <input className="field-dark" placeholder="一句話描述這個策略賺哪一段波動" value={pbForm.summary} onChange={(e) => setPbForm({ ...pbForm, summary: e.target.value })} />
              </div>
              <div className="pb-rules-3col">
                <div>
                  <label className="t-label">入場檢查清單（每行一條）</label>
                  <textarea className="field-dark" rows={3} placeholder="1. 處於 NY AM Kill Zone&#10;2. 站穩 20 EMA 上方" value={pbForm.entryRuleText} onChange={(e) => setPbForm({ ...pbForm, entryRuleText: e.target.value })} />
                </div>
                <div>
                  <label className="t-label">出場與風控規則（每行一條）</label>
                  <textarea className="field-dark" rows={3} placeholder="1. 止損放前低下方&#10;2. 達 2R 止盈" value={pbForm.exitRuleText} onChange={(e) => setPbForm({ ...pbForm, exitRuleText: e.target.value })} />
                </div>
                <div>
                  <label className="t-label">禁止開單環境（每行一條）</label>
                  <textarea className="field-dark" rows={3} placeholder="1. 聯準會公布利率前 15 分鐘" value={pbForm.avoidRuleText} onChange={(e) => setPbForm({ ...pbForm, avoidRuleText: e.target.value })} />
                </div>
              </div>
              <div className="pb-form-actions">
                <button type="button" className="btn-ghost-border" onClick={() => setShowCreatePB(false)}>取消</button>
                <button type="submit" className="btn-orange">儲存策略劇本</button>
              </div>
            </form>
          )}

          <div className="playbook-grid">
            {playbooks.map((pb) => {
              const { metrics: pm } = computePlaybookStats(pb, trades);
              return (
                <div key={pb.id} className="playbook-card">
                  <div className="pb-card-head">
                    <div className="pb-badges">
                      <span className={`tag-pill ${pb.school.includes('ICT') ? 'tag-orange' : 'tag-good'}`}>{pb.school}</span>
                      <span className="tag-pill mono">{pb.market}</span>
                      <span className="tag-pill mono">{pb.targetRR}</span>
                    </div>
                    {pb.isCustom && (
                      <button className="btn-xs-danger" onClick={() => onDeletePlaybook(pb.id)} title="刪除自訂策略">
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <h3>{pb.name}</h3>
                  <p className="muted-text" style={{ marginBottom: 12 }}>{pb.summary}</p>

                  {/* Live Strategy Performance Strip */}
                  <div className="pb-stats-strip mono">
                    <div>
                      <span>樣本</span>
                      <strong>{pm.count} 筆</strong>
                    </div>
                    <div>
                      <span>勝率</span>
                      <strong>{pm.count ? `${pm.winRate.toFixed(0)}%` : '—'}</strong>
                    </div>
                    <div>
                      <span>平均 R</span>
                      <strong className={pm.avgR >= 0 ? 'c-up' : 'c-down'}>
                        {pm.count ? `${pm.avgR >= 0 ? '+' : ''}${pm.avgR.toFixed(2)}R` : '—'}
                      </strong>
                    </div>
                    <div>
                      <span>淨盈虧</span>
                      <strong className={pm.netPnl >= 0 ? 'c-up' : 'c-down'}>
                        {pm.count ? `${pm.netPnl >= 0 ? '+' : '-'}$${Math.abs(pm.netPnl).toFixed(0)}` : '$0'}
                      </strong>
                    </div>
                  </div>

                  <div className="pb-rule-lists">
                    {pb.entryRules?.length > 0 && (
                      <div>
                        <div className="pb-rule-title c-up"><CheckCircle2 size={12} /> 入場條件</div>
                        <ul>{pb.entryRules.map((r, i) => <li key={i}>{r}</li>)}</ul>
                      </div>
                    )}
                    {pb.avoidRules?.length > 0 && (
                      <div>
                        <div className="pb-rule-title c-down"><XCircle size={12} /> 禁用環境</div>
                        <ul>{pb.avoidRules.map((r, i) => <li key={i}>{r}</li>)}</ul>
                      </div>
                    )}
                  </div>

                  <div className="pb-card-foot">
                    <button className="btn-orange" style={{ width: '100%', justifyContent: 'center' }} onClick={() => onPracticePlaybook(pb)}>
                      <Play size={13} /> 帶入模擬盤實測此策略
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: AI ANALYTICS & VALIDATION (RECHARTS) */}
      {subTab === 'analytics' && (
        <div>
          <div className="toolbar-between">
            <span className="muted-text">根據所有已記錄的進出場標籤，視覺化比較你真正賺錢的招式與虧錢習慣。</span>
            <div className="inline-actions">
              <button className="btn-ghost-border" onClick={onLoadDemo}><Database size={13} /> 載入 10 筆範例數據</button>
              <button className="btn-ghost-border" onClick={handleExportCSV}><Download size={13} /> 匯出 CSV</button>
              <button className="btn-xs-danger" onClick={onClearTrades}><Trash2 size={13} /> 清空紀錄</button>
            </div>
          </div>

          <div className="kpi-5-grid">
            <div className="kpi-box">
              <span>累積淨盈虧</span>
              <strong className={`mono ${metrics.netPnl >= 0 ? 'c-up' : 'c-down'}`}>
                {metrics.netPnl >= 0 ? '+' : '-'}${Math.abs(metrics.netPnl).toFixed(2)}
              </strong>
              <small>{metrics.count} 筆（{metrics.wins} 勝 / {metrics.losses} 負）</small>
            </div>
            <div className="kpi-box">
              <span>總勝率 / PF</span>
              <strong className="mono">{metrics.count ? metrics.winRate.toFixed(1) : '0.0'}%</strong>
              <small className="mono">PF {metrics.profitFactor.toFixed(2)} · MaxDD ${metrics.maxDrawdown.toFixed(0)}</small>
            </div>
            <div className="kpi-box">
              <span>每筆平均期望值</span>
              <strong className={`mono ${metrics.avgR >= 0 ? 'c-up' : 'c-down'}`}>
                {metrics.avgR >= 0 ? '+' : ''}{metrics.avgR.toFixed(2)}R
              </strong>
              <small className="mono">均值 {metrics.expectancyUsd >= 0 ? '+' : '-'}${Math.abs(metrics.expectancyUsd).toFixed(1)} / 筆</small>
            </div>
            <div className="kpi-box">
              <span>AI 紀律評分</span>
              <strong className="mono c-orange">{metrics.disciplineScore} / 100</strong>
              <small>含情緒/失誤單：{metrics.mistakeCount} 筆</small>
            </div>
            <div className="kpi-box">
              <span>最賺錢入場標籤</span>
              <strong className="c-up" style={{ fontSize: 15 }}>{bestTag && bestTag.netPnl > 0 ? bestTag.label : '待累積數據'}</strong>
              <small className="mono">{bestTag && bestTag.netPnl > 0 ? `+$${bestTag.netPnl} · 勝率 ${bestTag.winRate}%` : '建議先完成 10+ 筆'}</small>
            </div>
          </div>

          <div className="analytics-2col">
            <div className="panel-box">
              <div className="panel-box-head">
                <h3>累積淨值曲線（Cumulative Net P&amp;L）</h3>
                <span className="mono muted-xs">USD</span>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={equitySeries} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={metrics.netPnl >= 0 ? '#00C076' : '#F6465D'} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={metrics.netPnl >= 0 ? '#00C076' : '#F6465D'} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(139,155,180,0.08)" strokeDasharray="3 3" />
                    <XAxis dataKey="idx" stroke="#6E7F9C" fontSize={11} />
                    <YAxis stroke="#6E7F9C" fontSize={11} />
                    <Tooltip
                      contentStyle={{ background: '#121824', border: '1px solid #2A374E', borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => [`$${v}`, '累積淨利']}
                    />
                    <ReferenceLine y={0} stroke="#475569" strokeDasharray="4 4" />
                    <Area
                      type="monotone"
                      dataKey="pnl"
                      stroke={metrics.netPnl >= 0 ? '#00C076' : '#F6465D'}
                      strokeWidth={2.2}
                      fill="url(#eqGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel-box">
              <div className="panel-box-head">
                <h3><Sparkles size={15} /> AI 策略診斷與漏洞試算</h3>
              </div>
              <div className="ai-cards-stack">
                {metrics.count === 0 ? (
                  <div className="ai-note">尚無交易紀錄。點擊上方「載入 10 筆範例數據」即可立即體驗完整 AI 策略驗證報告！</div>
                ) : (
                  <>
                    {bestTag && bestTag.netPnl > 0 && (
                      <div className="ai-note">
                        <strong className="c-up">核心優勢鎖定：</strong>「{bestTag.label}」共 {bestTag.count} 筆，勝率 {bestTag.winRate}%，淨賺 +${bestTag.netPnl}（平均 +{bestTag.avgR}R），建議列為主攻策略！
                      </div>
                    )}
                    {worstTag && worstTag.netPnl < 0 && (
                      <div className="ai-note">
                        <strong className="c-down">最大漏水點：</strong>「{worstTag.label}」已虧損 -${Math.abs(worstTag.netPnl)}（{worstTag.count} 筆）。若完全戒除，你的淨利將立刻躍升至 <strong>${(metrics.netPnl - worstTag.netPnl).toFixed(2)}</strong>！
                      </div>
                    )}
                    {metrics.mistakeCount > 0 && (
                      <div className="ai-note">
                        <strong className="c-orange">紀律對照實驗：</strong>剔除含情緒/失誤標籤的交易後，純策略單（{cleanMetrics.count} 筆）勝率達 <strong>{cleanMetrics.winRate.toFixed(1)}%</strong>，淨利高達 <strong>+${cleanMetrics.netPnl.toFixed(2)}</strong>！
                      </div>
                    )}
                    <div className="ai-note">
                      <strong>統計信度監控：</strong>目前樣本 <strong>{metrics.count} 筆</strong>
                      {metrics.count < 20 ? (
                        <span className="sample-warn-badge">樣本偏少（&lt;20 筆），謹防過擬合</span>
                      ) : (
                        <span className="sample-ok-badge">樣本達標（≥20 筆）</span>
                      )}
                      。建議單一 Playbook 累積滿 30 筆跨劇本實測，確認期望值 &gt; +0.25R 再投入實盤。
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="analytics-2col" style={{ marginTop: 14 }}>
            <div className="panel-box">
              <div className="panel-box-head">
                <h3>按「進場原因」淨盈虧驗證 (USD)</h3>
                <span className="muted-xs">n &lt; 10 僅作參考</span>
              </div>
              <div style={{ height: Math.max(240, byEntry.length * 30 + 36) }}>
                {byEntry.length === 0 ? (
                  <div className="empty-chart-msg">暫無進場標籤數據</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byEntry} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                      <CartesianGrid stroke="rgba(139,155,180,0.08)" horizontal={false} />
                      <XAxis type="number" stroke="#6E7F9C" fontSize={11} />
                      <YAxis type="category" dataKey="label" stroke="#C5D1E5" fontSize={11} width={142} interval={0} />
                      <Tooltip
                        contentStyle={{ background: '#121824', border: '1px solid #2A374E', borderRadius: 8, fontSize: 12 }}
                        formatter={(val, _n, p) => [`$${val}（${p.payload.count}筆 · 勝率 ${p.payload.winRate}%）`, '淨盈虧']}
                      />
                      <ReferenceLine x={0} stroke="#475569" />
                      <Bar dataKey="netPnl" radius={[4, 4, 4, 4]}>
                        {byEntry.map((row) => (
                          <Cell key={row.id} fill={row.netPnl >= 0 ? '#00C076' : '#F6465D'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="panel-box">
              <div className="panel-box-head">
                <h3>按「出場原因」紀律結果驗證 (USD)</h3>
              </div>
              <div style={{ height: Math.max(240, byExit.length * 30 + 36) }}>
                {byExit.length === 0 ? (
                  <div className="empty-chart-msg">暫無出場標籤數據</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byExit} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                      <CartesianGrid stroke="rgba(139,155,180,0.08)" horizontal={false} />
                      <XAxis type="number" stroke="#6E7F9C" fontSize={11} />
                      <YAxis type="category" dataKey="label" stroke="#C5D1E5" fontSize={11} width={142} interval={0} />
                      <Tooltip
                        contentStyle={{ background: '#121824', border: '1px solid #2A374E', borderRadius: 8, fontSize: 12 }}
                        formatter={(val, _n, p) => [`$${val}（${p.payload.count}筆 · 勝率 ${p.payload.winRate}%）`, '淨盈虧']}
                      />
                      <ReferenceLine x={0} stroke="#475569" />
                      <Bar dataKey="netPnl" radius={[4, 4, 4, 4]}>
                        {byExit.map((row) => (
                          <Cell key={row.id} fill={row.netPnl >= 0 ? '#2997FF' : '#FF7A1A'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* TradeZella / TopstepX-style Daily P&L Calendar Heatmap */}
          <div className="panel-box" style={{ marginTop: 14 }}>
            <div className="panel-box-head">
              <h3><Calendar size={15} /> 每日盈虧月曆熱力圖（{pnlCalendar.label}）</h3>
              <span className="muted-xs">Prop Firm 交易員必備 · 追蹤每日紀律與連勝穩定度</span>
            </div>
            <div className="pnl-cal-weekdays mono">
              {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
            <div className="pnl-cal-grid mono">
              {pnlCalendar.cells.map((cell) => {
                if (cell.empty) return <div key={cell.key} className="pnl-cal-cell is-empty" />;
                const hasTrades = cell.count > 0;
                const tone = !hasTrades ? '' : cell.pnl >= 0 ? 'is-win' : 'is-loss';
                return (
                  <div key={cell.key} className={`pnl-cal-cell ${tone} ${cell.isToday ? 'is-today' : ''}`}>
                    <span className="cal-day">{cell.day}</span>
                    {hasTrades ? (
                      <>
                        <strong className={cell.pnl >= 0 ? 'c-up' : 'c-down'}>
                          {cell.pnl >= 0 ? '+' : '-'}${Math.abs(cell.pnl).toFixed(0)}
                        </strong>
                        <small>{cell.count} 筆 · {cell.winRate}%</small>
                      </>
                    ) : (
                      <small className="cal-idle">—</small>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FULL TRADE LOG */}
      {subTab === 'log' && (
        <div className="panel-box">
          <div className="toolbar-between" style={{ marginBottom: 12 }}>
            <div className="inline-actions">
              <select className="ctrl-select" value={logFilter} onChange={(e) => setLogFilter(e.target.value)}>
                <option value="all">全部交易</option>
                <option value="win">僅看盈利單</option>
                <option value="loss">僅看虧損單</option>
                <option value="mistake">僅看情緒 / 失誤單</option>
              </select>
              <select className="ctrl-select" value={pbFilter} onChange={(e) => setPbFilter(e.target.value)}>
                <option value="all">全部策略 Playbook</option>
                {playbooks.map((pb) => (
                  <option key={pb.id} value={pb.id}>{pb.name}</option>
                ))}
              </select>
            </div>
            <div className="inline-actions">
              <button className="btn-ghost-border" onClick={onLoadDemo}><Database size={13} /> 載入範例</button>
              <button className="btn-ghost-border" onClick={handleExportCSV}><Download size={13} /> 匯出 CSV</button>
            </div>
          </div>

          <div className="table-scroll">
            <table className="futu-table">
              <thead>
                <tr>
                  <th>商品 / 劇本</th>
                  <th>方向</th>
                  <th>時間 (ET)</th>
                  <th>淨盈虧</th>
                  <th>R 倍數</th>
                  <th>進場理由</th>
                  <th>出場理由</th>
                  <th>筆記</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredLog.length === 0 ? (
                  <tr><td colSpan={9} className="empty-td">暫無符合條件的交易紀錄。</td></tr>
                ) : (
                  filteredLog.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.symbol}</strong> {t.isDemo && <span className="tag-pill">範例</span>}
                        <div className="muted-xs">{t.scenarioLabel}</div>
                      </td>
                      <td className={t.side === 'long' ? 'c-up' : 'c-down'}><strong>{t.side === 'long' ? '多' : '空'}</strong> {t.qty}</td>
                      <td className="mono">{t.entryTime} → {t.exitTime}</td>
                      <td className={`mono ${t.netPnl >= 0 ? 'c-up' : 'c-down'}`}>
                        <strong>{t.netPnl >= 0 ? '+' : '-'}${Math.abs(t.netPnl).toFixed(2)}</strong>
                      </td>
                      <td className={`mono ${t.rMultiple >= 0 ? 'c-up' : 'c-down'}`}>
                        {t.rMultiple >= 0 ? '+' : ''}{(t.rMultiple || 0).toFixed(2)}R
                      </td>
                      <td>
                        <div className="tags-inline">
                          {(t.entryTags || []).map((id) => {
                            const m = ENTRY_REASONS.find((r) => r.id === id);
                            return m ? <span key={id} className={`tag-pill tag-${m.type}`}>{m.label}</span> : null;
                          })}
                        </div>
                      </td>
                      <td>
                        <div className="tags-inline">
                          {(t.exitTags || []).map((id) => {
                            const m = EXIT_REASONS.find((r) => r.id === id);
                            return m ? <span key={id} className={`tag-pill tag-${m.type}`}>{m.label}</span> : null;
                          })}
                        </div>
                      </td>
                      <td className="muted-xs" style={{ maxWidth: 180 }}>{t.note || '—'}</td>
                      <td>
                        <div className="inline-actions">
                          <button className="btn-xs-outline" onClick={() => onEditTrade(t)}><Edit3 size={11} /> 編輯</button>
                          <button className="btn-xs-danger" onClick={() => onDeleteTrade(t.id)}>刪除</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
