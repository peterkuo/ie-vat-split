'use strict';

// Single-engine adapter for Ireland VAT Split & Registration Thresholds (ie-vat-split).
// All statutory tax, rounding, conservation, and threshold rules are evaluated solely by
// CalculatorKit.createCalculatorEngine(CalculatorDescriptor) (calc-kit.js + calc-descriptor.js).

const _CK = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-kit.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorKit : null);

const _DESC = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-descriptor.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorDescriptor : null);

if (!_CK || !_DESC) {
  throw new Error('ie-vat-split: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
}

const _ENGINE = _CK.createCalculatorEngine(_DESC);
const _PARAMS = _DESC.params.ie2025_2026;
const DEFAULT_RULE_EVAL_DATE = '2026-06-15';

const LAW_META = Object.freeze({
  region: _DESC.LAW_META.region,
  taxYear: _DESC.LAW_META.taxYear,
  effectiveFrom: _DESC.LAW_META.effectiveFrom,
  effectiveTo: _DESC.LAW_META.effectiveTo,
  reviewDue: _DESC.LAW_META.reviewDue,
  authority: _DESC.LAW_META.authority,
  officialUrl: _DESC.LAW_META.officialUrl,
  timeZone: _DESC.LAW_META.timeZone
});

const STORAGE_KEYS = Object.freeze({
  language: 'ie-vat-split.language',
  stateV1: 'ie-vat-split.state.v1',
  stateV2: 'ie-vat-split.state.v2'
});

const VAT_RATES = Object.freeze(
  ['23', '13.5', '9', '4.8', '0'].map(rateStr => Object.freeze({
    pct: Number(rateStr),
    bps: Number(_PARAMS.vatRates[rateStr].bps),
    key: _PARAMS.vatRates[rateStr].key
  }))
);

const VALID_RATE_PCTS = Object.freeze(VAT_RATES.map(r => r.pct));

const THRESHOLD_SERVICES_CENTS = Number(_PARAMS.supplyThresholds.services.thresholdCents);
const THRESHOLD_GOODS_CENTS = Number(_PARAMS.supplyThresholds.goods.thresholdCents);
const MAX_CENTS = Number(_PARAMS.maxCents);

const SUPPLY_TYPES = Object.freeze({
  services: Object.freeze({ thresholdCents: Number(_PARAMS.supplyThresholds.services.thresholdCents) }),
  goods: Object.freeze({ thresholdCents: Number(_PARAMS.supplyThresholds.goods.thresholdCents) }),
  mixed: Object.freeze({ thresholdCents: Number(_PARAMS.supplyThresholds.mixed.thresholdCents) })
});

function parseUtcDate(isoStr) {
  const parsed = _CK.parseStrictIsoDate(typeof isoStr === 'string' ? isoStr : '');
  if (parsed.status !== 'ok') return null;
  return parsed.value.dayIndex * 86_400_000;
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

function clampCents(cents, fallbackCents = 0) {
  const n = Number(cents);
  if (!Number.isFinite(n)) return fallbackCents;
  if (n <= 0) return 0;
  if (n >= MAX_CENTS) return MAX_CENTS;
  return Number(_CK.roundMajorNumberToMinorBigInt(n, 0, 'HALF_UP'));
}

function toCents(euros, fallbackCents = 0) {
  if (euros === '' || euros === null || euros === undefined) return fallbackCents;
  if (typeof euros === 'string') {
    const parsed = _CK.parseStrictInputNumber(euros, {
      digits: 2,
      decimal: '.',
      group: ',',
      allowGrouping: true,
      signed: false,
      min: 0n,
      max: BigInt(MAX_CENTS)
    });
    if (parsed.status === 'ok') return Number(parsed.value);
    const n = Number(euros.replaceAll(',', '').trim());
    if (!Number.isFinite(n)) return fallbackCents;
    if (n <= 0) return 0;
    if (n * 100 >= MAX_CENTS) return MAX_CENTS;
    return Number(_CK.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP'));
  }
  const n = Number(euros);
  if (!Number.isFinite(n)) return fallbackCents;
  if (n <= 0) return 0;
  const minor = _CK.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP');
  if (minor > BigInt(MAX_CENTS)) return MAX_CENTS;
  if (minor < 0n) return 0;
  return Number(minor);
}

function parseStrictEurCents(raw) {
  const parsed = _CK.parseStrictInputNumber(String(raw ?? ''), {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    signed: false,
    min: 0n,
    max: BigInt(MAX_CENTS)
  });
  if (parsed.status === 'missing') return { status: 'missing', cents: 0, reason: 'empty' };
  if (parsed.status !== 'ok') return { status: parsed.status, cents: null, reason: parsed.reason };
  return { status: 'ok', cents: Number(parsed.value), reason: null };
}

function fromCents(cents) {
  return clampCents(cents, 0) / 100;
}

function centsToEngineStr(cents) {
  return _CK.formatMinorToDecimalString(BigInt(clampCents(cents, 0)), 2, '.');
}

function normalizeConfig(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const tab = src.tab === 'threshold' ? 'threshold' : 'vat';
  const amountCents = clampCents(src.amountCents, 100_000);
  const vatRate = VALID_RATE_PCTS.includes(Number(src.vatRate)) ? Number(src.vatRate) : 23;
  const vatDir = src.vatDir === 'incl' ? 'incl' : 'excl';
  const supplyType = Object.hasOwn(SUPPLY_TYPES, src.supplyType) ? src.supplyType : 'services';
  const periodMode = src.periodMode === 'monthly' ? 'monthly' : 'annual';
  const turnoverCents = clampCents(src.turnoverCents, 3_600_000);
  const includeInvoice = Boolean(src.includeInvoice);
  const refDate = parseUtcDate(src.refDate) !== null ? String(src.refDate).trim() : DEFAULT_RULE_EVAL_DATE;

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

function configToEngineInput(cfg) {
  return {
    amount: centsToEngineStr(cfg.amountCents),
    vatRate: String(cfg.vatRate),
    vatDir: cfg.vatDir,
    supplyType: cfg.supplyType,
    periodMode: cfg.periodMode,
    turnover: centsToEngineStr(cfg.turnoverCents),
    includeInvoice: Boolean(cfg.includeInvoice)
  };
}

function runEngineForConfig(cfg, options = {}) {
  const evalDate = options && Object.hasOwn(options, 'evaluationDate') && options.evaluationDate !== undefined
    ? options.evaluationDate
    : DEFAULT_RULE_EVAL_DATE;
  return _ENGINE.evaluate(configToEngineInput(cfg), { evaluationDate: evalDate });
}

function extractVatResult(cfg, outs) {
  const netCents = Number(outs.vatNet);
  const vatCents = Number(outs.vatTax);
  const grossCents = Number(outs.vatGross);
  return {
    ratePct: cfg.vatRate,
    rateKey: String(outs.vatRateKey),
    rateBps: Number(outs.vatRateBps),
    direction: cfg.vatDir,
    netCents,
    vatCents,
    grossCents,
    effectiveSharePct: grossCents > 0 ? (vatCents / grossCents) * 100 : 0,
    effectiveShareBps: Number(outs.vatEffectiveShareBps)
  };
}

function extractThresholdResult(cfg, outs) {
  const thresholdCents = Number(outs.thresholdLimit);
  const projectedCents = Number(outs.projectedTurnover);
  const ratio = thresholdCents > 0 ? projectedCents / thresholdCents : 0;
  const progressPct = Math.min(100, Math.max(0, ratio * 100));
  return {
    supplyType: cfg.supplyType,
    periodMode: cfg.periodMode,
    baseInputCents: clampCents(cfg.turnoverCents, 0),
    annualizedBaseCents: Number(outs.annualizedBase),
    invoiceAddedCents: Number(outs.invoiceAdded),
    projectedCents,
    thresholdCents,
    remainingCents: Number(outs.remainingCents),
    excessCents: Number(outs.excessCents),
    ratio,
    progressPct,
    status: String(outs.thresholdStatus),
    isAtThreshold: Boolean(outs.isAtThreshold),
    isOverThreshold: Boolean(outs.isOverThreshold),
    isNearThreshold: Boolean(outs.isNearThreshold),
    impliedMonthlyMaxCents: Number(outs.impliedMonthlyCap),
    yearInfo: getCalendarYearProgress(cfg.refDate)
  };
}

function calculateVat(amountCentsInput, rateInput = 23, dir = 'excl', options = {}) {
  const cfg = normalizeConfig({
    amountCents: clampCents(amountCentsInput, 0),
    vatRate: VALID_RATE_PCTS.includes(Number(rateInput)) ? Number(rateInput) : 23,
    vatDir: dir === 'incl' ? 'incl' : 'excl'
  });
  const res = runEngineForConfig(cfg, options);
  if (!res.actionsAllowed) {
    throw new Error(`VAT calculation blocked: ${res.reason}`);
  }
  return extractVatResult(cfg, res.snapshot.outputs);
}

function calculateThreshold(cfgInput, vatResult, options = {}) {
  const cfg = normalizeConfig({
    ...cfgInput,
    amountCents: vatResult ? (vatResult.direction === 'incl' ? vatResult.grossCents : vatResult.netCents) : cfgInput?.amountCents,
    vatRate: vatResult ? vatResult.ratePct : cfgInput?.vatRate,
    vatDir: vatResult ? vatResult.direction : cfgInput?.vatDir
  });
  const res = runEngineForConfig(cfg, options);
  if (!res.actionsAllowed) {
    throw new Error(`Threshold calculation blocked: ${res.reason}`);
  }
  return extractThresholdResult(cfg, res.snapshot.outputs);
}

function evaluateCalculation(input, options = {}) {
  const cfg = normalizeConfig(input);
  const res = runEngineForConfig(cfg, options);
  if (!res.actionsAllowed) {
    return {
      config: cfg,
      vat: null,
      threshold: null,
      snapshot: null,
      ruleSetId: res.ruleSetId || null,
      actionsAllowed: false,
      errorField: res.errorField || null,
      reason: res.reason || 'calculation-blocked'
    };
  }
  const outs = res.snapshot.outputs;
  return {
    config: cfg,
    vat: extractVatResult(cfg, outs),
    threshold: extractThresholdResult(cfg, outs),
    snapshot: res.snapshot,
    ruleSetId: res.ruleSetId,
    actionsAllowed: true,
    errorField: null,
    reason: null
  };
}

// Lossless v1 <-> v2 state schema adapters (preserves legacy ie-vat-split.state.v1).
function transformStateV1ToV2(rawV1) {
  if (!rawV1 || typeof rawV1 !== 'object' || Array.isArray(rawV1)) {
    throw new TypeError('Invalid v1 state object');
  }
  const cfg = normalizeConfig(rawV1);
  return {
    schemaVersion: 2,
    tab: cfg.tab,
    amountCents: cfg.amountCents,
    vatRate: cfg.vatRate,
    vatDir: cfg.vatDir,
    supplyType: cfg.supplyType,
    periodMode: cfg.periodMode,
    turnoverCents: cfg.turnoverCents,
    includeInvoice: cfg.includeInvoice,
    refDate: cfg.refDate
  };
}

function isValidStateV2(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  if (raw.schemaVersion !== 2) return false;
  if (!['vat', 'threshold'].includes(raw.tab)) return false;
  if (!Number.isSafeInteger(raw.amountCents) || raw.amountCents < 0 || raw.amountCents > MAX_CENTS) return false;
  if (!VALID_RATE_PCTS.includes(Number(raw.vatRate))) return false;
  if (!['excl', 'incl'].includes(raw.vatDir)) return false;
  if (!Object.hasOwn(SUPPLY_TYPES, raw.supplyType)) return false;
  if (!['annual', 'monthly'].includes(raw.periodMode)) return false;
  if (!Number.isSafeInteger(raw.turnoverCents) || raw.turnoverCents < 0 || raw.turnoverCents > MAX_CENTS) return false;
  if (typeof raw.includeInvoice !== 'boolean') return false;
  if (parseUtcDate(raw.refDate) === null) return false;
  return true;
}

function projectStateV2ToV1(rawV2) {
  if (!isValidStateV2(rawV2)) return { lossless: false, v1State: null };
  return {
    lossless: true,
    v1State: {
      schemaVersion: 1,
      tab: rawV2.tab,
      amountCents: rawV2.amountCents,
      vatRate: rawV2.vatRate,
      vatDir: rawV2.vatDir,
      supplyType: rawV2.supplyType,
      periodMode: rawV2.periodMode,
      turnoverCents: rawV2.turnoverCents,
      includeInvoice: rawV2.includeInvoice,
      refDate: rawV2.refDate
    }
  };
}

function escapeCsvCell(value) {
  return _CK.formatCsvCell(value);
}

function buildCsvReport(evalRes) {
  const v = evalRes.vat;
  const th = evalRes.threshold;
  const moneyCell = cents => ({ kind: 'validated-number', minor: BigInt(clampCents(cents, 0)), digits: 2 });
  const fmt = cents => _CK.formatMinorToDecimalString(BigInt(clampCents(cents, 0)), 2, '.');
  const rows = [
    ['Section', 'Item', 'Value', 'Unit / Notes'],
    ['Metadata', 'Region', LAW_META.region, LAW_META.authority],
    ['Metadata', 'Tax Year', LAW_META.taxYear, 'Effective from ' + LAW_META.effectiveFrom],
    ['Metadata', 'Rule Set', evalRes.ruleSetId || 'ie-2025-2026', 'calculator-kit deterministic engine'],
    ['VAT Split', 'Rate', v.ratePct + '%', v.rateKey],
    ['VAT Split', 'Direction', v.direction === 'excl' ? 'Excl. to Incl.' : 'Incl. to Excl.', 'Integer cents (HALF_UP)'],
    ['VAT Split', 'Net (Excl. VAT)', moneyCell(v.netCents), 'EUR'],
    ['VAT Split', 'VAT Amount', moneyCell(v.vatCents), 'EUR'],
    ['VAT Split', 'Gross (Incl. VAT)', moneyCell(v.grossCents), 'EUR'],
    ['Threshold', 'Supply Type', th.supplyType, 'Threshold EUR ' + fmt(th.thresholdCents)],
    ['Threshold', 'Projected Annual Turnover', moneyCell(th.projectedCents), 'EUR'],
    ['Threshold', 'Status', th.status, th.status === 'over' ? 'Excess EUR ' + fmt(th.excessCents) : th.status === 'at' ? 'Exactly at threshold' : 'Remaining EUR ' + fmt(th.remainingCents)],
    ['Threshold', 'Reference Date', th.yearInfo.isoDate, '30-day rule target ' + th.yearInfo.registrationDueBy]
  ];
  return _CK.serializeCsvWithBom(rows);
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    STORAGE_KEYS,
    DEFAULT_RULE_EVAL_DATE,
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
    parseStrictEurCents,
    clampCents,
    fromCents,
    normalizeConfig,
    transformStateV1ToV2,
    isValidStateV2,
    projectStateV2ToV1,
    calculateVat,
    calculateThreshold,
    evaluateCalculation,
    escapeCsvCell,
    buildCsvReport
  };
}
