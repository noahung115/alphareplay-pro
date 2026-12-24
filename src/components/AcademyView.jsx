import { useMemo, useState } from 'react';
import {
  PlayCircle,
  BookMarked,
  Calculator,
  CheckCircle2,
  ArrowRight,
  Search,
  Clock,
  Video,
  AlertTriangle,
} from 'lucide-react';
import { COURSE_TRACKS, STRATEGY_GLOSSARY, getLessonDiagramSVG } from '../data/curriculum';

function toEmbed(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  if (yt) return { kind: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}` };
  if (/\.(mp4|webm|mov)(\?.*)?$/i.test(url)) return { kind: 'video', src: url };
  return null;
}

export default function AcademyView({
  quizzes,
  onPassQuiz,
  videoUrls,
  onSaveVideoUrl,
  onPracticeLesson,
  onToast,
}) {
  const [subTab, setSubTab] = useState('courses'); // 'courses' | 'glossary' | 'tools'
  const [selectedLessonId, setSelectedLessonId] = useState(COURSE_TRACKS[0].lessons[0].id);
  const [urlDraft, setUrlDraft] = useState(() => videoUrls[COURSE_TRACKS[0].lessons[0].id] || '');
  const [quizSelection, setQuizSelection] = useState({});
  const [creatorMode, setCreatorMode] = useState(false);

  // Glossary filters
  const [glossarySchool, setGlossarySchool] = useState('all');
  const [glossaryQuery, setGlossaryQuery] = useState('');

  // MES Position Size Calculator state
  const [calcEquity, setCalcEquity] = useState(50000);
  const [calcRiskPct, setCalcRiskPct] = useState(0.5);
  const [calcStopPts, setCalcStopPts] = useState(4);
  const [calcTargetR, setCalcTargetR] = useState(2);
  const [calcInstrument, setCalcInstrument] = useState('MES'); // MES | MNQ | ES
  const [dstMode, setDstMode] = useState('summer'); // summer (EDT) | winter (EST)

  const totalLessons = COURSE_TRACKS.reduce((s, t) => s + t.lessons.length, 0);
  const passedCount = Object.values(quizzes || {}).filter((q) => q.passed).length;

  const currentPair = useMemo(() => {
    for (const track of COURSE_TRACKS) {
      const lesson = track.lessons.find((l) => l.id === selectedLessonId);
      if (lesson) return { track, lesson };
    }
    return { track: COURSE_TRACKS[0], lesson: COURSE_TRACKS[0].lessons[0] };
  }, [selectedLessonId]);

  const selectLesson = (lid) => {
    setSelectedLessonId(lid);
    setUrlDraft(videoUrls[lid] || '');
  };

  const filteredGlossary = useMemo(() => {
    return STRATEGY_GLOSSARY.filter((item) => {
      if (glossarySchool !== 'all' && item.school !== glossarySchool) return false;
      if (!glossaryQuery.trim()) return true;
      const q = glossaryQuery.toLowerCase();
      return (
        item.term.toLowerCase().includes(q) ||
        item.zh.toLowerCase().includes(q) ||
        item.what.toLowerCase().includes(q)
      );
    });
  }, [glossarySchool, glossaryQuery]);

  // Calculator math
  const ptVal = calcInstrument === 'MES' ? 5 : calcInstrument === 'MNQ' ? 2 : 50;
  const feeRT = calcInstrument === 'ES' ? 4.5 : 1.24;
  const maxRiskUsd = (Number(calcEquity) || 0) * ((Number(calcRiskPct) || 0) / 100);
  const perContractRisk = Math.max(0.25, Number(calcStopPts) || 1) * ptVal;
  const recommendedContracts = Math.max(0, Math.floor(maxRiskUsd / perContractRisk));
  const actualRiskUsd = recommendedContracts * perContractRisk;
  const estRewardUsd = actualRiskUsd * (Number(calcTargetR) || 2);
  const estFees = recommendedContracts * feeRT;

  const killZones = [
    { name: 'Asian Range 亞洲盤', et: '20:00 – 00:00', summer: '08:00 – 12:00 HKT', winter: '09:00 – 13:00 HKT', note: '建立隔夜區間高低點（隔夜流動性）' },
    { name: 'London Kill Zone 倫敦開盤', et: '02:00 – 05:00', summer: '14:00 – 17:00 HKT', winter: '15:00 – 18:00 HKT', note: '歐洲機構進場，常掃亞洲盤高/低（Judas Swing）' },
    { name: 'NY AM Kill Zone 紐約早盤', et: '07:00 – 10:00', summer: '19:00 – 22:00 HKT', winter: '20:00 – 23:00 HKT', note: '08:30 經濟數據 + 09:30 美股開盤主戰場', hot: true },
    { name: 'NY Silver Bullet 銀彈窗口', et: '10:00 – 11:00', summer: '22:00 – 23:00 HKT', winter: '23:00 – 00:00 HKT', note: '香港打工仔最強黃金 1 小時！專捉 FVG 5–10 點 MES', hot: true },
    { name: 'London Close KZ 倫敦收盤', et: '10:00 – 12:00', summer: '22:00 – 00:00 HKT', winter: '23:00 – 01:00 HKT', note: '歐盤平倉常見早盤趨勢減速或反轉' },
  ];

  const { track, lesson } = currentPair;
  const savedVideo = videoUrls[lesson.id] || '';
  const embed = toEmbed(savedVideo);
  const pickedOption = quizSelection[lesson.id];

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1>教學區 · Al Brooks × ICT 實戰學院</h1>
          <p className="muted-text">免費結構化影片課程、雙流派速查字典，以及香港交易者專屬 MES 風控與 Kill Zone 工具。</p>
        </div>
        <div className="subtab-bar">
          <button className={`subtab-btn ${subTab === 'courses' ? 'active' : ''}`} onClick={() => setSubTab('courses')}>
            <PlayCircle size={15} /> 免費影片課程 ({passedCount}/{totalLessons})
          </button>
          <button className={`subtab-btn ${subTab === 'glossary' ? 'active' : ''}`} onClick={() => setSubTab('glossary')}>
            <BookMarked size={15} /> 雙流派實戰字典
          </button>
          <button className={`subtab-btn ${subTab === 'tools' ? 'active' : ''}`} onClick={() => setSubTab('tools')}>
            <Calculator size={15} /> MES 風控與時區工具
          </button>
        </div>
      </div>

      {/* TAB 1: COURSES */}
      {subTab === 'courses' && (
        <div className="academy-grid">
          <aside className="academy-sidebar">
            {COURSE_TRACKS.map((tr) => (
              <div key={tr.id} className="track-block">
                <div className="track-eyebrow" style={{ color: tr.accent }}>{tr.code}</div>
                <div className="track-heading">{tr.title}</div>
                <div className="track-lessons">
                  {tr.lessons.map((l) => {
                    const done = quizzes[l.id]?.passed;
                    return (
                      <button
                        key={l.id}
                        className={`lesson-btn ${l.id === lesson.id ? 'active' : ''}`}
                        onClick={() => selectLesson(l.id)}
                      >
                        <span className="lesson-btn-title">{l.title}</span>
                        <span className={`lesson-status-dot ${done ? 'done' : ''}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </aside>

          <article className="lesson-stage">
            <div className="lesson-top-bar">
              <div className="lesson-badges">
                <span className="tag-pill" style={{ color: track.accent, borderColor: `${track.accent}55`, background: `${track.accent}18` }}>
                  {track.code}
                </span>
                <span className="tag-pill">{lesson.level}</span>
                <span className="tag-pill mono">建議片長 {lesson.duration}</span>
              </div>
              <div className="inline-actions">
                <button
                  type="button"
                  className="btn-ghost-border"
                  style={{ opacity: creatorMode ? 1 : 0.55 }}
                  onClick={() => setCreatorMode((v) => !v)}
                  title="創作者工具：綁定課程影片與查看拍攝腳本"
                >
                  <Video size={13} /> {creatorMode ? '隱藏影片設定' : '綁定影片'}
                </button>
                <button className="btn-orange" onClick={() => onPracticeLesson(lesson)}>
                  載入此課模擬實戰 <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <h2 className="lesson-h2">{lesson.title}</h2>
            <p className="lesson-lead">{lesson.summary}</p>

            {/* Vector Schematic Diagram */}
            <div
              className="diagram-frame"
              dangerouslySetInnerHTML={{ __html: getLessonDiagramSVG(lesson.diagramType) }}
            />

            {/* Clean Video Player (Creator editing tools hidden unless toggled!) */}
            {(embed || creatorMode) && (
              <div className="video-card">
                {embed && (
                  embed.kind === 'iframe' ? (
                    <iframe className="video-frame" src={embed.src} allowFullScreen title={lesson.title} />
                  ) : (
                    <video className="video-frame" src={embed.src} controls />
                  )
                )}

                {creatorMode && (
                  <>
                    <div className="video-card-head" style={{ marginTop: embed ? 10 : 0 }}>
                      <strong><Video size={15} /> 創作者影片管理 &amp; 拍攝分鏡大綱</strong>
                      <span className="muted-xs">貼上 YouTube / MP4 網址即時內嵌</span>
                    </div>
                    <div className="video-input-row">
                      <input
                        type="url"
                        className="field-dark"
                        placeholder="貼上 YouTube 連結（如 https://youtu.be/...）或 MP4 網址"
                        value={urlDraft}
                        onChange={(e) => setUrlDraft(e.target.value)}
                      />
                      <button
                        className="btn-ghost-border"
                        onClick={() => {
                          onSaveVideoUrl(lesson.id, urlDraft.trim());
                          onToast(urlDraft.trim() ? '已綁定課程影片！' : '已清除影片連結', 'success');
                        }}
                      >
                        儲存影片
                      </button>
                    </div>
                    <details className="script-drawer">
                      <summary>展開本集拍攝腳本大綱（共 {lesson.videoScript.length} 段）</summary>
                      <ul>
                        {lesson.videoScript.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </details>
                  </>
                )}
              </div>
            )}

            {lesson.sections.map((sec, idx) => (
              <div key={idx} className="lesson-sec">
                <h3>{sec.heading}</h3>
                <ul>
                  {sec.bullets.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
              </div>
            ))}

            <div className="pitfall-panel">
              <h4><AlertTriangle size={15} /> 新手常見死穴 / 避坑指南</h4>
              <ul>
                {lesson.pitfalls.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>

            <div className="quiz-card">
              <div className="quiz-head">
                <h4>隨堂觀念驗證測驗</h4>
                {quizzes[lesson.id]?.passed && (
                  <span className="tag-pill tag-good"><CheckCircle2 size={12} /> 已通過</span>
                )}
              </div>
              <p className="quiz-question">{lesson.quiz.question}</p>
              <div className="quiz-list">
                {lesson.quiz.options.map((opt, idx) => {
                  const isPicked = pickedOption === idx;
                  const isRight = idx === lesson.quiz.answer;
                  let cls = 'quiz-choice';
                  if (pickedOption !== undefined) {
                    if (isRight) cls += ' is-correct';
                    else if (isPicked) cls += ' is-wrong';
                  }
                  return (
                    <button
                      key={idx}
                      className={cls}
                      onClick={() => {
                        setQuizSelection((prev) => ({ ...prev, [lesson.id]: idx }));
                        if (idx === lesson.quiz.answer) {
                          onPassQuiz(lesson.id);
                          onToast('答對了！已記錄課程通關進度');
                        }
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {pickedOption !== undefined && (
                <div className="quiz-explain">
                  <strong className={pickedOption === lesson.quiz.answer ? 'c-up' : 'c-down'}>
                    {pickedOption === lesson.quiz.answer ? '答對了！' : '再複習一下：'}
                  </strong>{' '}
                  {lesson.quiz.explanation}
                </div>
              )}
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: GLOSSARY DICTIONARY */}
      {subTab === 'glossary' && (
        <div className="glossary-wrap">
          <div className="filter-toolbar">
            <div className="seg-pills">
              {[
                ['all', '全部術語'],
                ['Al Brooks', 'Al Brooks 價格行為'],
                ['ICT', 'ICT 聰明錢'],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  className={`seg-pill ${glossarySchool === val ? 'active' : ''}`}
                  onClick={() => setGlossarySchool(val)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="search-input-wrap">
              <Search size={14} />
              <input
                type="text"
                placeholder="搜尋關鍵字，例如 FVG、H2、MTR、Silver Bullet..."
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="glossary-grid">
            {filteredGlossary.map((g) => (
              <div key={g.term} className="glossary-card">
                <div className="gloss-top">
                  <span className={`tag-pill ${g.school === 'ICT' ? 'tag-orange' : 'tag-good'}`}>{g.school}</span>
                  <span className="tag-pill">{g.difficulty}</span>
                </div>
                <h3>{g.term}</h3>
                <div className="gloss-zh">{g.zh}</div>
                <p className="gloss-what">{g.what}</p>
                <div className="gloss-rules">
                  <div><strong className="c-up">進場扳機：</strong>{g.trigger}</div>
                  <div><strong className="c-down">無效條件：</strong>{g.invalid}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MES POSITION CALCULATOR & HK KILL ZONE TABLE */}
      {subTab === 'tools' && (
        <div className="tools-grid">
          <div className="panel-box">
            <div className="panel-box-head">
              <h3><Calculator size={16} /> MES / MNQ / ES 科學風控倉位計算機</h3>
              <span className="tag-pill tag-orange">實盤必備</span>
            </div>
            <div className="calc-form">
              <div>
                <label className="t-label">期貨品種</label>
                <div className="seg-pills seg-full">
                  {['MES', 'MNQ', 'ES'].map((sym) => (
                    <button key={sym} className={`seg-pill ${calcInstrument === sym ? 'active' : ''}`} onClick={() => setCalcInstrument(sym)}>
                      {sym} (${sym === 'MES' ? 5 : sym === 'MNQ' ? 2 : 50}/pt)
                    </button>
                  ))}
                </div>
              </div>
              <div className="calc-2col">
                <div>
                  <label className="t-label">帳戶總本金 (USD)</label>
                  <input type="number" className="field-dark mono" value={calcEquity} onChange={(e) => setCalcEquity(e.target.value)} />
                </div>
                <div>
                  <label className="t-label">單筆最大風險 (%)</label>
                  <input type="number" className="field-dark mono" step="0.1" value={calcRiskPct} onChange={(e) => setCalcRiskPct(e.target.value)} />
                </div>
              </div>
              <div className="calc-2col">
                <div>
                  <label className="t-label">止損距離 (點數)</label>
                  <input type="number" className="field-dark mono" step="0.25" value={calcStopPts} onChange={(e) => setCalcStopPts(e.target.value)} />
                </div>
                <div>
                  <label className="t-label">目標盈虧比 (R)</label>
                  <input type="number" className="field-dark mono" step="0.5" value={calcTargetR} onChange={(e) => setCalcTargetR(e.target.value)} />
                </div>
              </div>

              <div className="calc-results mono">
                <div className="calc-res-big">
                  <span>建議安全下單口數</span>
                  <strong className="c-orange">{recommendedContracts} 口 {calcInstrument}</strong>
                </div>
                <div className="calc-res-grid">
                  <div><span>單筆最大允許虧損</span><b>${maxRiskUsd.toFixed(2)}</b></div>
                  <div><span>實際風險 (1R)</span><b className="c-down">-${actualRiskUsd.toFixed(2)}</b></div>
                  <div><span>目標回報 ({calcTargetR}R)</span><b className="c-up">+${estRewardUsd.toFixed(2)}</b></div>
                  <div><span>預估雙邊手續費</span><b>${estFees.toFixed(2)}</b></div>
                </div>
              </div>
            </div>
          </div>

          <div className="panel-box">
            <div className="panel-box-head">
              <h3><Clock size={16} /> 香港時間 ↔ 美東 ICT Kill Zones 對照</h3>
              <div className="seg-pills">
                <button className={`seg-pill ${dstMode === 'summer' ? 'active' : ''}`} onClick={() => setDstMode('summer')}>夏令 (3–11月)</button>
                <button className={`seg-pill ${dstMode === 'winter' ? 'active' : ''}`} onClick={() => setDstMode('winter')}>冬令 (11–3月)</button>
              </div>
            </div>
            <div className="kz-table-list">
              {killZones.map((k) => (
                <div key={k.name} className={`kz-row-card ${k.hot ? 'is-hot' : ''}`}>
                  <div className="kz-row-top">
                    <strong>{k.name}</strong>
                    <span className="mono c-orange">{dstMode === 'summer' ? k.summer : k.winter}</span>
                  </div>
                  <div className="kz-row-sub">
                    <span className="mono muted-xs">美東 {k.et} ET</span>
                    <span className="muted-xs">{k.note}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
