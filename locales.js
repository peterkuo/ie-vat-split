'use strict';

// (A)-class Ireland-specific app (Beta): single-language English [en] UI per R127.
// All browser languages default to English; full 18-language UI will be added before removing Beta.
const APP_LANGS = ['en'];

const messages = {
  "en": {
    "name": "English",
    "appTitle": "IE VAT & Threshold",
    "regionBadge": "IE Only",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help & Revenue Rules",
    "close": "Close",
    "lawExpiredWarn": "Tax year {taxYear} review date ({reviewDue}) has passed. Calculations remain open for reference; verify latest rates and thresholds on Revenue.ie.",
    "lawPeriodWarn": "Showing {taxYear} Ireland VAT rules for reference (assessment date {date} is outside 2025–2026). Verify latest rates and thresholds on Revenue.ie.",
    "invalidAmountWarn": "Enter a valid amount between €0.00 and €100,000,000.00 (up to 2 decimals).",
    "invalidTurnoverWarn": "Enter a valid turnover between €0.00 and €100,000,000.00 (up to 2 decimals).",
    "tabVat": "VAT (23%–4.8%)",
    "tabThreshold": "Threshold (€42.5k)",
    "vatSectionTitle": "VAT Split Calculator",
    "amountLabel": "Invoice / Supply Amount (EUR €)",
    "amountStepDown": "−€100",
    "amountStepUp": "+€100",
    "dirLabel": "Calculation direction",
    "dirExcl": "Excl. → Incl. (+VAT)",
    "dirIncl": "Incl. → Excl. (Extract)",
    "rateLabel": "Irish VAT rate",
    "rate23Sub": "Standard",
    "rate135Sub": "Reduced",
    "rate9Sub": "2nd Reduced",
    "rate48Sub": "Livestock",
    "moreRatesSummary": "Zero-rate (0%) & special notes",
    "rate0Btn": "Use 0% Zero-rated (exports, basic food, books)",
    "rate0Note": "Zero-rated supplies carry 0% VAT while allowing input VAT recovery. Exempt supplies (e.g. financial/medical) are outside VAT recovery.",
    "thresholdSectionTitle": "VAT Registration Threshold",
    "supplyLabel": "Business supply category",
    "supplyServices": "Services",
    "supplyServicesSub": "€42,500",
    "supplyGoods": "Goods (≥90%)",
    "supplyGoodsSub": "€85,000",
    "supplyMixed": "Mixed (<90%)",
    "supplyMixedSub": "€42,500",
    "periodLabel": "Turnover entry basis",
    "periodAnnual": "12-Month / Annual",
    "periodMonthly": "Monthly Avg (×12)",
    "turnoverLabelAnnual": "Annual turnover (€)",
    "turnoverLabelMonthly": "Monthly avg turnover (€)",
    "includeInvoiceLabel": "Add current VAT-exclusive amount (+{net}) to turnover",
    "refDateLabel": "Assessment date",
    "heroVatExcl": "Total incl. VAT",
    "heroVatIncl": "Net excl. VAT",
    "heroSubVat": "VAT ({rate}%): {vat} · Effective share {share}%",
    "pillRate": "{rate}% {name}",
    "rateNameStandard": "Standard",
    "rateNameReduced": "Reduced",
    "rateNameSecondReduced": "2nd Reduced",
    "rateNameLivestock": "Livestock",
    "rateNameZero": "Zero-rated",
    "bdNet": "Net (Excl. VAT)",
    "bdVat": "VAT ({rate}%)",
    "bdGross": "Gross (Incl. VAT)",
    "thHeroLabel": "Projected Annual Turnover",
    "thStatusBelow": "Below Threshold",
    "thStatusNear": "Approaching (≥85%)",
    "thStatusAt": "At threshold",
    "thStatusOver": "Exceeds Threshold",
    "thSubBelow": "{rem} remaining below €{limit} ({pct}% used)",
    "thSubAt": "€0.00 remaining — exactly at €{limit} limit (100.0% used)",
    "thSubOver": "{excess} over €{limit} — VAT registration required",
    "thLimitLabel": "Threshold",
    "thHeadroomLabel": "Headroom / Excess",
    "thMonthlyCapLabel": "Avg Monthly Cap",
    "thRuleHintBelow": "Calendar year {year} ({days} days left). Monitor annual taxable turnover (Jan–Dec); max avg {monthly}/mo.",
    "thRuleHintNear": "Within 15% of €{limit} ({pct}%). Prepare TR1/TR2 VAT registration if upcoming contracts push turnover over the limit.",
    "thRuleHintAt": "Turnover equals the €{limit} threshold. Any additional taxable turnover will exceed it and trigger registration.",
    "thRuleHintOver": "Registration required if threshold is exceeded or expected to be exceeded within 30 days (reference window to {dueBy} from {date}).",
    "copySummary": "Copy",
    "printSheet": "Print A4",
    "exportCsv": "CSV",
    "loadExample": "Load example",
    "reset": "Reset",
    "copied": "Summary copied to clipboard.",
    "copyFallback": "Copy failed. Please select and copy from screen.",
    "csvDownloaded": "CSV summary exported.",
    "exampleLoaded": "Sample Irish invoice & turnover loaded.",
    "resetDone": "Inputs reset to defaults.",
    "undo": "Undo",
    "disclaimerShort": "Local estimate only (Ireland 2025–2026 rules, Irish Tax and Customs / Revenue). Not formal tax, legal, or accounting advice.",
    "printTitle": "Ireland VAT Split & Registration Threshold Summary",
    "printSubtitle": "Tax Year 2025–2026 · Irish Tax and Customs (Revenue.ie)",
    "rulesHeading": "Ireland 2025–2026 VAT Rules (Revenue.ie)",
    "rulesVatNote": "Standard rate is 23%. Reduced rate 13.5% covers building services, short-term accommodation, and repairs. Second reduced rate 9% covers gas/electricity, newspapers, sporting facilities, and—permanently from 1 July 2026—restaurant/catering food, hot takeaway, and hairdressing. Livestock rate is 4.8%. Zero rate (0%) applies to exports, basic foods, and books.",
    "rulesThresholdNote": "Since 1 January 2025 (Finance Act 2024), mandatory VAT registration thresholds for Irish-established businesses are €42,500 for services (and mixed businesses where goods are under 90% of turnover) and €85,000 for goods (90% or more from goods), assessed on calendar-year taxable turnover (Jan–Dec). Non-established businesses generally have no registration threshold.",
    "regionHeading": "Applicable Region & Disclaimer",
    "regionNotice": "Built strictly for Ireland (IE) VAT rates and registration threshold checks. All calculations run 100% locally on your device for reference only and do not constitute formal tax, legal, or accounting advice. Verify filings and rates at revenue.ie or with a qualified tax adviser.",
    "share": "Share",
    "shareCopied": "Link copied.",
    "shareFailed": "Unable to share or copy the link.",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "More apps by TaiOne (opens in a new tab)",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "feedback": "Report issue / suggestion / wish",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "summaryTemplate": "IE VAT & Threshold ({taxYear})\nRate: {rate}% ({dir})\nNet: {net} | VAT: {vat} | Gross: {gross}\nThreshold ({supply}): {projected} / {limit} ({status})"
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _src = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _src.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _src.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined') module.exports = { APP_LANGS, messages, matchLanguage, detectLanguage };
