'use strict';

// Ireland VAT Split (23% / 13.5% / 9% / 4.8% / 0%) & Registration Threshold (€42,500 / €85,000) engine.
// Based on Irish Tax and Customs (Revenue.ie) & Finance Act 2024 (thresholds effective 1 January 2025).
// All monetary math uses integer euro cents to prevent floating-point rounding drift.

const LAW_META = Object.freeze({
  region: 'IE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Irish Tax and Customs (Revenue)',
  officialUrl: 'https://www.revenue.ie/en/vat/index.aspx'
});

const VAT_RATES = Object.freeze([
  Object.freeze({ pct: 23, bps: 2300, key: 'standard' }),
  Object.freeze({ pct: 13.5, bps: 1350, key: 'reduced' }),
  Object.freeze({ pct: 9, bps: 900, key: 'secondReduced' }),
  Object.freeze({ pct: 4.8, bps: 480, key: 'livestock' }),
  Object.freeze({ pct: 0, bps: 0, key: 'zero' })
]);

const VALID_RATE_PCTS = Object.freeze(VAT_RATES.map(r => r.pct));

const THRESHOLD_SERVICES_CENTS = 4_250_000; // €42,500.00
const THRESHOLD_GOODS_CENTS = 8_500_000;    // €85,000.00
const MAX_CENTS = 10_000_000_000;           // €100,000,000.00

const SUPPLY_TYPES = Object.freeze({
  services: Object.freeze({ thresholdCents: THRESHOLD_SERVICES_CENTS }),
  goods: Object.freeze({ thresholdCents: THRESHOLD_GOODS_CENTS }),
  mixed: Object.freeze({ thresholdCents: THRESHOLD_SERVICES_CENTS })
});

function parseUtcDate(isoStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const ms = Date.UTC(year, month, day);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
    return null;
  }
  return ms;
}

function formatUtcIso(ms) {
  const d = new Date(ms);
  const y = String(d.getUTCFullYear()).padStart(4, '0');
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isLawReviewExpired(nowDate = new Date()) {
  const dueMs = parseUtcDate(LAW_META.reviewDue);
  if (dueMs === null) return false;
  const d = nowDate instanceof Date && !Number.isNaN(nowDate.getTime()) ? nowDate : new Date();
  const todayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayMs > dueMs;
}

function addUtcDays(isoStr, days) {
  const baseMs = parseUtcDate(isoStr);
  if (baseMs === null) return null;
  return formatUtcIso(baseMs + Math.trunc(days) * 86_400_000);
}

function getCalendarYearProgress(isoStr) {
  const baseMs = parseUtcDate(isoStr) ?? Date.UTC(2026, 0, 1);
  const d = new Date(baseMs);
  const year = d.getUTCFullYear();
  const startMs = Date.UTC(year, 0, 1);
  const endMs = Date.UTC(year, 11, 31);
  const totalDays = Math.round((endMs - startMs) / 86_400_000) + 1;
  const elapsedDays = Math.round((baseMs - startMs) / 86_400_000) + 1;
  const remainingDays = Math.max(0, totalDays - elapsedDays);
  const registrationDueBy = formatUtcIso(baseMs + 30 * 86_400_000);
  return {
    year,
    isoDate: formatUtcIso(baseMs),
    elapsedDays,
    remainingDays,
    totalDays,
    registrationDueBy
  };
}

function toCents(euros, fallbackCents = 0) {
  if (euros === '' || euros === null || euros === undefined) return fallbackCents;
  const n = Number(euros);
  if (!Number.isFinite(n)) return fallbackCents;
  return Math.min(MAX_CENTS, Math.max(0, Math.round(n * 100)));
}

function clampCents(cents, fallbackCents = 0) {
  const n = Number(cents);
  if (!Number.isFinite(n)) return fallbackCents;
  return Math.min(MAX_CENTS, Math.max(0, Math.round(n)));
}

function fromCents(cents) {
  return clampCents(cents, 0) / 100;
}

function normalizeConfig(input = {}) {
  const tab = input.tab === 'threshold' ? 'threshold' : 'vat';
  const amountCents = clampCents(input.amountCents, 100_000); // default €1,000.00
  const vatRate = VALID_RATE_PCTS.includes(Number(input.vatRate)) ? Number(input.vatRate) : 23;
  const vatDir = input.vatDir === 'incl' ? 'incl' : 'excl';
  const supplyType = Object.hasOwn(SUPPLY_TYPES, input.supplyType) ? input.supplyType : 'services';
  const periodMode = input.periodMode === 'monthly' ? 'monthly' : 'annual';
  const turnoverCents = clampCents(input.turnoverCents, 3_600_000); // default €36,000.00
  const includeInvoice = Boolean(input.includeInvoice);
  const refDate = parseUtcDate(input.refDate) !== null ? String(input.refDate).trim() : '2026-06-15';

  return {
    tab,
    amountCents,
    vatRate,
    vatDir,
    supplyType,
    periodMode,
    turnoverCents,
    includeInvoice,
    refDate
  };
}

function calculateVat(amountCentsInput, rateInput = 23, dir = 'excl') {
  const amountCents = clampCents(amountCentsInput, 0);
  const rateObj = VAT_RATES.find(r => r.pct === Number(rateInput)) || VAT_RATES[0];
  const direction = dir === 'incl' ? 'incl' : 'excl';

  let netCents = 0;
  let vatCents = 0;
  let grossCents = 0;

  if (direction === 'excl') {
    netCents = amountCents;
    vatCents = Math.round((netCents * rateObj.bps) / 10_000);
    grossCents = netCents + vatCents;
  } else {
    grossCents = amountCents;
    netCents = Math.round((grossCents * 10_000) / (10_000 + rateObj.bps));
    vatCents = grossCents - netCents;
  }

  return {
    ratePct: rateObj.pct,
    rateKey: rateObj.key,
    rateBps: rateObj.bps,
    direction,
    netCents,
    vatCents,
    grossCents,
    effectiveSharePct: grossCents > 0 ? (vatCents / grossCents) * 100 : 0
  };
}

function calculateThreshold(cfg, vatResult) {
  const supplyType = Object.hasOwn(SUPPLY_TYPES, cfg.supplyType) ? cfg.supplyType : 'services';
  const thresholdCents = SUPPLY_TYPES[supplyType].thresholdCents;
  const periodMode = cfg.periodMode === 'monthly' ? 'monthly' : 'annual';
  const baseInputCents = clampCents(cfg.turnoverCents, 0);
  const annualizedBaseCents = periodMode === 'monthly'
    ? Math.min(MAX_CENTS, baseInputCents * 12)
    : baseInputCents;
  const invoiceAddedCents = cfg.includeInvoice && vatResult ? vatResult.netCents : 0;
  const projectedCents = Math.min(MAX_CENTS, annualizedBaseCents + invoiceAddedCents);

  const deltaCents = thresholdCents - projectedCents;
  const ratio = thresholdCents > 0 ? projectedCents / thresholdCents : 0;
  const progressPct = Math.min(100, Math.max(0, ratio * 100));

  let status = 'below';
  if (projectedCents > thresholdCents) status = 'over';
  else if (ratio >= 0.85) status = 'near';

  const yearInfo = getCalendarYearProgress(cfg.refDate);
  const impliedMonthlyMaxCents = Math.floor(thresholdCents / 12);

  return {
    supplyType,
    periodMode,
    baseInputCents,
    annualizedBaseCents,
    invoiceAddedCents,
    projectedCents,
    thresholdCents,
    remainingCents: Math.max(0, deltaCents),
    excessCents: Math.max(0, -deltaCents),
    ratio,
    progressPct,
    status,
    impliedMonthlyMaxCents,
    yearInfo
  };
}

function evaluateCalculation(input) {
  const cfg = normalizeConfig(input);
  const vat = calculateVat(cfg.amountCents, cfg.vatRate, cfg.vatDir);
  const threshold = calculateThreshold(cfg, vat);
  return { config: cfg, vat, threshold };
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\r\n]/.test(str)) {
    return '"' + str.replaceAll('"', '""') + '"';
  }
  return str;
}

function buildCsvReport(evalRes) {
  const v = evalRes.vat;
  const th = evalRes.threshold;
  const fmt = cents => (cents / 100).toFixed(2);
  const rows = [
    ['Section', 'Item', 'Value', 'Unit / Notes'],
    ['Metadata', 'Region', LAW_META.region, LAW_META.authority],
    ['Metadata', 'Tax Year', LAW_META.taxYear, 'Effective from ' + LAW_META.effectiveFrom],
    ['VAT Split', 'Rate', v.ratePct + '%', v.rateKey],
    ['VAT Split', 'Direction', v.direction === 'excl' ? 'Excl. to Incl.' : 'Incl. to Excl.', 'Integer cents'],
    ['VAT Split', 'Net (Excl. VAT)', fmt(v.netCents), 'EUR'],
    ['VAT Split', 'VAT Amount', fmt(v.vatCents), 'EUR'],
    ['VAT Split', 'Gross (Incl. VAT)', fmt(v.grossCents), 'EUR'],
    ['Threshold', 'Supply Type', th.supplyType, 'Threshold EUR ' + fmt(th.thresholdCents)],
    ['Threshold', 'Projected Annual Turnover', fmt(th.projectedCents), 'EUR'],
    ['Threshold', 'Status', th.status, th.status === 'over' ? 'Excess EUR ' + fmt(th.excessCents) : 'Remaining EUR ' + fmt(th.remainingCents)],
    ['Threshold', 'Reference Date', th.yearInfo.isoDate, '30-day rule target ' + th.yearInfo.registrationDueBy]
  ];
  return '\uFEFF' + rows.map(row => row.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    VAT_RATES,
    VALID_RATE_PCTS,
    THRESHOLD_SERVICES_CENTS,
    THRESHOLD_GOODS_CENTS,
    MAX_CENTS,
    SUPPLY_TYPES,
    parseUtcDate,
    formatUtcIso,
    isLawReviewExpired,
    addUtcDays,
    getCalendarYearProgress,
    toCents,
    clampCents,
    fromCents,
    normalizeConfig,
    calculateVat,
    calculateThreshold,
    evaluateCalculation,
    escapeCsvCell,
    buildCsvReport
  };
}
