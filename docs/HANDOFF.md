# ie-vat-split 接手紀錄

## 專案定位與地區標記
- **產品名稱**：IE VAT & Threshold Calc（中文：愛爾蘭 VAT 拆算與登記門檻）
- **Slug / Repo**：`ie-vat-split` / `https://github.com/peterkuo/ie-vat-split`（Public，分支 `main`）
- **Pages 正式網址**：`https://peterkuo.github.io/ie-vat-split/`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`IE`**（`index.html` 標記 `data-region="IE"`）。
- **語系政策（Beta 期）**：依 `R127` 採單語 `[en]`（隱藏 `#language` 選單）；`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並註明適用愛爾蘭（IE）。轉正前依 `languages.md` 補齊 18 語系 UI 與 Persona QA。
- **目前版本**：`v002 · Beta`（已完成 A 軌 `calculator-kit` 單一引擎同位取代與 `IE-VAT-SPLIT-P3-001` 修復）。

## A 軌 `calculator-kit` 同位取代 Parity Matrix（v001 → v002）
| 功能 / 賣點 | 狀態 | 說明與證據 |
|---|---|---|
| VAT 雙向拆算（23% / 13.5% / 9% / 4.8% / 0%） | `preserved` | 單一引擎 `tools/calculator-kit/descriptor.json`（BigInt 歐分 `HALF_UP`、`net + vat === gross` 零尾差守恆）；保留 Revenue.ie 2026 現行 **4.8% Livestock**（建議後續 R0 補充 LAW-SPEC）。 |
| 9% Second Reduced 說明（2026-07-01 擴張） | `improved` | `locales.js` 明確標示 2026-07-01 起餐廳／外帶熱食／美髮永久適用 9%，並保留既有能源／報紙／體育設施。 |
| 登記門檻檢核（€42,500 服務／混合、€85,000 貨品） | `improved` | 改以精確整數比較 `projected * 100 >= threshold * 85` 消除浮點誤差；文案對齊 Revenue.ie **calendar-year (Jan–Dec)** 口徑。 |
| **`IE-VAT-SPLIT-P3-001` 恰達門檻文案** | `corrected` | 承接前案未提交候選增量並升格入引擎輸出：`projected === threshold` 時回傳 `thresholdStatus: 'at'`（`At threshold` 琥珀實框），42,499 → `Approaching (≥85%)`、42,500 → `At threshold`、42,501 → `Exceeds Threshold`。 |
| 跨年度規則防護（R130） | `improved` | `ruleSets` 嚴守半開區間 `[2025-01-01, 2027-01-01)`，顯式傳入 `evaluationDate: '2027-01-01'` 嚴格拒算（`date-outside-all-rulesets`）；UI 層預設維持參考試算並於逾期／跨期時顯示 `#lawExpiredBanner` 黃條。 |
| 非法輸入防禦與結果撤回（R254） | `improved` | 負數、超 2 位小數、不規則逗號或 `> €100M` 顯示 `#amountError`/`#turnoverError` 紅字，撤回衍生輸出顯示 `—` 並禁用 Copy/Print/CSV，輸入恢復後自動解鎖。 |
| 匯出、列印與復原 | `preserved` / `improved` | 複製（含 `file://` 備援）、`CalculatorKit.serializeCsvWithBom` 雙軌安全 CSV、`@media print` A4 雙表（補齊 R202 `[hidden] { display: none !important; }` 列印守衛）、4.2s `popover="manual"` Undo Toast。 |
| 儲存鍵無損遷移與雙向回退 | `preserved` / `improved` | 保留既有 `ie-vat-split.state.v1` 並新增 `ie-vat-split.state.v2` 無損遷移；損壞或未來 `schemaVersion` 之 `v2` 保留不覆蓋；寫入時同步投影 `v1` 支援回退。 |
| 雙導流與 PWA 識別 | `preserved` | `#moreApps` 只放「？」底部、`#share` 置於「？」頂端（R053）、保留 `scope: "./"` / `start_url: "./"`、`offline.html` 與 `sw.js` 同步納入 `calc-kit.js` / `calc-descriptor.js`。 |

## 三方對拍與硬防線驗收結果（v002）
- **R0 法規書閘門**：`node tools/check-law-spec.mjs ie-vat-split --require-r0-verified` → PASS（`R0-VERIFIED`，2 筆來源、5 筆 spot check）。
- **三方對拍（舊 `HEAD:calc.js` × 新 `calc.js` × 24 筆獨立 Oracle）**：
  - 總組數：**1,500 組**（代表值、級距端點、固定種子隨機、極端截斷、正反推守恆）
  - `oracleVerifiedCount`: **24 / 24**
  - `dualEngineMatchedExact`: **1,456**
  - `p3001CorrectedEqualityCases`: **44**（全數為 `projected === threshold` 從舊 `'near'` 修正為 `'at'`，含 `IE-P3-001-AT-EXACT-42500` 與 `IE-TH-GOODS-AT-85000-EXACT`）
  - `unexpectedRegressions`: **0**｜`unexpectedUnresolved`: **0**｜`invariantChecks`: **4,500**（全過）
  - Metamorphic 變形測試：PASS｜Mutation 故意破壞測試：**7 / 7 攔截**
  - Migration & Rollback 雙向演練：PASS（`ok`、`corrupt-v2-preserved`、`unsupported-future-schema-preserved`）
- **本機單元測試**：`node --test tools/verify.mjs` → **23 / 23 PASS**（原 20 筆全留，新增 P3-001/跨年防護/嚴格 EUR 輸入、`v1 <-> v2` 無損投影、`offline.html` + `fixedHTML` 驗證）。
- **母版快軌全驗**：`node tools/verify-calc-app.mjs ie-vat-split --require-law-spec --smoke` → **PASS**（24 Oracles、R230 6/6 checks、byte-for-byte parity、`check-browser-policy`、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）。
- **Chrome 實機截圖與評審團 2.1 自評**（隔離 CDP，無 Edge，R221）：
  - **總分：95 / 100（PASS｜0 P0 / 0 P1 / 0 P2）**
  - 桌機 `1280×800`：`scrollW=1265 === clientW=1265`、`scrollH=833`（`shRatio=1.04`）、`headerH=44px`、`smallBtns=[]`。
  - 手機 `390×844`（VAT）：`scrollW=390 === clientW=390`、`headerH=44px`、`smallBtns=[]`。
  - 手機 `390×844`（Threshold `At threshold`）：`scrollW=390 === clientW=390`、`headerH=44px`、`smallBtns=[]`、`bd-cell` 單行不折字。
  - R203 核心任務最短路徑：含未稅拆算 1 步、門檻＋併入發票 2 步。
  - 動態確認：`42499 → Approaching (≥85%)`、`42500 → At threshold`、`42501 → Exceeds Threshold`；輸入 `-1` 正確顯示紅字並撤回 `—` 禁用匯出；舊 `v1` 重載無損遷移至 `v2` 且保留 `v1`。

## 發布與佇列狀態
- **版本狀態**：`v002 · Beta`（接續已發布之 `v001`；本機 commit 推送 `origin/main` 並透過 `publish-app.mjs ie-vat-split --sync --queue` 投遞 `directory-queue`）。
- **待後續獨立 R0 補充**：建議下次年度法規覆核時將既有保留之 **4.8% Livestock rate** 與 **calendar-year (Jan–Dec)** 口徑補寫入 `docs/LAW-SPEC.md` 並更新 `2027` 稅制年度。
