# LAW-SPEC: Ireland 2026 VAT Split & Registration Thresholds (`ie-vat-split`)

## 1. Metadata & Effective Window
- **App Slug**: `ie-vat-split`
- **Jurisdiction**: Ireland (IE — Office of the Revenue Commissioners)
- **Statute / Scheme**: Value-Added Tax Consolidation Act 2010 — 2026 VAT Rates (23% Standard, 13.5% Reduced, 9% Second Reduced incl. Food/Hairdressing from 1 July 2026, 0% Zero) & Registration Thresholds (€42,500 Services / €85,000 Goods)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Office of the Revenue Commissioners (Ireland) | VAT Registration Thresholds (€42,500 Services / €85,000 Goods) | https://www.revenue.ie/en/vat/vat-registration/who-should-register-for-vat/vat-thresholds.aspx |
| S2 | Government of Ireland (Gov.ie) | Budget 2026 VAT Measures — Standard 23%, Reduced 13.5%, Permanent 9% Hospitality Food & Hairdressing from 1 July 2026 | https://www.gov.ie/en/department-of-finance/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `amountEur` | number | `>= 0` | `1000` | Net amount (`add_vat`) or gross VAT-inclusive amount (`extract_vat`). |
| `mode` | enum | `add_vat` \| `extract_vat` | `add_vat` | Direction of VAT calculation. |
| `vatRatePct` | enum | `23` \| `13.5` \| `9` \| `0` | `23` | Irish statutory VAT rate percentage. |
| `annualTurnoverEur` | number | `>= 0` | `50000` | Annual VAT-exclusive turnover for registration threshold check (`€42,500` services / `€85,000` goods). |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **VAT Rates**: Standard **`23%`**; Reduced **`13.5%`** (construction, hotels/accommodation); Second Reduced **`9%`** (energy; permanently expanded to restaurant/catering food, hot takeaway, and hairdressing from **2026-07-01**); Zero **`0%`**.
2. **Registration Thresholds**: **`€42,500`** (services) and **`€85,000`** (goods, or mixed with >=90% goods).

### 3.3 Exact Calculation Algorithm
```text
rate = vatRatePct / 100
if mode == 'add_vat':
  netEur = round2(amountEur)
  vatEur = round2(netEur * rate)
  grossEur = round2(netEur + vatEur)
else:
  grossEur = round2(amountEur)
  netEur = round2(grossEur / (1 + rate))
  vatEur = round2(grossEur - netEur)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Standard 23% add VAT on €1,000 net -> VAT €230.00, gross €1,230.00)**: `amountEur=1000, mode=add_vat, vatRatePct=23, netEur=1000, vatEur=230, grossEur=1230` (S2).
2. **Case 2 (Standard 23% extract VAT from €1,230 gross -> net €1,000.00, VAT €230.00)**: `amountEur=1230, mode=extract_vat, vatRatePct=23, netEur=1000, vatEur=230, grossEur=1230` (S2).
3. **Case 3 (Reduced 13.5% add VAT on €1,000 net -> VAT €135.00, gross €1,135.00)**: `amountEur=1000, mode=add_vat, vatRatePct=13.5, netEur=1000, vatEur=135, grossEur=1135` (S2).
4. **Case 4 (Second Reduced 9% hospitality food add VAT on €200 net -> VAT €18.00, gross €218.00)**: `amountEur=200, mode=add_vat, vatRatePct=9, netEur=200, vatEur=18, grossEur=218` (S2).
5. **Case 5 (Registration thresholds: Services €45,000 > €42,500 mandatory; Goods €80,000 <= €85,000 exempt)**: `servicesThreshold=42500, goodsThreshold=85000, services45kMandatory=true, goods80kMandatory=false` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Ireland 2026 VAT rates (23%/13.5%/9% incl. July 2026 hospitality food/hairdressing/0%) and registration thresholds (€42,500/€85,000) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js matches 23%/13.5%/9%/0% rates and €42,500/€85,000 thresholds, with July 2026 9% hospitality note); upgraded to R0-VERIFIED. | S1, S2 |
