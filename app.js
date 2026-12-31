'use strict';

const el = id => document.getElementById(id);
const storageKey = STORAGE_KEYS.language;
const stateKeyV1 = STORAGE_KEYS.stateV1;
const stateKeyV2 = STORAGE_KEYS.stateV2;
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  tab: 'vat',
  amountCents: 100_000,     // €1,000.00
  vatRate: 23,
  vatDir: 'excl',
  supplyType: 'services',
  periodMode: 'annual',
  turnoverCents: 3_600_000, // €36,000.00
  includeInvoice: false,
  refDate: formatUtcIso(Date.now())
});

const SAMPLE_STATE = Object.freeze({
  tab: 'vat',
  amountCents: 245_000,     // €2,450.00
  vatRate: 13.5,
  vatDir: 'excl',
  supplyType: 'services',
  periodMode: 'annual',
  turnoverCents: 4_100_000, // €41,000.00
  includeInvoice: true,
  refDate: formatUtcIso(Date.now())
});

let state = loadState();
let amountInvalid = false;
let turnoverInvalid = false;
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

// Non-destructive v1 -> v2 migration: preserves existing v1 key & never overwrites corrupt/future v2 data.
function loadState() {
  try {
    const rawV2 = localStorage.getItem(stateKeyV2);
    if (rawV2 !== null) {
      const parsedV2 = JSON.parse(rawV2);
      if (isValidStateV2(parsedV2)) {
        return normalizeConfig(parsedV2);
      }
      // Preserve corrupt or future-schema v2 record untouched; fall back safely to defaults in memory.
      return normalizeConfig(DEFAULT_STATE);
    }
    const rawV1 = localStorage.getItem(stateKeyV1);
    if (rawV1 === null) return normalizeConfig(DEFAULT_STATE);
    const parsedV1 = JSON.parse(rawV1);
    const candidateV2 = transformStateV1ToV2(parsedV1);
    if (!isValidStateV2(candidateV2)) return normalizeConfig(DEFAULT_STATE);
    try {
      const serialized = JSON.stringify(candidateV2);
      if (localStorage.getItem(stateKeyV2) === null) {
        localStorage.setItem(stateKeyV2, serialized);
      }
    } catch {
      // Ignore storage quota or private mode restrictions cleanly.
    }
    return normalizeConfig(candidateV2);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    const v2 = transformStateV1ToV2(state);
    if (!isValidStateV2(v2)) return;
    localStorage.setItem(stateKeyV2, JSON.stringify(v2));
    // Maintain lossless v1 mirror so rolling back to v001 preserves user edits seamlessly.
    const projected = projectStateV2ToV1(v2);
    if (projected.lossless && projected.v1State) {
      localStorage.setItem(stateKeyV1, JSON.stringify(projected.v1State));
    }
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
if (language) {
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));
}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatEur(cents) {
  const euros = clampCents(cents, 0) / 100;
  return '€' + euros.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatEurWhole(cents) {
  const euros = Math.round(clampCents(cents, 0) / 100);
  return euros.toLocaleString('en-IE');
}

function rateDisplayName(rateKey, t) {
  if (rateKey === 'reduced') return t.rateNameReduced;
  if (rateKey === 'secondReduced') return t.rateNameSecondReduced;
  if (rateKey === 'livestock') return t.rateNameLivestock;
  if (rateKey === 'zero') return t.rateNameZero;
  return t.rateNameStandard;
}

function supplyDisplayName(supplyType, t) {
  if (supplyType === 'goods') return t.supplyGoods;
  if (supplyType === 'mixed') return t.supplyMixed;
  return t.supplyServices;
}

function statusDisplayName(status, t) {
  if (status === 'over') return t.thStatusOver;
  if (status === 'at') return t.thStatusAt;
  if (status === 'near') return t.thStatusNear;
  return t.thStatusBelow;
}

function updateLawBanner(t) {
  const expiredBanner = el('lawExpiredBanner');
  const expiredText = el('lawExpiredText');
  if (!expiredBanner || !expiredText) return;
  const expired = isLawReviewExpired(new Date());
  const outsideWindow = state.refDate < LAW_META.effectiveFrom || state.refDate > LAW_META.effectiveTo;
  expiredBanner.hidden = !(expired || outsideWindow);
  if (expired) {
    expiredText.textContent = t.lawExpiredWarn
      .replaceAll('{taxYear}', LAW_META.taxYear)
      .replaceAll('{reviewDue}', LAW_META.reviewDue);
  } else if (outsideWindow) {
    expiredText.textContent = t.lawPeriodWarn
      .replaceAll('{taxYear}', LAW_META.taxYear)
      .replaceAll('{date}', state.refDate);
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle + ' Calc';
  if (language) {
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
  }
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ie-vat-split', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

el('help').onclick = () => dialog.showModal();

async function copyTextWithFallback(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await copyTextWithFallback(summary);
    showToast(ok ? t.shareCopied : t.shareFailed);
  };
}

function setResultActionsDisabled(disabled) {
  el('copySummary').disabled = disabled;
  el('printSheet').disabled = disabled;
  el('exportCsv').disabled = disabled;
}

function render() {
  const t = messages[currentLang()];
  updateLawBanner(t);

  // Mobile tabs
  for (const btn of document.querySelectorAll('[data-tab-btn]')) {
    const active = btn.dataset.tabBtn === state.tab;
    btn.setAttribute('aria-selected', String(active));
  }
  for (const pane of document.querySelectorAll('[data-pane]')) {
    pane.classList.toggle('is-active', pane.dataset.pane === state.tab);
  }

  const amountErr = el('amountError');
  if (amountErr) amountErr.hidden = !amountInvalid;
  const turnoverErr = el('turnoverError');
  if (turnoverErr) turnoverErr.hidden = !turnoverInvalid;

  const evalRes = evaluateCalculation(state);
  state = evalRes.config;

  // Controls active state
  el('dirExcl').setAttribute('aria-pressed', String(state.vatDir === 'excl'));
  el('dirIncl').setAttribute('aria-pressed', String(state.vatDir === 'incl'));
  for (const btn of document.querySelectorAll('[data-rate]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.rate) === state.vatRate));
  }
  for (const btn of document.querySelectorAll('[data-supply]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.supply === state.supplyType));
  }
  el('periodAnnualBtn').setAttribute('aria-pressed', String(state.periodMode === 'annual'));
  el('periodMonthlyBtn').setAttribute('aria-pressed', String(state.periodMode === 'monthly'));
  el('turnoverLabel').textContent = state.periodMode === 'monthly' ? t.turnoverLabelMonthly : t.turnoverLabelAnnual;
  el('includeInvoiceBtn').setAttribute('aria-pressed', String(state.includeInvoice));
  el('refDateInput').value = state.refDate;

  const amountInput = el('amountInput');
  if (!amountInvalid && document.activeElement !== amountInput) {
    amountInput.value = (state.amountCents / 100).toFixed(2);
  }
  const turnoverInput = el('turnoverInput');
  if (!turnoverInvalid && document.activeElement !== turnoverInput) {
    turnoverInput.value = String(Math.round(state.turnoverCents / 100));
  }

  const thPill = el('thStatusPill');
  const thFill = el('thMeterFill');
  const thHint = el('thRuleHint');
  const headroomVal = el('bdHeadroomVal');
  thPill.classList.remove('is-near', 'is-at', 'is-over');
  thFill.classList.remove('is-near', 'is-at', 'is-over');
  thHint.classList.remove('is-near', 'is-at', 'is-over');
  headroomVal.classList.remove('accent-text', 'warn-text', 'danger-text');

  const blocked = !evalRes.actionsAllowed || amountInvalid || (state.includeInvoice && amountInvalid) || turnoverInvalid;
  setResultActionsDisabled(blocked);

  if (!evalRes.actionsAllowed || amountInvalid) {
    el('vatHeroLabel').textContent = state.vatDir === 'excl' ? t.heroVatExcl : t.heroVatIncl;
    el('vatHeroOutput').textContent = '—';
    el('vatHeroSub').textContent = '—';
    el('bdNetVal').textContent = '—';
    el('bdVatVal').textContent = '—';
    el('bdGrossVal').textContent = '—';
    el('includeInvoiceText').textContent = t.includeInvoiceLabel.replaceAll('{net}', '—');
  } else {
    const v = evalRes.vat;
    el('vatHeroLabel').textContent = v.direction === 'excl' ? t.heroVatExcl : t.heroVatIncl;
    el('vatStatusPill').textContent = t.pillRate
      .replaceAll('{rate}', String(v.ratePct))
      .replaceAll('{name}', rateDisplayName(v.rateKey, t));
    el('vatHeroOutput').textContent = formatEur(v.direction === 'excl' ? v.grossCents : v.netCents);
    el('vatHeroSub').textContent = t.heroSubVat
      .replaceAll('{rate}', String(v.ratePct))
      .replaceAll('{vat}', formatEur(v.vatCents))
      .replaceAll('{share}', v.effectiveSharePct.toFixed(2));
    el('bdNetVal').textContent = formatEur(v.netCents);
    el('bdVatLabel').textContent = t.bdVat.replaceAll('{rate}', String(v.ratePct));
    el('bdVatVal').textContent = formatEur(v.vatCents);
    el('bdGrossVal').textContent = formatEur(v.grossCents);
    el('includeInvoiceText').textContent = t.includeInvoiceLabel.replaceAll('{net}', formatEur(v.netCents));
  }

  if (!evalRes.actionsAllowed || turnoverInvalid || (state.includeInvoice && amountInvalid)) {
    el('thHeroOutput').textContent = '—';
    el('thHeroSub').textContent = '—';
    el('bdLimitVal').textContent = '—';
    el('bdMonthlyCapVal').textContent = '—';
    headroomVal.textContent = '—';
    thFill.style.width = '0%';
    thPill.textContent = '—';
    thHint.textContent = turnoverInvalid ? t.invalidTurnoverWarn : t.invalidAmountWarn;
    return;
  }

  const th = evalRes.threshold;
  if (th.status === 'over') {
    thPill.textContent = t.thStatusOver;
    thPill.classList.add('is-over');
    thFill.classList.add('is-over');
    thHint.classList.add('is-over');
    headroomVal.classList.add('danger-text');
    el('thHeroSub').textContent = t.thSubOver
      .replaceAll('{excess}', formatEur(th.excessCents))
      .replaceAll('{limit}', formatEurWhole(th.thresholdCents));
    headroomVal.textContent = '+' + formatEur(th.excessCents);
    thHint.textContent = t.thRuleHintOver
      .replaceAll('{dueBy}', th.yearInfo.registrationDueBy)
      .replaceAll('{date}', th.yearInfo.isoDate);
  } else if (th.status === 'at') {
    thPill.textContent = t.thStatusAt;
    thPill.classList.add('is-at');
    thFill.classList.add('is-at');
    thHint.classList.add('is-at');
    headroomVal.classList.add('warn-text');
    el('thHeroSub').textContent = t.thSubAt
      .replaceAll('{limit}', formatEurWhole(th.thresholdCents));
    headroomVal.textContent = formatEur(0);
    thHint.textContent = t.thRuleHintAt
      .replaceAll('{limit}', formatEurWhole(th.thresholdCents));
  } else {
    const usedPct = (th.ratio * 100).toFixed(1);
    if (th.status === 'near') {
      thPill.textContent = t.thStatusNear;
      thPill.classList.add('is-near');
      thFill.classList.add('is-near');
      thHint.classList.add('is-near');
      headroomVal.classList.add('warn-text');
      thHint.textContent = t.thRuleHintNear
        .replaceAll('{limit}', formatEurWhole(th.thresholdCents))
        .replaceAll('{pct}', usedPct);
    } else {
      thPill.textContent = t.thStatusBelow;
      headroomVal.classList.add('accent-text');
      thHint.textContent = t.thRuleHintBelow
        .replaceAll('{year}', String(th.yearInfo.year))
        .replaceAll('{days}', String(th.yearInfo.remainingDays))
        .replaceAll('{monthly}', formatEur(th.impliedMonthlyMaxCents));
    }
    el('thHeroSub').textContent = t.thSubBelow
      .replaceAll('{rem}', formatEur(th.remainingCents))
      .replaceAll('{limit}', formatEurWhole(th.thresholdCents))
      .replaceAll('{pct}', usedPct);
    headroomVal.textContent = formatEur(th.remainingCents);
  }

  el('thHeroOutput').textContent = formatEur(th.projectedCents);
  thFill.style.width = th.progressPct.toFixed(1) + '%';
  el('bdLimitVal').textContent = formatEur(th.thresholdCents);
  el('bdMonthlyCapVal').textContent = formatEur(th.impliedMonthlyMaxCents);
}

// Event wiring
for (const btn of document.querySelectorAll('[data-tab-btn]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, tab: btn.dataset.tabBtn });
    saveState();
    render();
  };
}

function updateAmountCents(nextCents) {
  amountInvalid = false;
  state = normalizeConfig({ ...state, amountCents: nextCents });
  saveState();
  render();
}

el('amountDown').onclick = () => updateAmountCents(Math.max(0, state.amountCents - 10_000));
el('amountUp').onclick = () => updateAmountCents(state.amountCents + 10_000);
el('amountInput').oninput = () => {
  const raw = el('amountInput').value.trim();
  if (raw === '') {
    updateAmountCents(0);
    return;
  }
  const parsed = parseStrictEurCents(raw);
  if (parsed.status !== 'ok') {
    amountInvalid = true;
    render();
    return;
  }
  updateAmountCents(parsed.cents);
};
el('amountInput').onblur = () => {
  if (!amountInvalid) {
    el('amountInput').value = (state.amountCents / 100).toFixed(2);
  }
};

for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => updateAmountCents(toCents(btn.dataset.preset, state.amountCents));
}

for (const btn of document.querySelectorAll('[data-dir]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, vatDir: btn.dataset.dir });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-rate]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, vatRate: Number(btn.dataset.rate) });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-supply]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, supplyType: btn.dataset.supply });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-period]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, periodMode: btn.dataset.period });
    saveState();
    render();
  };
}

el('turnoverInput').oninput = () => {
  const raw = el('turnoverInput').value.trim();
  if (raw === '') {
    turnoverInvalid = false;
    state = normalizeConfig({ ...state, turnoverCents: 0 });
    saveState();
    render();
    return;
  }
  const parsed = parseStrictEurCents(raw);
  if (parsed.status !== 'ok') {
    turnoverInvalid = true;
    render();
    return;
  }
  turnoverInvalid = false;
  state = normalizeConfig({ ...state, turnoverCents: parsed.cents });
  saveState();
  render();
};
el('turnoverInput').onblur = () => {
  if (!turnoverInvalid) {
    el('turnoverInput').value = String(Math.round(state.turnoverCents / 100));
  }
};

el('includeInvoiceBtn').onclick = () => {
  state = normalizeConfig({ ...state, includeInvoice: !state.includeInvoice });
  saveState();
  render();
};

el('refDateInput').onchange = () => {
  state = normalizeConfig({ ...state, refDate: el('refDateInput').value });
  saveState();
  render();
};

el('copySummary').onclick = async () => {
  if (amountInvalid || turnoverInvalid) return;
  const t = messages[currentLang()];
  const res = evaluateCalculation(state);
  if (!res.actionsAllowed) return;
  const v = res.vat;
  const th = res.threshold;
  const statusText = statusDisplayName(th.status, t);
  const text = t.summaryTemplate
    .replaceAll('{taxYear}', LAW_META.taxYear)
    .replaceAll('{rate}', String(v.ratePct))
    .replaceAll('{dir}', v.direction === 'excl' ? t.dirExcl : t.dirIncl)
    .replaceAll('{net}', formatEur(v.netCents))
    .replaceAll('{vat}', formatEur(v.vatCents))
    .replaceAll('{gross}', formatEur(v.grossCents))
    .replaceAll('{supply}', supplyDisplayName(th.supplyType, t))
    .replaceAll('{projected}', formatEur(th.projectedCents))
    .replaceAll('{limit}', formatEur(th.thresholdCents))
    .replaceAll('{status}', statusText);

  const ok = await copyTextWithFallback(text);
  showToast(ok ? t.copied : t.copyFallback);
};

el('printSheet').onclick = () => {
  if (amountInvalid || turnoverInvalid) return;
  window.print();
};

el('exportCsv').onclick = () => {
  if (amountInvalid || turnoverInvalid) return;
  const t = messages[currentLang()];
  const evalRes = evaluateCalculation(state);
  if (!evalRes.actionsAllowed) return;
  const csv = buildCsvReport(evalRes);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', 'ie-vat-split-' + evalRes.threshold.yearInfo.isoDate + '.csv');
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t.csvDownloaded);
};

el('loadExampleBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  amountInvalid = false;
  turnoverInvalid = false;
  state = normalizeConfig(SAMPLE_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].exampleLoaded, { durationMs: 4200, canUndo: true });
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  amountInvalid = false;
  turnoverInvalid = false;
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  amountInvalid = false;
  turnoverInvalid = false;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
