// Complete curriculum, Playbook templates, Al Brooks vs ICT dictionary, and Entry/Exit reason tags.

export const ENTRY_REASONS = [
  { id: 'ab_h2', label: 'H1/H2 多頭二次回調', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'long' },
  { id: 'ab_l2', label: 'L1/L2 空頭二次回調', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'short' },
  { id: 'ab_bo', label: '強勢突破跟隨 (BO)', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'both' },
  { id: 'ab_wedge', label: '楔形三推反轉 (Wedge)', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'both' },
  { id: 'ab_mtr', label: '主要趨勢反轉 (MTR)', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'both' },
  { id: 'ab_fbo', label: '區間假突破反向 (FBO)', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'both' },
  { id: 'ab_ema20', label: '20 EMA / VWAP 支撐阻力', group: 'Al Brooks 價格行為', type: 'strategy', bias: 'both' },
  { id: 'ict_sb', label: 'Silver Bullet (10–11 ET)', group: 'ICT 聰明錢概念', type: 'strategy', bias: 'both' },
  { id: 'ict_sweep', label: '掃流動性 + MSS 轉換', group: 'ICT 聰明錢概念', type: 'strategy', bias: 'both' },
  { id: 'ict_fvg', label: 'FVG 公允價值缺口回補', group: 'ICT 聰明錢概念', type: 'strategy', bias: 'both' },
  { id: 'ict_ob', label: 'Order Block 訂單塊回測', group: 'ICT 聰明錢概念', type: 'strategy', bias: 'both' },
  { id: 'ict_ote', label: 'OTE 0.62–0.79 折價/溢價區', group: 'ICT 聰明錢概念', type: 'strategy', bias: 'both' },
  { id: 'emo_fomo', label: 'FOMO 追高 / 殺低', group: '情緒與紀律失誤', type: 'mistake', bias: 'both' },
  { id: 'emo_revenge', label: '報復性追單', group: '情緒與紀律失誤', type: 'mistake', bias: 'both' },
  { id: 'emo_noplan', label: '無明確計劃 / 手癢亂入', group: '情緒與紀律失誤', type: 'mistake', bias: 'both' },
  { id: 'emo_catch', label: '逆勢摸頂 / 強趨勢抄底', group: '情緒與紀律失誤', type: 'mistake', bias: 'both' },
];

export const EXIT_REASONS = [
  { id: 'ex_2r', label: '達標預設 2R+ 止盈', type: 'good' },
  { id: 'ex_mm', label: 'Measured Move 等距目標', type: 'good' },
  { id: 'ex_liq', label: '觸及目標流動性 (BSL/SSL)', type: 'good' },
  { id: 'ex_trail', label: '保本 / 移動止損鎖利', type: 'good' },
  { id: 'ex_sig', label: '出現對手盤強訊號離場', type: 'good' },
  { id: 'ex_sl', label: '嚴守固定止損出場', type: 'good' },
  { id: 'ex_eod', label: '測驗時限結束平倉', type: 'neutral' },
  { id: 'ex_fear', label: '提早恐慌平倉（未達目標）', type: 'mistake' },
  { id: 'ex_move_sl', label: '手動拉寬止損 / 扛單', type: 'mistake' },
  { id: 'ex_greed', label: '貪心未止盈導致回吐', type: 'mistake' },
];

export const DEFAULT_PLAYBOOKS = [
  {
    id: 'pb-ict-sb',
    name: 'ICT NY Silver Bullet（10–11 ET）',
    school: 'ICT',
    market: 'MES / MNQ',
    timeframe: '1m / 5m',
    targetRR: '1 : 2.0R',
    scenarioId: 'ict_silver_bullet',
    matchEntryTags: ['ict_sb', 'ict_fvg', 'ict_sweep'],
    summary: '專攻香港晚間 22:00–23:00（夏令）/ 23:00–00:00（冬令），捕捉掃流動性後的位移 FVG 進場。',
    entryRules: [
      '必須處於美東 10:00–11:00 AM Silver Bullet 時間窗口內',
      '價格先掃掉早盤高點（BSL）或低點（SSL）形成誘多/誘空',
      '出現大實體強勢位移（Displacement）並突破結構（MSS）',
      '限價掛單於 FVG 缺口上緣/中點回補進場',
    ],
    exitRules: [
      '止損固定放於掃蕩極值（Sweep Wick）之外',
      '止盈目標鎖定對側流動性池或固定 2R，盈利達 1R 後可推至保本',
    ],
    avoidRules: [
      '窗口外不勉強開單；無位移的慢吞吞盤整直接略過',
    ],
  },
  {
    id: 'pb-ab-h2l2',
    name: 'Al Brooks H2 / L2 20EMA 順勢回調',
    school: 'Al Brooks',
    market: 'MES / ES / SPY',
    timeframe: '1m / 5m',
    targetRR: '1 : 2.0R',
    scenarioId: 'trend_open_bull',
    matchEntryTags: ['ab_h2', 'ab_l2', 'ab_ema20', 'ab_bo'],
    summary: '確認 Always-In 明確趨勢後，耐心等待回調至 20 EMA 附近的第二次確認訊號（H2/L2）順勢扣扳機。',
    entryRules: [
      '確認市場處於 Breakout 或 Tight/Broad Channel（Always-In 方向清晰）',
      '回調碰觸或接近 20 EMA，沒有連續大實體反向趨勢 K 線破壞結構',
      '完成兩段式小回調（雙底牛旗 H2 或雙頂熊旗 L2）',
      '出現收盤靠近極值的優質 Signal Bar 時進場',
    ],
    exitRules: [
      '止損放於 Signal Bar 或回調波段低點之外',
      '第一目標 1:2R 或等距 Measured Move（AB=CD）',
    ],
    avoidRules: [
      '在鐵絲網窄幅震盪區（Barbwire）中間 50% 禁止追單',
    ],
  },
  {
    id: 'pb-ab-wedge',
    name: '楔形三推頂 / 底 + MTR 主要趨勢反轉',
    school: 'Al Brooks',
    market: 'MES / MNQ',
    timeframe: '5m / 1m',
    targetRR: '1 : 2.5R',
    scenarioId: 'ab_wedge_reversal',
    matchEntryTags: ['ab_wedge', 'ab_mtr', 'ab_fbo'],
    summary: '不盲目摸頂抄底！等趨勢線被有效突破、加上三推竭盡與二次測試（HH/LH MTR），以 40% 勝率博取 2.5R+ 波段。',
    entryRules: [
      '先出現有效跌破/突破原趨勢線並靠近或穿過 20 EMA',
      '價格再度衝高/探底形成明顯三推楔形（Push 1 → 2 → 3），實體遞減、影線變長',
      '出現清晰反轉吞沒或強勢趨勢訊號 K 線',
    ],
    exitRules: [
      '止損放於第三推高/低點之外 2 Ticks',
      '持倉博弈至少 2.5R 波段目標，避免賺 0.5R 就恐慌離場',
    ],
    avoidRules: [
      '強勢無回調的陡峭突破期嚴禁猜三推反轉',
    ],
  },
  {
    id: 'pb-ict-cpi',
    name: '開盤 / 數據掃流動性 V 轉（Judas Swing）',
    school: 'ICT × Al Brooks',
    market: 'MES / MNQ / NVDA',
    timeframe: '1m',
    targetRR: '1 : 2.2R',
    scenarioId: 'cpi_sweep_reversal',
    matchEntryTags: ['ict_sweep', 'ict_ote', 'ict_ob'],
    summary: '針對 08:30 經濟數據或 09:30 美股開盤常見的假摔洗盤，等 SSL 被掃且強陽線位移確認後，在 OTE 折價區進場。',
    entryRules: [
      '事前標記清楚的等低（EQL / SSL）或等高（EQH / BSL）流動性位置',
      '開盤急衝刺穿前低後迅速收回（長下影線＋大陽線位移）',
      '價格回踩 0.62–0.79 OTE 折價區或看漲 Order Block / FVG',
    ],
    exitRules: [
      '止損放於急殺插針最低點之下',
      '止盈對準前盤整區間高點（BSL）或 2.2R',
    ],
    avoidRules: [
      '未出現強勢反向收盤前絕不直接接飛刀',
    ],
  },
];

export const STRATEGY_GLOSSARY = [
  {
    term: 'Always-In Long / Short',
    zh: '永遠在場方向',
    school: 'Al Brooks',
    difficulty: '核心',
    what: '隨時問自己：「如果現在強制持倉，做多還是做空比較安心？」用於快速分辨趨勢主導權。',
    trigger: '連續 2 根以上大實體同色趨勢 K 線突破前區間並收在極值附近。',
    invalid: '出現大型雙向影線重疊（十字星連發），代表進入 Trading Range。',
  },
  {
    term: 'High 2 (H2) / Low 2 (L2)',
    zh: '二次回調進場訊號',
    school: 'Al Brooks',
    difficulty: '核心',
    what: '多頭回調中第二次突破前一根 K 線高點（雙底牛旗）；L2 為空頭鏡像（雙頂熊旗）。',
    trigger: '在 20 EMA 附近完成兩段式回調，且出現實體飽滿的同向 Signal Bar。',
    invalid: '回調深度過大、出現 3–4 根強反向大實體 K 線擊穿 20 EMA。',
  },
  {
    term: 'Wedge & MTR',
    zh: '楔形三推與主要趨勢反轉',
    school: 'Al Brooks',
    difficulty: '進階',
    what: '三次同向推升動能遞減，配合破趨勢線與二次測試（HH/LH MTR），40% 勝率博 2R+ 波段。',
    trigger: '破趨勢線 → 二次衝高無力（或三推楔形）→ 強反轉訊號 K 線收盤。',
    invalid: '原趨勢通道過於緊密陡峭，缺乏反向動能突破趨勢線。',
  },
  {
    term: '80% Trading Range Rule',
    zh: '區間 80% 突破失敗鐵律',
    school: 'Al Brooks',
    difficulty: '核心',
    what: '在橫盤區間（TR）中，約 80% 看似強勢的邊緣突破最終會拉回區間內。',
    trigger: '只在上下邊緣等假突破失敗（FBO）後反向操作，快進快出（Scalp）。',
    invalid: '出現連續兩根大實體趨勢 K 線收盤遠離區間外，代表真突破成立。',
  },
  {
    term: 'BSL / SSL Liquidity Sweep',
    zh: '買方 / 賣方流動性獵殺',
    school: 'ICT',
    difficulty: '核心',
    what: '大機構把價格推破前高（BSL 放空止損區）或前低（SSL 做多止損區）以吸納足夠對手盤流動性。',
    trigger: '價格刺穿等高/等低（EQH/EQL）後迅速收回並爆出反向大實體位移。',
    invalid: '突破前高/前低後繼續穩步推升無回吐，代表真突破而非 Sweep。',
  },
  {
    term: 'Fair Value Gap (FVG)',
    zh: '公允價值缺口（價格失衡）',
    school: 'ICT',
    difficulty: '核心',
    what: '連續三根 K 線中第 1 根與第 3 根影線未重疊的失衡區域（看漲：K1高 < K3低；看空：K1低 > K3高）。',
    trigger: '由 Sweep + Displacement 產生的 FVG，在價格回抽填補缺口時限價進場。',
    invalid: '整根 K 線實體強勢收穿 FVG 另一側（Inversion FVG）。',
  },
  {
    term: 'Market Structure Shift (MSS)',
    zh: '市場結構轉換',
    school: 'ICT',
    difficulty: '核心',
    what: '掃完流動性後，伴隨強勁位移（Displacement）收盤跌破/突破最近一個短期擺動點，正式確認方向切換。',
    trigger: '實體收盤明確越過短期 Swing High/Low（不只是插針影線）。',
    invalid: '僅影線刺破且無伴隨 FVG 位移，容易是假結構轉換。',
  },
  {
    term: 'Silver Bullet (10–11 ET)',
    zh: '銀彈黃金一小時模型',
    school: 'ICT',
    difficulty: '實戰',
    what: '美東 10:00–11:00 AM（香港夏令 22:00–23:00 / 冬令 23:00–00:00）高確定性 FVG 交易窗口。',
    trigger: '窗口內辨認明確 Draw on Liquidity，等待新生成 FVG 回測進場，目標 5–10 點 MES。',
    invalid: '超過 11:00 ET 未觸發即撤單收工，絕不戀戰。',
  },
  {
    term: 'OTE (0.62–0.79) & Discount',
    zh: '最佳進場區與折價/溢價',
    school: 'ICT',
    difficulty: '進階',
    what: '50% 以下為折價區（Discount 只找做多），50% 以上為溢價區（Premium 只找做空）；0.62–0.79（中點 0.705）為機構 OTE 黃金位。',
    trigger: 'OTE 區間同時疊加 FVG 與 Order Block（三重共振 A+ 單）。',
    invalid: '在 Premium 高位（75% 以上）盲目追多或 Discount 低位追空。',
  },
];

export const COURSE_TRACKS = [
  {
    id: 'foundation',
    code: 'TRACK 01',
    title: 'MES 期貨與日內風控基礎',
    subtitle: '合約規格、美東時區與資金存活數學',
    accent: '#2997FF',
    lessons: [
      {
        id: 'mes-basics',
        title: '1.1 認識 MES 微型標普期貨：點數、Tick 與保證金',
        duration: '08:30',
        level: '入門',
        scenarioId: 'trend_open_bull',
        overlays: { ema20: true, vwap: true, fvg: false, liquidity: false, barCount: false },
        diagramType: 'mes_math',
        summary: 'MES（Micro E-mini S&P 500）是全球流動性最高、最適合小資與新手訓練的指數期貨，規模剛好是標準 ES 的 1/10。',
        sections: [
          {
            heading: 'CME MES 核心合約規格',
            bullets: [
              '合約乘數：$5 USD × 標普 500 指數點數（ES 為 $50/點）',
              '最小跳動單位（Tick）：0.25 點 = $1.25 USD（1 大點 = 4 Ticks = $5 USD）',
              '近 23 小時交易（美東時間週日 18:00 至週五 17:00，每日 17:00–18:00 休市）',
              '日內保證金參考：部分券商低至 $50/口；雙邊手續費約 $1.00–$1.60 USD（本模擬盤預設 $1.24）',
            ],
          },
          {
            heading: '為何比短炒美股個股更適合 Daytrade？',
            bullets: [
              '不受美國 $25,000 PDT 當沖次數限制，小資金也能合法每日練習實戰',
              '買賣盤厚度極高，點差長期維持 1 Tick（0.25 點），幾乎零滑價',
              '無需每天花 2 小時選股，專心把標普 500 的價格行為與流動性練到極致',
            ],
          },
        ],
        pitfalls: [
          '切勿因日內保證金只要 $50 就重倉開 10 口 MES——標普急殺 20 點等於瞬間虧損 $1,000 USD。',
          '過度高頻剝頭皮只賺 1–2 Tick 時，雙邊手續費會吞掉超過一半利潤。',
        ],
        videoScript: [
          '【0:00–0:45 鉤子】用 $500 港幣等值保證金就能練美股大盤？點解 90% 新手依然爆倉？',
          '【0:45–3:00 合約拆解】對比 1 口 MES ($5/pt) vs ES ($50/pt) vs SPY，白板算清 1R 風險。',
          '【3:00–6:00 機構級盤口演練】打開 AlphaReplay 模擬終端示範關鍵價位掛限價單 + 4 點 SL / 8 點 TP。',
          '【6:00–8:30 課後任務】挑戰 10 分鐘盲測，先做到「不亂改止損」再談賺大錢。',
        ],
        quiz: {
          question: '做多 2 口 MES（進場 6000.00），止損設在 5996.00，觸發止損時（未計手續費）虧損多少？',
          options: ['$20 USD', '$40 USD', '$80 USD', '$400 USD'],
          answer: 1,
          explanation: '下跌 4.00 點 × $5/點 = $20/口；2 口合計虧損 $40 USD（若加雙邊手續費 $1.24×2，淨虧 $42.48 USD）。',
        },
      },
      {
        id: 'risk-expectancy',
        title: '1.2 1% 風控法則、R 倍數與期望值數學',
        duration: '09:15',
        level: '入門',
        scenarioId: 'range_barbwire',
        overlays: { ema20: true, vwap: true, fvg: false, liquidity: true, barCount: false },
        diagramType: 'expectancy',
        summary: '頂尖交易者不是每單都贏，而是靠正期望值公式：勝率 40% 配 1:2.5 盈虧比，長期依然穩定翻倍。',
        sections: [
          {
            heading: '期望值（Expectancy）核心公式',
            bullets: [
              '期望值 E = (勝率 × 平均獲利 R) − (敗率 × 平均虧損 R)',
              '高勝率剝頭皮：勝率 65%、1R 賺 / 1R 虧 → E = +0.30R / 筆',
              '波段 / ICT 模型：勝率 42%、2.2R 賺 / 1R 虧 → E = +0.344R / 筆',
              '只要嚴守單筆 0.5%–1% 固定風險，50–100 筆後大數優勢就會浮現',
            ],
          },
          {
            heading: '香港交易者必備：夏令 vs 冬令美東時間',
            bullets: [
              '夏令（EDT，3–11 月）：美股開盤 21:30 HKT｜Silver Bullet 22:00–23:00 HKT',
              '冬令（EST，11–3 月）：美股開盤 22:30 HKT｜Silver Bullet 23:00–00:00 HKT',
              '香港上班族收工食完飯剛好吃到美盤最具流動性的黃金 90 分鐘！',
            ],
          },
        ],
        pitfalls: [
          '連輸 2 單後情緒上頭把口數翻倍（馬丁凹單），遇一次單邊趨勢日直接清零。',
          '夏/冬令切換當週未確認 New York (ET) 時間，導致 Kill Zone 全部錯位 1 小時。',
        ],
        videoScript: [
          '【0:00–1:00 反常識開場】勝率只有 40% 都可以穩定賺錢？拆解賭場級別的期望值公式。',
          '【1:00–4:30 自動風控示範】示範用 $50,000 模擬倉按 0.5% 風控自動計算下單口數。',
          '【4:30–7:00 香港時間攻略】直接對照夏令 21:30 / 冬令 22:30 交易節奏。',
          '【7:00–9:15 實戰任務】到模擬盤連跑 2 場測驗，嚴守 1:2R 不手動拉寬止損。',
        ],
        quiz: {
          question: '某策略勝率 45%，平均盈利 2R，平均虧損 1R，它的每筆交易期望值是多少？',
          options: ['+0.15R', '+0.35R', '+0.55R', '-0.10R'],
          answer: 1,
          explanation: 'E = (0.45 × 2) − (0.55 × 1) = 0.90 − 0.55 = +0.35R。',
        },
      },
    ],
  },
  {
    id: 'al-brooks',
    code: 'TRACK 02',
    title: 'Al Brooks 價格行為學（Price Action）',
    subtitle: '以 20 EMA 與裸 K 讀懂買賣雙方當下壓力',
    accent: '#00C076',
    lessons: [
      {
        id: 'ab-market-cycle',
        title: '2.1 市場循環四階段與 Always-In 方向判斷',
        duration: '11:40',
        level: '核心',
        scenarioId: 'trend_open_bull',
        overlays: { ema20: true, vwap: false, fvg: false, liquidity: false, barCount: true },
        diagramType: 'ab_cycle',
        summary: '市場只在四個階段循環：突破（Breakout）→ 窄通道（Tight Channel）→ 寬通道（Broad Channel）→ 交易區間（Trading Range）。',
        sections: [
          {
            heading: '四階段對應打法',
            bullets: [
              '1. 突破期（Breakout）：大實體、少重疊、收盤靠近極值 → 只順勢追隨，嚴禁逆勢！',
              '2. 窄通道（Tight Channel）：回調僅 1–3 根小 K 線、幾乎不破 20 EMA → 順勢逢低做多/逢高做空。',
              '3. 寬通道（Broad Channel）：回調變深但高/低點持續推移 → 順勢為主，適時在極值鎖利。',
              '4. 交易區間（Trading Range）：80% 突破失敗 → 高賣低買、快進快出（Scalp）。',
            ],
          },
          {
            heading: 'Always-In 實戰心法',
            bullets: [
              '在清晰 Always-In Long 時，空頭第一次下跌幾乎都是「回調（牛旗）」而非反轉。',
              '若自己也說不清現在是多還是空，就當成 Trading Range 處理：縮小部位或空手觀望。',
            ],
          },
        ],
        pitfalls: [
          '看到連續 4 根大陽線就喊「漲太多要放空」——逆勢猜頂是 Daytrade 爆倉第一元兇。',
          '在 Trading Range 中央區域追高殺低，盈虧比只剩 0.5R。',
        ],
        videoScript: [
          '【0:00–1:15 開場】為什麼華爾街很多實盤交易員圖表只放一條 20 EMA？',
          '【1:15–5:00 四階段圖解】拆解 Spike → Tight Channel → Broad Channel → Trading Range 的重疊度訊號。',
          '【5:00–9:00 實戰模擬】打開「經典開盤趨勢日」邊播放邊判讀 Always-In 方向。',
          '【9:00–11:40 課後練習】跑 10 分鐘盲測並在 AI 復盤核對自己有沒有逆勢單。',
        ],
        quiz: {
          question: 'Al Brooks 指出在明顯交易區間（Trading Range）中，大約多少比例的邊緣突破會失敗？',
          options: ['約 20%', '約 40%', '約 50%', '約 80%'],
          answer: 3,
          explanation: '80% of breakouts in a trading range fail（區間突破 80% 會失敗拉回）。',
        },
      },
      {
        id: 'ab-h2-l2',
        title: '2.2 High 1/2 與 Low 1/2 數 K 線回調進場法',
        duration: '12:20',
        level: '核心',
        scenarioId: 'trend_open_bull',
        overlays: { ema20: true, vwap: false, fvg: false, liquidity: false, barCount: true },
        diagramType: 'ab_h2',
        summary: 'H2（多頭二次進場）與 L2（空頭二次進場）專門捕捉「第一次反彈失敗後的雙底/雙頂確認」，是 Al Brooks 最強順勢武器。',
        sections: [
          {
            heading: 'H1 / H2 做多邏輯',
            bullets: [
              '前提：處於多頭趨勢且價格大致位於 20 EMA 上方。',
              'H1：回調中第一根最高價高於前一根高點的 K 線（第一次反攻）。',
              'H2：H1 後再次回落不破前低，接著第二次突破前一根高點（形成雙底牛旗）！',
              '使用 Stop 條件單掛在強多頭訊號 K 線上方 1 Tick 觸發進場。',
            ],
          },
          {
            heading: 'L1 / L2 做空鏡像邏輯',
            bullets: [
              '空頭趨勢反彈至 20 EMA 壓制區，第一次跌破前低為 L1，二次受阻跌破為 L2（雙頂熊旗）。',
              '結合本 App 的「條件單 Stop」功能即可完全模擬 Al Brooks 實盤掛單法！',
            ],
          },
        ],
        pitfalls: [
          '不看背景機械數 K 線：若回調伴隨 4 根巨型陰線貫穿 20 EMA，這不是健康 H2！',
          '在長上影線十字星（弱訊號 K）上方硬買 H2，極易被掃停損。',
        ],
        videoScript: [
          '【0:00–1:00 痛點】回調總買在半山腰？教你看懂市場的「第二次進場機會」。',
          '【1:00–5:30 逐根數 K 線】圖示拆解 H1 → 測試守穩 → H2 強訊號陽線。',
          '【5:30–9:30 條件單實戰】示範在模擬盤切到「條件單 Stop」精準進場 H2。',
          '【9:30–12:20 紀律總結】強調 Context（環境）永遠大於 Pattern（形態）。',
        ],
        quiz: {
          question: '為何 Al Brooks 交易者偏愛 H2（第二次進場）勝過單純的 H1？',
          options: [
            '因為 H2 保證必漲 50 點',
            '因為 H2 代表空頭兩次砸盤失敗、完成雙底確認且買方信心更強',
            '因為 H2 不需要止損',
            '因為 H1 只能用在股票',
          ],
          answer: 1,
          explanation: '第一次反彈常只是空頭回補；二次回測守住並再次破高（H2）才證實主力買盤積極承接。',
        },
      },
      {
        id: 'ab-wedge-mtr',
        title: '2.3 楔形三推（Wedge）、MTR 反轉與 Measured Move',
        duration: '13:05',
        level: '進階',
        scenarioId: 'ab_wedge_reversal',
        overlays: { ema20: true, vwap: false, fvg: false, liquidity: true, barCount: true },
        diagramType: 'ab_wedge',
        summary: '科學捉反轉的黃金標準：破趨勢線 ＋ 三推竭盡（Wedge）＋ 二次測試（MTR），以 40% 勝率拿下 2.5R+ 大波段。',
        sections: [
          {
            heading: '主要趨勢反轉（MTR）四步檢核',
            bullets: [
              '1. 先有強勢反向動能突破原趨勢線（常伴隨穿過 20 EMA）',
              '2. 價格再試原方向形成 Higher High (HH MTR) 或 Lower High (LH MTR)',
              '3. 明顯三推楔形（Push 1 → 2 → 3），實體縮小、影線變長顯示動能竭盡',
              '4. 優質反轉訊號 K 線出現 → 目標 2R–3R 或等距 Measured Move（AB = CD）',
            ],
          },
        ],
        pitfalls: [
          '在緊密單邊通道硬數微楔形做空——Al Brooks 反覆警告強趨勢裡 80% 頂部反轉會失敗。',
          '賺到 0.8R 就怕回吐提早平倉，把 MTR 最核心的「大盈虧比」數學優勢親手毀掉。',
        ],
        videoScript: [
          '【0:00–1:00 開場】「只有 40% 勝率的反轉單點解職業交易員咁鍾意做？」',
          '【1:00–5:30 MTR 結構】畫出破趨勢線 → 三推楔形 → LH MTR 進場點。',
          '【5:30–10:00 Measured Move】教你用等距測量找到機構演算法獲利了結位。',
          '【10:00–13:05 實戰任務】載入「楔形三推頂反轉日」劇本挑戰 2.5R 目標！',
        ],
        quiz: {
          question: '一個優質 Higher High MTR（主要趨勢反轉）通常具備什麼統計特徵？',
          options: [
            '90% 勝率但只賺 0.2R',
            '約 40% 機率走出 2R 以上波段反轉，具備高盈虧比正期望值',
            '必定跌回前一日收盤價',
            '不需要任何趨勢線突破即可成立',
          ],
          answer: 1,
          explanation: 'MTR 勝率約 40%，但成功時常走出 2R–3R+ 大波段，期望值非常可觀。',
        },
      },
    ],
  },
  {
    id: 'ict',
    code: 'TRACK 03',
    title: 'ICT 2022 模型與聰明錢概念（SMC）',
    subtitle: '時間（Time）× 價格（Price）× 流動性（Liquidity）精準獵殺',
    accent: '#FF7A1A',
    lessons: [
      {
        id: 'ict-liquidity',
        title: '3.1 流動性池（BSL/SSL）、Kill Zones 與 Judas Swing',
        duration: '10:50',
        level: '核心',
        scenarioId: 'cpi_sweep_reversal',
        overlays: { ema20: false, vwap: true, fvg: true, liquidity: true, barCount: false },
        diagramType: 'ict_sweep',
        summary: '大資金無法在流動性枯竭處建倉，因此經常推動價格掃掉前高/前低的散戶止損單（BSL/SSL）後，再朝真正方向位移。',
        sections: [
          {
            heading: '兩大流動性池與猶大擺動',
            bullets: [
              'BSL（買方流動性）：前高、等高雙頂（EQH）、亞洲/倫敦高點上方（空單止損買單聚集）',
              'SSL（賣方流動性）：前低、等低雙底（EQL）、開盤低點下方（多單止損賣單聚集）',
              'Judas Swing：開盤或數據公佈初期的假方向急殺/急拉，專門用來掃止損再 V 轉。',
            ],
          },
          {
            heading: 'ICT 核心時間窗（美東 ET）',
            bullets: [
              '倫敦盤 London KZ：02:00–05:00 ET',
              '紐約早盤 NY AM KZ：07:00–10:00 ET（MES 核心主戰場，含 08:30 數據與 09:30 開盤）',
              'Silver Bullet 銀彈窗口：10:00–11:00 ET（香港夏令 22:00–23:00 / 冬令 23:00–00:00）',
            ],
          },
        ],
        pitfalls: [
          '在美東午休垃圾時間（12:00–13:30 ET）硬畫 FVG 做單，缺乏機構訂單流極易來回打臉。',
          '見到跌破前低就立刻盲目抄底，未等位移與結構轉換就變接飛刀。',
        ],
        videoScript: [
          '【0:00–1:00 鉤子】點解每次剛好掃穿你止損 2 個 Tick 就即刻暴升？因為你正是機構流動性！',
          '【1:00–4:30 BSL/SSL 圖解】標示等高/等低止損區與 Judas Swing 洗盤機制。',
          '【4:30–8:00 香港時間 Kill Zone】給觀眾夏/冬令精準時間表。',
          '【8:00–10:50 模擬盤演練】打開「CPI 急殺洗盤 V 轉日」親眼看 SSL Sweep 後如何爆發。',
        ],
        quiz: {
          question: '在明顯前低（Equal Lows）下方聚集的大量多單止損賣單，在 ICT 術語中稱為？',
          options: ['BSL（買方流動性）', 'SSL（賣方流動性）', 'Fair Value Gap', 'Order Block'],
          answer: 1,
          explanation: '前低下方聚集賣出止損與追空單，統稱 Sell-Side Liquidity（SSL）。',
        },
      },
      {
        id: 'ict-2022-model',
        title: '3.2 ICT 2022 四步模型：Sweep → Displacement → MSS → FVG',
        duration: '13:30',
        level: '核心',
        scenarioId: 'ict_silver_bullet',
        overlays: { ema20: false, vwap: false, fvg: true, liquidity: true, barCount: false },
        diagramType: 'ict_2022',
        summary: '把 ICT 龐雜理論濃縮成最容易回測驗證的 4 步標準化清單：缺任何一步都不開單！',
        sections: [
          {
            heading: '缺一不可的四步執行順序',
            bullets: [
              'Step 1｜Liquidity Sweep：掃掉關鍵前低（多）或前高（空）。',
              'Step 2｜Displacement：爆出大實體、高速、低重疊的反向位移 K 線。',
              'Step 3｜MSS（市場結構轉換）：收盤有效突破最近短期擺動點。',
              'Step 4｜FVG Entry：在位移留下的三 K 線失衡缺口掛限價單（Limit Order）等待回補上車！',
            ],
          },
          {
            heading: '止損、止盈與無效條件',
            bullets: [
              '止損（SL）：被掃極值（Sweep Extreme）之外。',
              '止盈（TP）：對側 Draw on Liquidity 或 2R。',
              '無效條件：掃流動性後沒有強位移與實體突破結構 → 直接放棄！',
            ],
          },
        ],
        pitfalls: [
          '隨便找一根無意義的小缺口當 FVG——必須是 Sweep + Displacement 產生的 FVG 才有統計優勢。',
          '忽視大方向偏見（HTF Bias），逆著單邊強空日瘋狂做多 1 分鐘 FVG。',
        ],
        videoScript: [
          '【0:00–1:10 開場】全網數百萬觀看 ICT 2022 模型，10 分鐘背熟四步口訣！',
          '【1:10–6:00 3 K 線 FVG 拆解】講清 Bullish/Bearish FVG 數學定義。',
          '【6:00–10:30 限價單實戰】在模擬盤點擊五檔盤口價位掛 Limit 單精準接 FVG。',
          '【10:30–13:30 驗證提醒】去「我的策略」綁定 ICT 2022 Playbook，用 30 單驗證真實期望值。',
        ],
        quiz: {
          question: '以下哪個條件精確定義了看漲公允價值缺口（Bullish FVG）？',
          options: [
            '連續三根十字星重疊',
            '連續三根 K 線中，第 1 根最高價低於第 3 根最低價（中間留下失衡帶）',
            '價格跌破 20 EMA',
            '成交量縮小至零',
          ],
          answer: 1,
          explanation: 'K1 High < K3 Low 代表 K2 急漲太快留下未充分撮合的價格真空帶。',
        },
      },
      {
        id: 'ict-ote-ob',
        title: '3.3 Silver Bullet（10–11 ET）、Order Block 與 OTE 折價/溢價',
        duration: '11:10',
        level: '進階',
        scenarioId: 'ict_silver_bullet',
        overlays: { ema20: false, vwap: true, fvg: true, liquidity: true, barCount: false },
        diagramType: 'ict_ote',
        summary: '香港上班族最強短線框架：每晚專注 1 小時 Silver Bullet，疊加 Discount 折價區與 0.62–0.79 OTE 把盈虧比最大化。',
        sections: [
          {
            heading: 'Silver Bullet + OTE 三重共振',
            bullets: [
              '限定美東 10:00–11:00 AM，避開 09:30 開盤最混亂的雙向亂洗',
              'Discount（<50%）只找做多、Premium（>50%）只找做空',
              '當 FVG ＋ Order Block（位移前最後一根反向 K）＋ OTE（0.62–0.79）重疊，即是頂級 A+ 機會！',
            ],
          },
        ],
        pitfalls: [
          '在 75% 溢價區高位追多 FVG，止損空間大而上行空間極小。',
          '11:00 ET 沒出現機會卻不甘心，硬撐到凌晨亂交易把本金送回市場。',
        ],
        videoScript: [
          '【0:00–1:00 痛點】放工時間有限無可能盯盤 6 小時？每晚只捉呢 1 個鐘！',
          '【1:00–5:00 折價/溢價概念】「平貨先買、貴貨先沽」最直觀拆解。',
          '【5:00–8:30 三重共振】把 OB + FVG + OTE 疊加示範。',
          '【8:30–11:10 限時挑戰】馬上到模擬盤開 10 分鐘 Silver Bullet 實戰！',
        ],
        quiz: {
          question: '按 ICT 折價/溢價原則，尋找高盈虧比「做多」FVG 應位於波段區間的哪裡？',
          options: [
            '70%–90% 溢價區',
            '50% 以下折價區（尤其 0.62–0.79 OTE）',
            '前高突破上方',
            '任意位置皆可',
          ],
          answer: 1,
          explanation: '機構偏好於 Discount（<50%）折價買入、Premium（>50%）溢價派發。',
        },
      },
    ],
  },
  {
    id: 'hybrid-ai',
    code: 'TRACK 04',
    title: 'Al Brooks × ICT 雙刀流與 AI 數據驗證',
    subtitle: '把兩派精髓融合，用個人策略庫淘汰虧錢壞習慣',
    accent: '#00C076',
    lessons: [
      {
        id: 'hybrid-confluence',
        title: '4.1 雙刀流融合心法：ICT 找時空位置 × Al Brooks 讀當下動能',
        duration: '12:00',
        level: '實戰',
        scenarioId: 'mixed',
        overlays: { ema20: true, vwap: true, fvg: true, liquidity: true, barCount: true },
        diagramType: 'hybrid',
        summary: '用 ICT 鎖定「幾點鐘＋流動性去邊」，用 Al Brooks 驗證「當下 K 線壓力強唔強」，再用「我的策略」AI 驗證真正賺錢的招式！',
        sections: [
          {
            heading: '三層交易前檢核（Pre-Trade Checklist）',
            bullets: [
              '第 1 層（ICT 時空）：是否在 Kill Zone / Silver Bullet？對側有無清晰 BSL/SSL？',
              '第 2 層（Al Brooks 動能）：20 EMA / VWAP 是否同向？是否有飽滿 Signal Bar（H2/L2）而非逆勢接刀？',
              '第 3 層（風控與復盤）：按 0.5% 風控計算口數，平倉後誠實標記進出理由並歸類到「我的策略」Playbook！',
            ],
          },
        ],
        pitfalls: [
          '只標記賺錢單，虧損的 FOMO 單偷懶跳過——這會讓你的策略數據完全失真。',
          '同時套用過多矛盾規則導致分析癱瘓：挑選 1–2 個正期望值 Playbook 深耕即可。',
        ],
        videoScript: [
          '【0:00–1:20 開場】Al Brooks 同 ICT 邊派更強？職業交易員私下點樣合二為一！',
          '【1:20–5:30 雙刀流實例】同一張 MES 圖表展示兩派共振如何踢走 70% 假訊號。',
          '【5:30–9:30 我的策略驗證】打開 AlphaReplay「我的策略」展示砍掉 FOMO 後淨值曲線暴升！',
          '【9:30–12:00 30 天實戰挑戰】呼籲觀眾建立自己的第一個自訂 Playbook 累積 30 單。',
        ],
        quiz: {
          question: '融合 Al Brooks 與 ICT 雙刀流時，最科學的分工方式是？',
          options: [
            '兩派隨機擲硬幣決定',
            '用 ICT 鎖定時間窗與流動性目標，用 Al Brooks 判讀即時 K 線壓力與訊號品質',
            '只在休市時用 Al Brooks',
            '開 15 個技術指標同時疊加',
          ],
          answer: 1,
          explanation: 'ICT 擅長 Time & Liquidity（何時何處），Al Brooks 擅長 Bar-by-Bar 動能判讀（當下是否真有跟隨力）。',
        },
      },
    ],
  },
];

export function getLessonDiagramSVG(type) {
  const bg = '#0B0F17';
  const grid = '#1A2334';
  const bull = '#00C076';
  const bear = '#F6465D';
  const orange = '#FF7A1A';
  const sky = '#2997FF';
  const text = '#D6DFEE';
  const muted = '#6E7F9C';

  const frame = (title, body) => `
    <svg viewBox="0 0 640 236" class="diagram-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
      <rect width="640" height="236" rx="10" fill="${bg}" />
      <line x1="20" y1="60" x2="620" y2="60" stroke="${grid}" stroke-dasharray="4 4"/>
      <line x1="20" y1="120" x2="620" y2="120" stroke="${grid}" stroke-dasharray="4 4"/>
      <line x1="20" y1="180" x2="620" y2="180" stroke="${grid}" stroke-dasharray="4 4"/>
      ${body}
      <text x="20" y="24" fill="${muted}" font-family="JetBrains Mono, monospace" font-size="11">${title}</text>
    </svg>
  `;

  switch (type) {
    case 'mes_math':
      return frame('MES MICRO E-MINI · CONTRACT SPECS', `
        <rect x="38" y="54" width="162" height="122" rx="8" fill="#121824" stroke="#222E42"/>
        <text x="119" y="88" text-anchor="middle" fill="${sky}" font-family="JetBrains Mono, monospace" font-size="21" font-weight="700">1 TICK</text>
        <text x="119" y="116" text-anchor="middle" fill="${text}" font-family="JetBrains Mono, monospace" font-size="14">0.25 點</text>
        <text x="119" y="150" text-anchor="middle" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700">$1.25 USD</text>
        <text x="219" y="120" text-anchor="middle" fill="${muted}" font-size="20">→</text>
        <rect x="239" y="54" width="162" height="122" rx="8" fill="#121824" stroke="#222E42"/>
        <text x="320" y="88" text-anchor="middle" fill="${orange}" font-family="JetBrains Mono, monospace" font-size="21" font-weight="700">1 POINT</text>
        <text x="320" y="116" text-anchor="middle" fill="${text}" font-family="JetBrains Mono, monospace" font-size="14">4 Ticks (1.00)</text>
        <text x="320" y="150" text-anchor="middle" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700">$5.00 USD</text>
        <text x="420" y="120" text-anchor="middle" fill="${muted}" font-size="20">→</text>
        <rect x="440" y="54" width="162" height="122" rx="8" fill="#121824" stroke="#222E42"/>
        <text x="521" y="88" text-anchor="middle" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="19" font-weight="700">標準 1:2R</text>
        <text x="521" y="116" text-anchor="middle" fill="${bear}" font-family="JetBrains Mono, monospace" font-size="13">SL 4pt = -$20</text>
        <text x="521" y="146" text-anchor="middle" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="13">TP 8pt = +$40</text>
        <text x="521" y="167" text-anchor="middle" fill="${muted}" font-size="10">（以 1 口 MES 計算）</text>
        <text x="320" y="210" text-anchor="middle" fill="${muted}" font-size="12">MES = 1/10 標準 ES 合約（無 $25,000 PDT 限制）</text>
      `);
    case 'expectancy':
      return frame('EXPECTANCY · WIN RATE VS 1:2R', `
        <line x1="70" y1="186" x2="580" y2="186" stroke="#2D3B55" stroke-width="1.5"/>
        <rect x="105" y="114" width="76" height="72" rx="4" fill="${bear}" fill-opacity="0.85"/>
        <text x="143" y="104" text-anchor="middle" fill="${bear}" font-family="JetBrains Mono, monospace" font-size="12">-0.10R</text>
        <text x="143" y="208" text-anchor="middle" fill="${text}" font-size="11">30% × 2R</text>
        <rect x="230" y="92" width="76" height="94" rx="4" fill="${sky}" fill-opacity="0.85"/>
        <text x="268" y="82" text-anchor="middle" fill="${sky}" font-family="JetBrains Mono, monospace" font-size="12">+0.20R</text>
        <text x="268" y="208" text-anchor="middle" fill="${text}" font-size="11">40% × 2R</text>
        <rect x="355" y="68" width="76" height="118" rx="4" fill="${bull}" fill-opacity="0.85"/>
        <text x="393" y="58" text-anchor="middle" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="12">+0.35R</text>
        <text x="393" y="208" text-anchor="middle" fill="${text}" font-size="11">45% × 2R</text>
        <rect x="480" y="46" width="76" height="140" rx="4" fill="${orange}" fill-opacity="0.9"/>
        <text x="518" y="36" text-anchor="middle" fill="${orange}" font-family="JetBrains Mono, monospace" font-size="12">+0.50R</text>
        <text x="518" y="208" text-anchor="middle" fill="${text}" font-size="11">50% × 2R</text>
      `);
    case 'ab_cycle':
      return frame('AL BROOKS · 4 STAGES OF MARKET CYCLE', `
        <path d="M 35 186 L 90 150 L 125 106 L 155 118 L 195 82 L 225 102 L 270 64 L 315 106 L 355 56 L 410 116 L 455 70 L 500 114 L 545 76 L 595 106" fill="none" stroke="${bull}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M 35 194 Q 160 150 290 108 T 595 98" fill="none" stroke="${orange}" stroke-width="2" stroke-dasharray="5 4"/>
        <rect x="40" y="196" width="110" height="22" rx="4" fill="#10251F"/><text x="95" y="211" text-anchor="middle" fill="${bull}" font-size="11" font-weight="600">1. Breakout 突破</text>
        <rect x="165" y="196" width="124" height="22" rx="4" fill="#102033"/><text x="227" y="211" text-anchor="middle" fill="${sky}" font-size="11" font-weight="600">2. Tight Channel</text>
        <rect x="304" y="196" width="130" height="22" rx="4" fill="#2A1D12"/><text x="369" y="211" text-anchor="middle" fill="${orange}" font-size="11" font-weight="600">3. Broad Channel</text>
        <rect x="448" y="196" width="146" height="22" rx="4" fill="#28161E"/><text x="521" y="211" text-anchor="middle" fill="${bear}" font-size="11" font-weight="600">4. Trading Range</text>
        <text x="580" y="52" text-anchor="end" fill="${orange}" font-family="JetBrains Mono, monospace" font-size="11">--- 20 EMA</text>
      `);
    case 'ab_h2':
      return frame('AL BROOKS · HIGH 2 (H2) BULL FLAG PULLBACK', `
        <path d="M 45 192 Q 250 152 595 92" fill="none" stroke="${orange}" stroke-width="2" stroke-dasharray="6 4"/>
        <rect x="70" y="142" width="18" height="42" fill="${bull}" rx="2"/>
        <rect x="102" y="100" width="18" height="48" fill="${bull}" rx="2"/>
        <rect x="134" y="66" width="18" height="38" fill="${bull}" rx="2"/>
        <rect x="166" y="72" width="18" height="34" fill="${bear}" rx="2"/>
        <rect x="198" y="94" width="18" height="26" fill="${bear}" rx="2"/>
        <rect x="230" y="86" width="18" height="28" fill="${bull}" rx="2"/>
        <text x="239" y="76" text-anchor="middle" fill="${sky}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">H1</text>
        <rect x="262" y="92" width="18" height="32" fill="${bear}" rx="2"/>
        <rect x="294" y="112" width="18" height="22" fill="${bear}" rx="2"/>
        <rect x="326" y="98" width="18" height="34" fill="${bull}" rx="2" stroke="#FFF" stroke-width="1"/>
        <line x1="335" y1="88" x2="335" y2="138" stroke="${bull}" stroke-width="2"/>
        <text x="335" y="76" text-anchor="middle" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">H2 訊號!</text>
        <rect x="366" y="64" width="18" height="38" fill="${bull}" rx="2"/>
        <rect x="398" y="40" width="18" height="32" fill="${bull}" rx="2"/>
        <rect x="430" y="32" width="18" height="26" fill="${bull}" rx="2"/>
        <line x1="322" y1="90" x2="495" y2="90" stroke="${sky}" stroke-dasharray="3 3"/>
        <text x="502" y="93" fill="${sky}" font-size="11">Buy Stop (+1 tick)</text>
        <line x1="290" y1="143" x2="495" y2="143" stroke="${bear}" stroke-dasharray="3 3"/>
        <text x="502" y="146" fill="${bear}" font-size="11">SL 雙底下方</text>
      `);
    case 'ab_wedge':
      return frame('AL BROOKS · WEDGE TOP + MTR & MEASURED MOVE', `
        <path d="M 45 186 L 145 106 L 185 132 L 255 74 L 295 104 L 360 44 L 415 114 L 460 84 L 535 158 L 590 194" fill="none" stroke="${text}" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="120" y1="118" x2="385" y2="36" stroke="${orange}" stroke-width="1.5" stroke-dasharray="5 3"/>
        <circle cx="145" cy="106" r="5" fill="${orange}"/><text x="145" y="92" text-anchor="middle" fill="${orange}" font-size="11" font-weight="700">Push 1</text>
        <circle cx="255" cy="74" r="5" fill="${orange}"/><text x="255" y="60" text-anchor="middle" fill="${orange}" font-size="11" font-weight="700">Push 2</text>
        <circle cx="360" cy="44" r="6" fill="${bear}"/><text x="360" y="30" text-anchor="middle" fill="${bear}" font-size="12" font-weight="700">Push 3 (Wedge)</text>
        <circle cx="460" cy="84" r="6" fill="${bear}"/><text x="488" y="76" fill="${bear}" font-size="11" font-weight="700">LH MTR 進場</text>
        <text x="580" y="190" text-anchor="end" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="11">Measured Move (AB=CD)</text>
      `);
    case 'ict_sweep':
      return frame('ICT · LIQUIDITY SWEEP (SSL) & JUDAS SWING', `
        <line x1="40" y1="148" x2="590" y2="148" stroke="${bear}" stroke-width="1.5" stroke-dasharray="6 4"/>
        <text x="48" y="140" fill="${bear}" font-family="JetBrains Mono, monospace" font-size="11">SSL · Equal Lows (止損密集區)</text>
        <path d="M 60 92 L 125 146 L 185 104 L 245 146 L 300 100 L 348 184 L 410 76 L 460 108 L 545 44" fill="none" stroke="${bull}" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="348" cy="184" r="7" fill="${bear}" fill-opacity="0.3" stroke="${bear}" stroke-width="2"/>
        <text x="348" y="206" text-anchor="middle" fill="${bear}" font-size="11" font-weight="700">掃流動性 SWEEP (Judas Swing)</text>
        <line x1="300" y1="100" x2="435" y2="100" stroke="${orange}" stroke-width="1.5" stroke-dasharray="3 3"/>
        <text x="442" y="98" fill="${orange}" font-family="JetBrains Mono, monospace" font-size="11">MSS</text>
        <text x="545" y="34" text-anchor="end" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="11">Draw on Liquidity (BSL)</text>
      `);
    case 'ict_2022':
      return frame('ICT 2022 MODEL · SWEEP → MSS → FVG ENTRY', `
        <line x1="40" y1="164" x2="260" y2="164" stroke="${bear}" stroke-dasharray="5 3"/>
        <text x="45" y="182" fill="${bear}" font-family="JetBrains Mono, monospace" font-size="10">1. SSL 被掃</text>
        <rect x="315" y="104" width="230" height="32" fill="${bull}" fill-opacity="0.18" stroke="${bull}" stroke-dasharray="3 3"/>
        <text x="540" y="124" text-anchor="end" fill="${bull}" font-family="JetBrains Mono, monospace" font-size="10">4. FVG 缺口限價進場</text>
        <path d="M 60 114 L 120 160 L 180 116 L 235 188 L 295 144 L 350 70 L 405 120 L 470 50 L 560 32" fill="none" stroke="${text}" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="180" y1="116" x2="355" y2="116" stroke="${orange}" stroke-width="1.5" stroke-dasharray="4 3"/>
        <text x="275" y="96" text-anchor="middle" fill="${orange}" font-family="JetBrains Mono, monospace" font-size="11">3. MSS 結構轉換</text>
        <text x="330" y="61" text-anchor="middle" fill="${sky}" font-size="11" font-weight="700">2. Displacement 位移</text>
        <circle cx="405" cy="120" r="6" fill="${bull}"/>
        <text x="405" y="152" text-anchor="middle" fill="${bull}" font-size="11" font-weight="700">Limit 買入</text>
      `);
    case 'ict_ote':
      return frame('ICT · DISCOUNT / PREMIUM & OTE (0.62–0.79)', `
        <rect x="60" y="40" width="520" height="78" fill="${bear}" fill-opacity="0.08"/>
        <text x="72" y="60" fill="${bear}" font-family="JetBrains Mono, monospace" font-size="11">PREMIUM 溢價區 (&gt; 50%) — 只尋找做空</text>
        <line x1="60" y1="118" x2="580" y2="118" stroke="${orange}" stroke-width="1.5" stroke-dasharray="5 4"/>
        <text x="572" y="112" text-anchor="end" fill="${orange}" font-family="JetBrains Mono, monospace" font-size="10">EQ 50%</text>
        <rect x="60" y="118" width="520" height="84" fill="${bull}" fill-opacity="0.07"/>
        <rect x="60" y="144" width="520" height="36" fill="${sky}" fill-opacity="0.18" stroke="${sky}" stroke-dasharray="4 3"/>
        <text x="572" y="166" text-anchor="end" fill="${sky}" font-family="JetBrains Mono, monospace" font-size="11">OTE 0.62 – 0.705 – 0.79 黃金進場區</text>
        <path d="M 90 194 L 260 42 L 385 160 L 510 54" fill="none" stroke="${text}" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="385" cy="160" r="6" fill="${bull}"/>
        <text x="385" y="194" text-anchor="middle" fill="${bull}" font-size="11" font-weight="700">OB + FVG + OTE 共振買點</text>
      `);
    case 'hybrid':
    default:
      return frame('CONFLUENCE · ICT (WHERE/WHEN) × AL BROOKS (HOW)', `
        <rect x="35" y="54" width="170" height="128" rx="8" fill="#121824" stroke="${orange}"/>
        <text x="120" y="82" text-anchor="middle" fill="${orange}" font-size="13" font-weight="700">ICT 時空濾網</text>
        <text x="120" y="110" text-anchor="middle" fill="${text}" font-size="11">• NY AM / Silver Bullet</text>
        <text x="120" y="132" text-anchor="middle" fill="${text}" font-size="11">• 流動性掃蕩 / FVG</text>
        <text x="120" y="154" text-anchor="middle" fill="${text}" font-size="11">• OTE 折價/溢價區</text>
        <text x="220" y="122" text-anchor="middle" fill="${muted}" font-size="22">×</text>
        <rect x="235" y="54" width="170" height="128" rx="8" fill="#121824" stroke="${bull}"/>
        <text x="320" y="82" text-anchor="middle" fill="${bull}" font-size="13" font-weight="700">Al Brooks 動能濾網</text>
        <text x="320" y="110" text-anchor="middle" fill="${text}" font-size="11">• Always-In &amp; 20 EMA</text>
        <text x="320" y="132" text-anchor="middle" fill="${text}" font-size="11">• H2 / L2 強訊號 K 線</text>
        <text x="320" y="154" text-anchor="middle" fill="${text}" font-size="11">• 拒絕逆窄通道硬扛</text>
        <text x="420" y="122" text-anchor="middle" fill="${muted}" font-size="22">=</text>
        <rect x="435" y="54" width="170" height="128" rx="8" fill="#101F30" stroke="${sky}"/>
        <text x="520" y="82" text-anchor="middle" fill="${sky}" font-size="13" font-weight="700">我的策略驗證閉環</text>
        <text x="520" y="110" text-anchor="middle" fill="${text}" font-size="11">• Playbook 規則對照</text>
        <text x="520" y="132" text-anchor="middle" fill="${text}" font-size="11">• 進出理由勝率矩陣</text>
        <text x="520" y="154" text-anchor="middle" fill="${text}" font-size="11">• AI 抓出情緒漏水點</text>
      `);
  }
}
