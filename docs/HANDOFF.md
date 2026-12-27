# ie-vat-split 接手紀錄

## 專案定位與地區標記
- **產品名稱**：IE VAT & Threshold Calc（中文：愛爾蘭 VAT 拆算與登記門檻）
- **Slug / Repo**：`ie-vat-split` / `peterkuo/ie-vat-split`（**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`IE`**（`index.html` 標記 `data-region="IE"`）。
- **語系政策（Beta 期）**：依 `R127` 採單語 `[en]`（`<header>` 與「？」內皆強制隱藏 `#language` 選單）；`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並註明適用愛爾蘭（IE）。轉正式版（移除 `Beta`）前依 `languages.md` 補齊全 18 語系 UI 與 Persona QA。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調純文字顯示 `v001 · Beta by TaiOne`）。

## 核心功能與雙導流規範
- **愛爾蘭 VAT 含未稅拆算（`calc.js`）**：
  - 支援 **23%**（Standard）、**13.5%**（Reduced）、**9%**（Second Reduced）、**4.8%**（Livestock），並收折 **0%**（Zero-rated）補充選項；支援 **Excl. → Incl. (+VAT)** 與 **Incl. → Excl. (Extract)** 雙向拆算。
  - 金額一律以整數歐分（integer euro cents）運算，反向抽稅強制滿足 `netCents + vatCents === grossCents` 零尾差守恆。
- **愛爾蘭 VAT 登記門檻檢核**：
  - 依 2025 年 1 月 1 日起生效之 Finance Act 2024 規定：**Services €42,500**、**Goods（≥90% 營業額）€85,000**、**Mixed（<90% 貨品）€42,500**。
  - 支援 **12-Month / Annual** 與 **Monthly Avg (×12)** 切換、一鍵勾選將當前發票未稅金額納入營業額，並以 `Date.UTC()` 計算日曆年度剩餘天數與 30 天登記規定期限。
- **匯出、列印與復原**：一鍵複製摘要（含 `file://` `execCommand` 備援）、UTF-8 BOM ＋防公式注入 CSV 匯出、`@media print` A4 潔淨報表、`Load example` / `Reset` 皆附 4.2 秒 `popover="manual"` Toast Undo。
- **雙導流按鈕**：`#moreApps` 固定置於「？」彈窗底部（`#feedback` 旁），主頁絕無外連；`#share` 依 R053 純個人試算工具分流置於「？」彈窗頂端。

## 法規常數 `LAW_META` 與免責三要素（R130）
- `calc.js` 導出 `LAW_META = { region: 'IE', taxYear: '2025-2026', effectiveFrom: '2025-01-01', reviewDue: '2027-01-01', authority: 'Irish Tax and Customs (Revenue)', officialUrl: 'https://www.revenue.ie/en/vat/index.aspx' }`。
- 若系統 UTC 日期跨過 `reviewDue`，主頁自動顯示低調黃色警示條 `#lawExpiredBanner`，並保持開放試算。
- 主結果區下方 `#disclaimerShort` 與「？」彈窗內皆齊備免責三要素（僅供本機試算參考／非正式法律或稅務意見／2025–2026 年度與 Revenue.ie 來源）。

## 本機驗收、評審團 2.1 分數與品質閘門結果
- **評審團 2.1 最終分數**：**94 / 100（PASS｜零 P0 / 零 P1 / 零 P2）**
  - Round 1（92/100）提出 3 項 P2 精修（桌機首屏全收、複製 `file://` 備援、手機分頁單行＋全分頁重設／載入範例＋44px `#undoBtn`），Round 2 複驗全數閉合達 **94/100**。
  - 合規底線燈號：`R105` / `R110` / `R099` / `R053` / `R127` / `R130` / `R161` / `R170` 全數 **Pass**。
- `node tools/icons.mjs`：PASS（產出 180 / 192 / 512 自訂翡翠綠＋暖象牙白幾合 PNG 圖示）。
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，建置 `offline.html`）。
- `node --test tools/verify.mjs`：PASS（20/20，含 `LAW_META`、`reviewDue` 跨年度測試、23%/13.5%/9%/4.8%/0% 零尾差測試、€42,500/€85,000 門檻與 `Date.UTC()`、CSV BOM＋防公式注入、單語 `[en]` 回退、18 語 `directory-names.json`、SW 與離線白名單）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs ie-vat-split --strict`：PASS（0 error, 0 warn）。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs ie-vat-split`：PASS（8/8 gates）。
- 無頭 Edge 隔離 Context 實機量測：
  - 桌機 `1280×800`：`scrollW=1265 === clientW=1265`、`headerHeight=44px`、`shRatio=1.05`、`smallBtns=[]`。
  - 手機 `390×844`（VAT 分頁）：`scrollW=390 === clientW=390`、`headerHeight=44px`、`shRatio=1.18`、`smallBtns=[]`。
  - 手機 `390×844`（Threshold 分頁）：`scrollW=390 === clientW=390`、`headerHeight=44px`、`shRatio=1.22`、`smallBtns=[]`。

## 公開清單 18 語系一句話簡介草稿（R040）
- `en`: Calculate Ireland 23%, 13.5%, 9% & 4.8% VAT splits and check €42,500 services / €85,000 goods registration thresholds offline.
- `zh-TW`: 離線拆算愛爾蘭 23%／13.5%／9%／4.8% VAT 含未稅金額，並檢核 €42,500 服務與 €85,000 貨品登記門檻。
- `zh-CN`: 离线拆算爱尔兰 23%/13.5%/9%/4.8% VAT 含未税金额，并核验 €42,500 服务与 €85,000 货品登记门槛。
- `ja`: アイルランドのVAT（23%・13.5%・9%・4.8%）内税・外税計算と€42,500/€85,000登録閾値チェック。
- `ko`: 아일랜드 VAT(23%·13.5%·9%·4.8%) 역산 및 €42,500·€85,000 등록 기준을 오프라인으로 확인합니다.
- `es`: Calcula el IVA de Irlanda (23%, 13,5%, 9% y 4,8%) y comprueba los umbrales de registro de €42.500 y €85.000 sin conexión.
- `pt`: Calcule o IVA da Irlanda (23%, 13,5%, 9% e 4,8%) e verifique os limites de registo de €42.500 e €85.000 offline.
- `fr`: Calculez la TVA irlandaise (23 %, 13,5 %, 9 %, 4,8 %) et vérifiez les seuils d'enregistrement de 42 500 € et 85 000 € hors ligne.
- `de`: Irische MwSt. (23 %, 13,5 %, 9 %, 4,8 %) netto/brutto berechnen und die Registrierungsgrenzen €42.500 / €85.000 offline prüfen.
- `it`: Calcola l'IVA irlandese (23%, 13,5%, 9%, 4,8%) e verifica le soglie di registrazione di €42.500 e €85.000 offline.
- `ru`: Расчёт ирландского НДС (23%, 13,5%, 9%, 4,8%) и проверка порогов регистрации €42 500 и €85 000 офлайн.
- `tr`: İrlanda KDV oranlarını (%23, %13,5, %9, %4,8) hesaplayın ve €42.500 / €85.000 kayıt eşiklerini çevrimdışı kontrol edin.
- `ar`: احسب ضريبة القيمة المضافة الأيرلندية (23% و13.5% و9% و4.8%) وتحقق من حدي التسجيل €42,500 و€85,000 دون اتصال.
- `hi`: आयरलैंड VAT (23%, 13.5%, 9%, 4.8%) की गणना करें और €42,500 व €85,000 पंजीकरण सीमा ऑफ़लाइन जाँचें।
- `bn`: আয়ারল্যান্ডের VAT (২৩%, ১৩.৫%, ৯%, ৪.৮%) হিসাব করুন এবং €42,500 ও €85,000 নিবন্ধন সীমা অফলাইনে যাচাই করুন।
- `id`: Hitung PPN Irlandia (23%, 13,5%, 9%, 4,8%) dan cek ambang batas pendaftaran €42.500 / €85.000 secara offline.
- `vi`: Tính tách thuế GTGT Ireland (23%, 13,5%, 9%, 4,8%) và kiểm tra ngưỡng đăng ký €42.500 / €85.000 ngoại tuyến.
- `th`: คำนวณ VAT ไอร์แลนด์ (23%, 13.5%, 9%, 4.8%) และตรวจสอบเกณฑ์จดทะเบียน €42,500 / €85,000 แบบออฟไลน์

## GitHub 儲存庫、Pages 與公開目錄狀態
- **本機 Git**：已初始化 `main` 分支並完成乾淨本機提交（`v001 · Beta`）。
- **待辦（GH 單線解耦）**：**待 GH 發布員統一建倉（`peterkuo/ie-vat-split`，Public）、推送 `main`、啟用 GitHub Pages（`main` `/` 根目錄）與投遞 `directory-queue`（標註 `data-region="IE"`、`Beta` 標籤）**。
- **預計 Pages 正式網址**：`https://peterkuo.github.io/ie-vat-split/`
- **Local 測試清單**：已透過 `catalog.mjs --add ie-vat-split "IE VAT & Threshold Calc"` 登記。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T14:49:20.427Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ie-vat-split（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ie-vat-split/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ie-vat-split --sync --queue` 投遞至 `webApps` 待合批收錄。
