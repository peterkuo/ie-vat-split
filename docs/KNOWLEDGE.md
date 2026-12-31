# ie-vat-split 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `ie-vat-split` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後維持 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- `docs/LAW-SPEC.md` 目前列出 `23% / 13.5% / 9% / 0%`，未列出既有保留且 Revenue.ie 2026 現行有效之 **4.8% Livestock rate**；本次依 SOP 零閹割原則保留 `4.8%` 並已另送提案建議後續法規覆核補齊。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為愛爾蘭（IE）個人工作者、接案者與小微企業提供零上傳、離線可用的 **VAT 含未稅快速拆算**（23% / 13.5% / 9% / 4.8% / 0%）與 **€42,500 服務／€85,000 貨品登記門檻即時檢核**。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定底線**：`index.html` 標註 `data-region="IE"`，`calc.js` 導出標準 `LAW_META` 並以 `Date.UTC()` 比對 `reviewDue`（逾期自動顯示低調黃條但維持開放試算）；主區旁與「？」內齊備免責三要素。
- **零尾差整數運算**：所有金額統一換算為整數歐分（BigInt euro cents，`HALF_UP`），反推強制滿足 `netCents + vatCents === grossCents`。
- **R127 單語極簡頂列與 R110/R053 雙導流**：Beta 期單語 `[en]` 強制隱藏 `#language`；`#moreApps` 只放「？」底部，`#share` 收於「？」頂端。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前須在 AI 內部完成「硬防線全綠 ⇄ 獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）」閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2027-01-01`｜**A 軌 `calculator-kit` 單一引擎架構**｜`calc.js` 已改為薄包裝層，所有稅額、捨入、門檻狀態（`below`/`near`/`at`/`over`）100% 委派 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)`（`calc-kit.js` + `calc-descriptor.js`）；零重複算式。
- `2027-01-01`｜**嚴格規則日期 `evaluationDate` 與日曆進度日期 `refDate` 分離**｜`descriptor.json` 之 `ruleSets` 嚴守半開區間 `[2025-01-01, 2027-01-01)`，顯式傳入跨年 `evaluationDate` 必拒算；UI 層預設傳入有效視窗基準日 `2026-06-15`，以便跨過 `reviewDue` 後依憲法保持開放參考試算並顯示 `#lawExpiredBanner` 黃條。
- `2027-01-01`｜**Revenue.ie 門檻口徑為 calendar-year (Jan–Dec)**｜2026-12-31 查證確認愛爾蘭門檻以日曆年度計算，非滾動 12 個月；UI 提示文案已同步更正，且 9% 稅率說明已補充 2026-07-01 起餐廳／外帶熱食／美髮永久適用。
- `2026-12-27`｜**Beta 期採單語 `[en]` 與未來轉正補語系**｜首版 UI 僅供英文 `[en]`（隱藏 `#language`），`tools/directory-names.json` 已備齊 18 語；轉正前須補齊全 18 語與 5 角色假人驗貨。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2027-01-01`｜**`IE-VAT-SPLIT-P3-001` 升格為引擎正式狀態 `'at'`**｜`projectedCents === thresholdCents` 時不再誤標 `Approaching (≥85%)`，改以精確整數比較 `projected * 100 >= threshold * 85` 嚴格區分 `below` / `near` / `at` / `over`，UI 以 `.is-at` 琥珀實框呈現。
- `2027-01-01`｜**無損 `v1 <-> v2` 狀態遷移與雙向回退**｜讀取既有 `ie-vat-split.state.v1` 唯讀無損升級至 `ie-vat-split.state.v2`（絕不覆蓋損壞或未來版本 `v2`），寫入時同步無損投影回 `v1`。
- `2027-01-01`｜**非法輸入即時撤回結果**｜輸入負數、超過 2 位小數、不規則逗號或 `> €100M` 時顯示紅字提示，衍生結果撤回顯示 `—` 並禁用匯出／複製／列印。

### 踩坑與解法
- `2027-01-01`｜**R202 列印 `[hidden]` 警告（`css-print-hidden-guard`）**｜`@media screen { [hidden] { display: none !important; } }` 不保護列印，於 `@media print` 頂端補回 `[hidden] { display: none !important; }` 後通過 strict lint（0 warn），同時保留雙表列印。
- `2027-01-01`｜**手機 3 欄 `.bd-cell` `+€427,000.00` 斷行**｜`@media (max-width: 600px)` 為 `.bd-cell strong` 設定 `white-space: nowrap; font-size: 0.78rem;` 並微縮內距，避免 `+` 單獨斷行。
- `2026-12-27`｜**手機安全區雙倍相加警告（R195）與 `file://` 複製備援**：`@media (max-width: 600px)` `--top-gap: 10px`；保留 `copyTextWithFallback()` `execCommand` 備援。

### 🚫 故意不做／已否決方案
- `2026-12-27`｜不做跨歐盟各國 OSS 稅率或完整 ROS VAT3 XML 申報表產生器；聚焦「單張愛爾蘭發票拆算＋登記門檻試算」80/20 核心痛點。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未壓縮條目）
