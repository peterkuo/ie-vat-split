# IE VAT & Threshold Calc

**IE VAT & Threshold Calc** (`ie-vat-split`) is a fast, 100% offline-capable Ireland VAT and registration threshold calculator for:

- **Ireland VAT Split**: `23%` Standard, `13.5%` Reduced, `9%` Second Reduced, `4.8%` Livestock, and collapsible `0%` Zero-rated supplies — supporting both **Exclusive → Inclusive (+VAT)** and **Inclusive → Exclusive (Extract VAT)** using exact integer euro cents (`net + vat === gross`).
- **VAT Registration Threshold Check**: Evaluates 12-month / annual or monthly (×12) taxable turnover against Ireland's Finance Act 2024 thresholds effective 1 January 2025 — **€42,500** for Services (and Mixed supplies with `< 90%` goods) and **€85,000** for Goods (`≥ 90%` of turnover), with optional current-invoice inclusion and `Date.UTC()` 30-day rule date projection.
- **Export & Print**: One-tap clipboard summary, UTF-8 BOM CSV export (formula-injection safe), and clean A4 printable report (`@media print`).

- **Live site (pending GH release)**: `https://peterkuo.github.io/ie-vat-split/`
- **Public directory**: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

## Platforms & Offline Use

- Works in modern browsers on iPhone, iPad, Android, and desktop.
- Add to Home Screen via Safari (Share → Add to Home Screen) or Chrome (⋮ → Install / Add to Home screen).
- Download `offline.html` from the `?` Help dialog (or press `Ctrl+S` / `⌘S`) for a zero-dependency single-file copy that runs offline without CDN requests.

## Languages & Region

- **Applicable region**: Ireland (`IE`) only (`data-region="IE"`).
- **Beta UI language**: English (`en`).

## Privacy & Disclaimer

- All calculations run locally in your browser. Settings are stored only in local browser `localStorage`; nothing is uploaded.
- Online page views on the official GitHub Pages host are counted anonymously via GoatCounter without URL query parameters or user inputs.
- **Disclaimer**: Local estimate only based on Ireland 2025–2026 rules (Irish Tax and Customs / Revenue). Not formal tax, legal, or accounting advice.

## Development

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
