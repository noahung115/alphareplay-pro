# AlphaReplay Pro · 機構級 MES 期貨與美股 Daytrade 實戰訓練終端

專為香港及華語日內交易者打造的互動式實戰訓練 Web App，整合 **現代價格行為學（Price Action）**、**機構流動性結構（SMC / 黃金窗口戰法）**、**可拖拽多週期 MTF 模擬終端**、**Prop Firm 50K 考核風控**，以及 **AI 進出理由復盤驗證中心**。

## 核心功能（v2.0 機構級升級）

1. **主選單大廳（Home Hub）**
   - 三大主入口：**教學區**、**模擬交易**、**我的策略** ＋ 三大專業快啟模式（Prop 50K 考核 / 5m+1m 雙週期 / 純裸 K 盲測）
   - 支援 **一鍵切換「綠升紅跌（美股）」⇄「紅升綠跌（港股傳統）」**
   - 內建 **`⌘K / Ctrl+K` 全站指令面板**（由 `cmdk` 驅動）快速切換品種、劇本與模式
2. **機構級模擬交易終端（Trading Terminal）**
   - **可自由拖拽調整寬度**的多欄佈局（由 `react-resizable-panels` 驅動）
   - **TradingView `lightweight-charts` v5** 互動 K 線：
     - 原生自訂 Series Primitive 渲染 **多層半透明 FVG 陰影區 ＋ 50% CE 中軸線**
     - 左側浮動**畫線工具列**：水平支撐阻力線、趨勢線、ICT Fibonacci OTE（0.62–0.705–0.79 黃金區）與 1:2R 盈虧比尺
     - **雙週期 MTF（5m 大局 ＋ 1m 執行圖）**零未來數據洩漏同步回放
     - **純裸 K 盲測模式**一鍵關閉所有輔助圖層
   - **擬真撮合與風控引擎**：11 種波動率叢聚市場結構 ＋ 自動辨識週期之歷史 CSV 匯入、1 Tick 點差、可調止損滑價、FIFO 限價穿價撮合、保證金檢查、**Prop Firm 50K 考核 HUD（-$1,000 日虧強制鎖倉 / -$2,000 追蹤回撤）**、開倉後即時修改 SL/TP 與 ATR 追蹤止損
   - **關鍵價位與結構雷達**：PDH / PDL / ONH / ONL / NY Open / Midnight Open / RTH 錨定 VWAP / ATR(14) / MSS 位移偵測
3. **教學區（Academy）**
   - 4 大主題 9 堂繁中系統課程、結構圖解、YouTube / MP4 影片插槽、隨堂測驗、雙流派速查字典與 MES 風控／香港時區工具
4. **我的策略（My Strategies & AI Validation）**
   - 個人交易劇本庫（Playbook）、Recharts 淨值曲線、進出場理由期望值驗證（含統計樣本信度警示）、完整交易日誌 CSV 匯出，以及一鍵下載高解析 **PNG 戰績分享卡**（`html-to-image`）

## 採用的 GitHub 開源 UI 與圖表套件

- [`tradingview/lightweight-charts`](https://github.com/tradingview/lightweight-charts) v5 — 金融級 HTML5 Canvas K 線與 Custom Series Primitive
- [`bvaughn/react-resizable-panels`](https://github.com/bvaughn/react-resizable-panels) v4 — 機構終端拖拽式分欄佈局
- [`pacocoursey/cmdk`](https://github.com/pacocoursey/cmdk) — `⌘K` 全站指令面板
- [`emilkowalski/sonner`](https://github.com/emilkowalski/sonner) — 堆疊式交易成交通知 Toast
- [`motiondivision/motion`](https://github.com/motiondivision/motion) — 共享元素導覽動畫與微互動
- [`radix-ui/primitives`](https://github.com/radix-ui/primitives) (`@radix-ui/react-tooltip`) — 無障礙工具提示元件
- [`bubkoo/html-to-image`](https://github.com/bubkoo/html-to-image) — 復盤戰績分享卡 PNG 匯出

## 本地開發與建置

```bash
npm install
npm run dev
npm run build
```

> **免責聲明**：本專案僅供教育、模擬練習與數據紀錄用途，不構成任何證券、期貨或衍生品投資建議。
