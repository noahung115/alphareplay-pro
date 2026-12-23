# AlphaReplay Pro · 富途級 MES 期貨與美股 Daytrade 實戰訓練平台

專為香港及華語日內交易者打造的互動式實戰訓練 Web App，結合 **Al Brooks 價格行為學**、**ICT 2022 / Silver Bullet 聰明錢概念**、**富途牛牛式 LV2 五檔盤口與逐筆成交**，以及 **AI 進出理由復盤驗證中心**。

## 核心功能模組

1. **主選單大廳（Home Hub）**
   - 三大主入口：**教學區**、**模擬交易**、**我的策略**
   - 支援 **富途特色一鍵切換「綠升紅跌（美股）」⇄「紅升綠跌（港股傳統）」**
   - 6 大高流動性品種快速行情條（`MES`、`MNQ`、`ES`、`SPY`、`NVDA`、`QQQ`）與香港夏/冬令美盤時段提醒
2. **模擬交易（Futu-Grade Trading Terminal）**
   - **TradingView `lightweight-charts` v5** 專業 K 線圖（支援 20 EMA、VWAP、成交量、BSL/SSL 流動性、FVG 缺口、Al Brooks H1/H2/L1/L2、成交標記與點擊圖表填價）
   - **LV2 五檔深度擺盤 ＋ 委比買賣盤力量條 ＋ 逐筆成交明細（Time & Sales）＋ AI 盤勢雷達**
   - 支援 **市價單 / 限價單（Limit）/ 條件單（Stop）**、5m / 10m / 半小時 / 1 小時隨機盲測、6 大經典重構劇本、自訂 TradingView / Databento OHLC CSV 匯入
   - 底部 4 分頁帳戶工作區：**當前持倉**、**掛單委託**、**當日成交**、**帳戶資金與風控**
3. **教學區（Academy）**
   - **免費影片課程**：4 大主題 9 堂繁中深度課程、向量圖解、YouTube / MP4 影片插槽、拍攝腳本大綱、隨堂測驗與一鍵載入模擬盤實戰
   - **雙流派實戰字典**：可搜尋篩選的 Al Brooks × ICT 核心術語表
   - **MES 風控與時區工具**：科學倉位風險計算機 ＋ 夏/冬令香港時間 ↔ 美東 Kill Zones 對照
4. **我的策略（My Strategies & AI Validation）**
   - **我的策略庫（Playbook）**：內建 4 套權威劇本 ＋ 自訂新增策略，即時歸因統計勝率、平均 R 與淨盈虧
   - **AI 數據驗證**：Recharts 累積淨值曲線、按進場/出場理由勝率驗證圖表與「戒除情緒漏水點」AI 試算
   - **完整交易日誌**與 CSV 匯出 ＋ **創辦人商業與上架藍圖**

## 附帶商業與教學文件

- [docs/business_proposal_hk.md](docs/business_proposal_hk.md) — 完整商業建議書（SWOT、2026 競品定價分析、四層盈利模式、香港 SFC 與 CME 數據合規、App Store 上架路線圖）
- [docs/curriculum_and_filming_guide.md](docs/curriculum_and_filming_guide.md) — Al Brooks × ICT 雙流派教學總綱與 9 集 YouTube 拍片藍圖

## 本地開發與部署

```bash
npm install
npm run dev
```

建置生產版本（可直接連接 **Vercel** 或 **Cloudflare Pages** 一鍵免費部署）：

```bash
npm run build
```

> **免責聲明**：本專案僅作交易教學、歷史模擬與紀律復盤研究用途，不構成任何證券、期貨或金融產品投資建議。
