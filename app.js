'use strict';

const el = id => document.getElementById(id);
const storageKey = 'ie-vat-split.language';
const stateKey = 'ie-vat-split.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  tab: 'vat',
  amountCents: 100_000,   // €1,000.00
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
  amountCents: 245_000,   // €2,450.00
  vatRate: 13.5,
  vatDir: 'excl',
  supplyType: 'services',
  periodMode: 'annual',
  turnoverCents: 4_100_000, // €41,000.00
  includeInvoice: true,
  refDate: formatUtcIso(Date.now())
});

let state = loadState();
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

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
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
  const expiredBanner = el('lawExpiredBanner');
  const expiredText = el('lawExpiredText');
  if (expiredBanner && expiredText) {
    const expired = isLawReviewExpired(new Date());
    expiredBanner.hidden = !expired;
    if (expired) {
      expiredText.textContent = t.lawExpiredWarn
        .replaceAll('{taxYear}', LAW_META.taxYear)
        .replaceAll('{reviewDue}', LAW_META.reviewDue);
    }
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

function render() {
  const t = messages[currentLang()];
  const evalRes = evaluateCalculation(state);
  state = evalRes.config;
  const v = evalRes.vat;
  const th = evalRes.threshold;

  // Mobile tabs
  for (const btn of document.querySelectorAll('[data-tab-btn]')) {
    const active = btn.dataset.tabBtn === state.tab;
    btn.setAttribute('aria-selected', String(active));
  }
  for (const pane of document.querySelectorAll('[data-pane]')) {
    pane.classList.toggle('is-active', pane.dataset.pane === state.tab);
  }

  // VAT Hero & Breakdown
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

  // VAT Controls active state
  el('dirExcl').setAttribute('aria-pressed', String(v.direction === 'excl'));
  el('dirIncl').setAttribute('aria-pressed', String(v.direction === 'incl'));
  for (const btn of document.querySelectorAll('[data-rate]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.rate) === v.ratePct));
  }

  const amountInput = el('amountInput');
  if (document.activeElement !== amountInput) {
    amountInput.value = (state.amountCents / 100).toFixed(2);
  }

  // Threshold Hero & Meter
  const thPill = el('thStatusPill');
  const thFill = el('thMeterFill');
  const thHint = el('thRuleHint');
  const headroomVal = el('bdHeadroomVal');

  thPill.classList.remove('is-near', 'is-over');
  thFill.classList.remove('is-near', 'is-over');
  thHint.classList.remove('is-near', 'is-over');
  headroomVal.classList.remove('accent-text', 'warn-text', 'danger-text');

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

  // Threshold Controls
  for (const btn of document.querySelectorAll('[data-supply]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.supply === state.supplyType));
  }
  el('periodAnnualBtn').setAttribute('aria-pressed', String(state.periodMode === 'annual'));
  el('periodMonthlyBtn').setAttribute('aria-pressed', String(state.periodMode === 'monthly'));
  el('turnoverLabel').textContent = state.periodMode === 'monthly' ? t.turnoverLabelMonthly : t.turnoverLabelAnnual;

  const turnoverInput = el('turnoverInput');
  if (document.activeElement !== turnoverInput) {
    turnoverInput.value = String(Math.round(state.turnoverCents / 100));
  }

  el('includeInvoiceBtn').setAttribute('aria-pressed', String(state.includeInvoice));
  el('includeInvoiceText').textContent = t.includeInvoiceLabel.replaceAll('{net}', formatEur(v.netCents));
  el('refDateInput').value = state.refDate;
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
  const cents = toCents(raw, state.amountCents);
  updateAmountCents(cents);
};
el('amountInput').onblur = () => {
  el('amountInput').value = (state.amountCents / 100).toFixed(2);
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
  const cents = raw === '' ? 0 : toCents(raw, state.turnoverCents);
  state = normalizeConfig({ ...state, turnoverCents: cents });
  saveState();
  render();
};
el('turnoverInput').onblur = () => {
  el('turnoverInput').value = String(Math.round(state.turnoverCents / 100));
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
  const t = messages[currentLang()];
  const res = evaluateCalculation(state);
  const v = res.vat;
  const th = res.threshold;
  const statusText = th.status === 'over' ? t.thStatusOver : th.status === 'near' ? t.thStatusNear : t.thStatusBelow;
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
  window.print();
};

el('exportCsv').onclick = () => {
  const t = messages[currentLang()];
  const evalRes = evaluateCalculation(state);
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
  state = normalizeConfig(SAMPLE_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].exampleLoaded, { durationMs: 4200, canUndo: true });
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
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
