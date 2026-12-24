import { useRef, useState } from 'react';
import { X, Sparkles, Share2, ShieldAlert, Check } from 'lucide-react';
import { toPng } from 'html-to-image';
import { ENTRY_REASONS, EXIT_REASONS } from '../data/curriculum';
import { generateSessionReview, askExternalAICoach } from '../data/aiCoach';

export function ReviewModal({ mode, playbooks, settings, onClose, onSave, onToast }) {
  const [drafts, setDrafts] = useState(() => (mode?.trades || []).map((t) => ({ ...t })));
  const [llmText, setLlmText] = useState('');
  const [llmLoading, setLlmLoading] = useState(false);
  const [exportingCard, setExportingCard] = useState(false);
  const [exportedDone, setExportedDone] = useState(false);
  const shareCardRef = useRef(null);

  if (!mode) return null;

  const isSession = mode.type === 'session';
  const review = isSession
    ? generateSessionReview(drafts, mode.durationMinutes || 10, mode.scenario)
    : null;

  const entryGroups = [...new Set(ENTRY_REASONS.map((r) => r.group))];

  const toggleTag = (idx, field, id) => {
    setDrafts((prev) =>
      prev.map((t, i) => {
        if (i !== idx) return t;
        const set = new Set(t[field] || []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        return { ...t, [field]: Array.from(set) };
      })
    );
  };

  const updateField = (idx, field, value) => {
    setDrafts((prev) => prev.map((t, i) => (i === idx ? { ...t, [field]: value } : t)));
  };

  const handleExportShareCard = async () => {
    if (!shareCardRef.current) return;
    setExportingCard(true);
    try {
      const dataUrl = await toPng(shareCardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#0A0F18',
      });
      const link = document.createElement('a');
      link.download = `alphareplay-scorecard-${mode.symbol || 'MES'}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      setExportedDone(true);
      onToast?.('已匯出高解析戰績分享卡 (PNG)，可直接分享至 Threads / IG / Discord！', 'success');
      setTimeout(() => setExportedDone(false), 2600);
    } catch {
      onToast?.('匯出分享卡失敗，請重試', 'error');
    } finally {
      setExportingCard(false);
    }
  };

  const handleAskLLM = async () => {
    if (!settings?.apiEndpoint || !settings?.apiKey) {
      setLlmText('尚未設定 LLM API Key。請先點右上角「設定」填入 OpenAI 相容 API Endpoint 與 Key。');
      return;
    }
    setLlmLoading(true);
    try {
      const prompt = `剛完成 ${mode.durationMinutes || 10} 分鐘 ${mode.symbol || 'MES'} 模擬測驗。\n劇本：${mode.scenario?.revealTitle || '隨機盲測'}\n統計：${review?.summary || ''}\n明細：${JSON.stringify(drafts.map((t) => ({ side: t.side, netPnl: t.netPnl, r: (t.rMultiple || 0).toFixed(2), entryTags: t.entryTags, exitTags: t.exitTags, note: t.note })))}`;
      const reply = await askExternalAICoach(prompt, settings);
      setLlmText(reply || '未回傳文字，請檢查 API 設定。');
    } catch (err) {
      setLlmText(`呼叫失敗：${err.message}`);
    } finally {
      setLlmLoading(false);
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-box modal-wide">
        <div className="modal-head">
          <div>
            <h2>{isSession ? `AI 本場復盤總結（${mode.durationMinutes} 分鐘測驗）` : 'AI 單筆復盤與進出理由歸因'}</h2>
            <p className="muted-xs">系統已依進場當下結構（EMA / FVG / 流動性）預選標籤，請核對或補充以建立真實期望值資料庫。</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="關閉"><X size={16} /></button>
        </div>

        <div className="modal-scroll">
          {isSession && review && (
            <>
              {/* Exportable High-Res Share Card */}
              <div ref={shareCardRef} className="share-scorecard">
                <div className="share-card-top">
                  <div className="share-brand">
                    <strong>AlphaReplay PRO</strong>
                    <span>{mode.symbol || 'MES'} · {mode.durationMinutes}m 盲測戰報</span>
                  </div>
                  {mode.propFirmMode && (
                    <span className={`prop-status-badge ${mode.dailyLocked ? 'bad' : 'pass'}`}>
                      {mode.dailyLocked ? 'PROP 考核風控觸發' : 'PROP 50K 考核模式'}
                    </span>
                  )}
                </div>

                <div className="review-score-banner">
                  <div className={`grade-chip ${review.grade.startsWith('A') ? 'g-good' : review.grade === 'D' ? 'g-bad' : ''}`}>
                    {review.grade}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="review-headline">{review.headline}</div>
                    <div className="muted-xs">{review.summary}</div>
                  </div>
                  <div className="share-disc-badge mono">
                    <span>紀律分</span>
                    <strong>{review.metrics.disciplineScore}</strong>
                  </div>
                </div>

                <div className="share-card-foot mono">
                  <span>劇本：{mode.scenario?.revealTitle || '隨機結構盲測'}</span>
                  <span>僅供教學模擬 · 非投資建議</span>
                </div>
              </div>

              <div className="share-actions-row">
                <button
                  type="button"
                  className="btn-ghost-border"
                  onClick={handleExportShareCard}
                  disabled={exportingCard}
                >
                  {exportedDone ? <Check size={13} className="c-up" /> : <Share2 size={13} />}
                  {exportingCard ? '匯出中...' : exportedDone ? '已下載 PNG 戰報卡' : '下載戰績分享卡 (PNG)'}
                </button>
              </div>

              {mode.scenario?.revealLesson && (
                <div className="reveal-callout">
                  <strong>劇本揭曉：{mode.scenario.revealTitle}</strong>
                  <div>{mode.scenario.revealLesson}</div>
                </div>
              )}

              <div className="ai-cards-stack" style={{ marginBottom: 14 }}>
                {review.insights.map((s, i) => <div key={i} className="ai-note">• {s}</div>)}
                {review.actions.map((s, i) => <div key={i} className="ai-note"><strong className="c-orange">建議行動：</strong>{s}</div>)}
              </div>

              <div className="llm-box">
                <div className="llm-box-head">
                  <span><Sparkles size={14} /> 進階 AI 教練深度點評（選填外部 LLM）</span>
                  <button className="btn-ghost-border" onClick={handleAskLLM} disabled={llmLoading}>
                    {llmLoading ? '分析中...' : '呼叫深度點評'}
                  </button>
                </div>
                {llmText && <div className="muted-xs" style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{llmText}</div>}
              </div>
            </>
          )}

          {drafts.map((t, idx) => (
            <div key={t.id} className="tag-editor-card">
              <div className="tag-editor-head">
                <div>
                  <strong className={t.side === 'long' ? 'c-up' : 'c-down'}>
                    {t.side === 'long' ? '買入做多' : '賣出做空'} {t.symbol}
                  </strong>
                  <span className="mono muted-xs"> · {t.entryTime} → {t.exitTime} · {t.qty} 單位</span>
                </div>
                <div className={`mono ${t.netPnl >= 0 ? 'c-up' : 'c-down'}`}>
                  <strong>{t.netPnl >= 0 ? '+' : '-'}${Math.abs(t.netPnl).toFixed(2)}</strong> ({t.rMultiple >= 0 ? '+' : ''}{(t.rMultiple || 0).toFixed(2)}R)
                </div>
              </div>

              <div className="pb-bind-row">
                <label className="t-label" style={{ margin: 0 }}>歸屬策略 (Playbook)：</label>
                <select
                  className="ctrl-select ctrl-sm"
                  value={t.playbookId || ''}
                  onChange={(e) => updateField(idx, 'playbookId', e.target.value)}
                >
                  <option value="">— 未歸類 —</option>
                  {playbooks.map((pb) => <option key={pb.id} value={pb.id}>{pb.name}</option>)}
                </select>
              </div>

              {entryGroups.map((grp) => (
                <div key={grp} className="tag-group-sec">
                  <div className="tag-grp-label">{grp}</div>
                  <div className="tag-pick-wrap">
                    {ENTRY_REASONS.filter((r) => r.group === grp).map((r) => {
                      const sel = (t.entryTags || []).includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          className={`tag-pick-btn ${r.type} ${sel ? 'selected' : ''}`}
                          onClick={() => toggleTag(idx, 'entryTags', r.id)}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="tag-group-sec">
                <div className="tag-grp-label">出場原因</div>
                <div className="tag-pick-wrap">
                  {EXIT_REASONS.map((r) => {
                    const sel = (t.exitTags || []).includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        className={`tag-pick-btn ${r.type} ${sel ? 'selected' : ''}`}
                        onClick={() => toggleTag(idx, 'exitTags', r.id)}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                className="field-dark"
                style={{ marginTop: 10 }}
                placeholder="選填復盤筆記（例如：等 5m 確認趨勢再於 1m 回踩 FVG 進場）"
                value={t.note || ''}
                onChange={(e) => updateField(idx, 'note', e.target.value)}
              />
            </div>
          ))}
        </div>

        <div className="modal-foot">
          <button className="btn-ghost-border" onClick={onClose}>略過關閉</button>
          <button className="btn-orange" onClick={() => onSave(drafts)}>儲存標籤並寫入策略日誌</button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({ open, settings, onClose, onSave }) {
  const [form, setForm] = useState(settings);
  if (!open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-box">
        <div className="modal-head">
          <h2>交易介面、擬真撮合與考核風控設定</h2>
          <button className="icon-btn" onClick={onClose} aria-label="關閉"><X size={16} /></button>
        </div>
        <div className="modal-scroll">
          <div className="ticket-row">
            <label className="t-label">漲跌視覺配色風格</label>
            <div className="seg-pills seg-full">
              <button type="button" className={`seg-pill ${form.colorMode === 'us' ? 'active' : ''}`} onClick={() => setForm({ ...form, colorMode: 'us' })}>
                美股模式（綠升紅跌）
              </button>
              <button type="button" className={`seg-pill ${form.colorMode === 'hk' ? 'active' : ''}`} onClick={() => setForm({ ...form, colorMode: 'hk' })}>
                港股傳統（紅升綠跌）
              </button>
            </div>
          </div>

          <div className="ticket-sltp" style={{ marginBottom: 12 }}>
            <div>
              <label className="t-label">模擬初始資金 (USD)</label>
              <input type="number" className="field-dark mono" step={1000} min={1000} value={form.startingEquity} onChange={(e) => setForm({ ...form, startingEquity: Number(e.target.value) || 50000 })} />
            </div>
            <div>
              <label className="t-label">自動風控風險 (%)</label>
              <input type="number" className="field-dark mono" step={0.1} min={0.1} max={5} value={form.riskPct} onChange={(e) => setForm({ ...form, riskPct: Number(e.target.value) || 0.5 })} />
            </div>
          </div>

          <hr className="soft-hr" />
          <div className="settings-section-title"><ShieldAlert size={13} /> 實盤撮合與 Prop Firm 考核參數</div>

          <label className="check-label">
            <input type="checkbox" checked={form.realisticExecution !== false} onChange={(e) => setForm({ ...form, realisticExecution: e.target.checked })} />
            開啟擬真撮合（市價買賣含 1 Tick 點差 ＋ 止損滑價）
          </label>
          <label className="check-label">
            <input type="checkbox" checked={form.tradeThroughLimit !== false} onChange={(e) => setForm({ ...form, tradeThroughLimit: e.target.checked })} />
            FIFO 限價單須「穿價 1 Tick」成交（避免 FVG 觸價假勝率）
          </label>

          <div className="ticket-sltp" style={{ marginBottom: 10 }}>
            <div>
              <label className="t-label">止損滑價 (Ticks)</label>
              <input type="number" className="field-dark mono" min={0} max={5} value={form.slippageTicks ?? 1} onChange={(e) => setForm({ ...form, slippageTicks: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div>
              <label className="t-label">50K 日虧損鎖倉 (USD)</label>
              <input type="number" className="field-dark mono" step={100} min={200} value={form.dailyLossLimit ?? 1000} onChange={(e) => setForm({ ...form, dailyLossLimit: Number(e.target.value) || 1000 })} />
            </div>
          </div>

          <label className="check-label">
            <input type="checkbox" checked={form.autoTagOnClose !== false} onChange={(e) => setForm({ ...form, autoTagOnClose: e.target.checked })} />
            每次平倉後立即彈出「AI 進出理由標籤」復盤視窗
          </label>

          <hr className="soft-hr" />
          <p className="muted-xs" style={{ marginBottom: 8 }}>選填：接入 OpenAI 相容 API 啟用自由問答 AI 教練（僅存於本地瀏覽器）。</p>
          <div className="ticket-row">
            <label className="t-label">LLM API Endpoint</label>
            <input type="url" className="field-dark mono" placeholder="https://api.openai.com/v1/chat/completions" value={form.apiEndpoint || ''} onChange={(e) => setForm({ ...form, apiEndpoint: e.target.value })} />
          </div>
          <div className="ticket-row">
            <label className="t-label">API Key</label>
            <input type="password" className="field-dark mono" placeholder="sk-..." value={form.apiKey || ''} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} />
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn-ghost-border" onClick={onClose}>取消</button>
          <button className="btn-orange" onClick={() => onSave(form)}>儲存設定</button>
        </div>
      </div>
    </div>
  );
}
