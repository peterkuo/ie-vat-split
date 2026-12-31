'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ie-vat-split",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "IE",
    "jurisdiction": "IE-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Irish Tax and Customs (Revenue)",
    "officialUrl": "https://www.revenue.ie/en/vat/index.aspx",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Dublin",
    "sources": [
      "Value-Added Tax Consolidation Act 2010 — 23% Standard, 13.5% Reduced, 9% Second Reduced (incl. hospitality food & hairdressing from 1 July 2026), 4.8% Livestock, 0% Zero",
      "Finance Act 2024 / Revenue.ie VAT Registration Thresholds (effective 1 January 2025: EUR 42,500 Services or Mixed <90% Goods / EUR 85,000 Goods >=90%)"
    ],
    "exclusions": [
      "Excludes EU OSS distance sales, exempt supplies (e.g. financial/medical), and non-established taxable persons"
    ],
    "assumptions": [
      "Irish-established business; integer euro-cent HALF_UP arithmetic with net + VAT === gross conservation",
      "Calendar-year turnover assessed against active 2025-2026 thresholds"
    ]
  },
  "ruleSets": [
    {
      "id": "ie-2025-2026",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ie2025_2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "amount",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "1000.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "vatRate",
      "type": "enum",
      "options": [
        "23",
        "13.5",
        "9",
        "4.8",
        "0"
      ],
      "default": "23",
      "privacy": "public",
      "required": true
    },
    {
      "id": "vatDir",
      "type": "enum",
      "options": [
        "excl",
        "incl"
      ],
      "default": "excl",
      "privacy": "public",
      "required": true
    },
    {
      "id": "supplyType",
      "type": "enum",
      "options": [
        "services",
        "goods",
        "mixed"
      ],
      "default": "services",
      "privacy": "public",
      "required": true
    },
    {
      "id": "periodMode",
      "type": "enum",
      "options": [
        "annual",
        "monthly"
      ],
      "default": "annual",
      "privacy": "public",
      "required": true
    },
    {
      "id": "turnover",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "36000.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "includeInvoice",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "default-standard-23",
      "kind": "synthetic",
      "values": {
        "amount": "1000.00",
        "vatRate": "23",
        "vatDir": "excl",
        "supplyType": "services",
        "periodMode": "annual",
        "turnover": "36000.00",
        "includeInvoice": false
      }
    },
    {
      "id": "sample-reduced-135-include",
      "kind": "synthetic",
      "values": {
        "amount": "2450.00",
        "vatRate": "13.5",
        "vatDir": "excl",
        "supplyType": "services",
        "periodMode": "annual",
        "turnover": "41000.00",
        "includeInvoice": true
      }
    }
  ],
  "params": {
    "ie2025_2026": {
      "vatRates": {
        "0": {
          "bps": "0",
          "grossDen": "10000",
          "key": "zero"
        },
        "9": {
          "bps": "900",
          "grossDen": "10900",
          "key": "secondReduced"
        },
        "23": {
          "bps": "2300",
          "grossDen": "12300",
          "key": "standard"
        },
        "13.5": {
          "bps": "1350",
          "grossDen": "11350",
          "key": "reduced"
        },
        "4.8": {
          "bps": "480",
          "grossDen": "10480",
          "key": "livestock"
        }
      },
      "supplyThresholds": {
        "services": {
          "thresholdCents": "4250000"
        },
        "goods": {
          "thresholdCents": "8500000"
        },
        "mixed": {
          "thresholdCents": "4250000"
        }
      },
      "maxCents": "10000000000",
      "bpsBase": "10000",
      "nearPctNum": "85",
      "pctDen": "100",
      "monthsPerYear": "12"
    }
  },
  "nodes": [
    {
      "id": "checkedAmount",
      "op": "round.clamp",
      "args": [
        "$in.amount"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxCents"
    },
    {
      "id": "checkedTurnover",
      "op": "round.clamp",
      "args": [
        "$in.turnover"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxCents"
    },
    {
      "id": "rateBps",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "bps"
    },
    {
      "id": "rateGrossDen",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "grossDen"
    },
    {
      "id": "rateKey",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "key"
    },
    {
      "id": "isVatIncl",
      "op": "logic.eq",
      "args": [
        "$in.vatDir",
        {
          "literal": "incl"
        }
      ]
    },
    {
      "id": "vatFromExcl",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.rateBps",
        "$p.bpsBase"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "grossFromExcl",
      "op": "math.add",
      "args": [
        "$n.checkedAmount",
        "$n.vatFromExcl"
      ]
    },
    {
      "id": "netFromIncl",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$p.bpsBase",
        "$n.rateGrossDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vatFromIncl",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$n.netFromIncl"
      ]
    },
    {
      "id": "vatNet",
      "op": "logic.if",
      "args": [
        "$n.isVatIncl",
        "$n.netFromIncl",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "vatTax",
      "op": "logic.if",
      "args": [
        "$n.isVatIncl",
        "$n.vatFromIncl",
        "$n.vatFromExcl"
      ]
    },
    {
      "id": "vatGross",
      "op": "logic.if",
      "args": [
        "$n.isVatIncl",
        "$n.checkedAmount",
        "$n.grossFromExcl"
      ]
    },
    {
      "id": "hasPositiveGross",
      "op": "logic.gt",
      "args": [
        "$n.vatGross",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "effectiveShareBpsRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.vatTax",
        "$p.bpsBase",
        "$n.vatGross"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vatEffectiveShareBps",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveGross",
        "$n.effectiveShareBpsRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "thresholdLimit",
      "op": "lookup.exact",
      "args": [
        "$p.supplyThresholds",
        "$in.supplyType"
      ],
      "field": "thresholdCents"
    },
    {
      "id": "isMonthlyBasis",
      "op": "logic.eq",
      "args": [
        "$in.periodMode",
        {
          "literal": "monthly"
        }
      ]
    },
    {
      "id": "turnoverTimes12",
      "op": "math.mul",
      "args": [
        "$n.checkedTurnover",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "annualizedBaseRaw",
      "op": "logic.if",
      "args": [
        "$n.isMonthlyBasis",
        "$n.turnoverTimes12",
        "$n.checkedTurnover"
      ]
    },
    {
      "id": "annualizedBase",
      "op": "math.min",
      "args": [
        "$p.maxCents",
        "$n.annualizedBaseRaw"
      ]
    },
    {
      "id": "invoiceAdded",
      "op": "logic.if",
      "args": [
        "$in.includeInvoice",
        "$n.vatNet",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "projectedRaw",
      "op": "math.add",
      "args": [
        "$n.annualizedBase",
        "$n.invoiceAdded"
      ]
    },
    {
      "id": "projectedTurnover",
      "op": "math.min",
      "args": [
        "$p.maxCents",
        "$n.projectedRaw"
      ]
    },
    {
      "id": "deltaLimitMinusProjected",
      "op": "math.sub",
      "args": [
        "$n.thresholdLimit",
        "$n.projectedTurnover"
      ]
    },
    {
      "id": "remainingCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.deltaLimitMinusProjected"
      ]
    },
    {
      "id": "deltaProjectedMinusLimit",
      "op": "math.sub",
      "args": [
        "$n.projectedTurnover",
        "$n.thresholdLimit"
      ]
    },
    {
      "id": "excessCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.deltaProjectedMinusLimit"
      ]
    },
    {
      "id": "impliedMonthlyCap",
      "op": "math.divRound",
      "args": [
        "$n.thresholdLimit",
        "$p.monthsPerYear"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "isOverThreshold",
      "op": "logic.gt",
      "args": [
        "$n.projectedTurnover",
        "$n.thresholdLimit"
      ]
    },
    {
      "id": "isAtThreshold",
      "op": "logic.eq",
      "args": [
        "$n.projectedTurnover",
        "$n.thresholdLimit"
      ]
    },
    {
      "id": "projectedPctScaled",
      "op": "math.mul",
      "args": [
        "$n.projectedTurnover",
        "$p.pctDen"
      ]
    },
    {
      "id": "thresholdNearScaled",
      "op": "math.mul",
      "args": [
        "$n.thresholdLimit",
        "$p.nearPctNum"
      ]
    },
    {
      "id": "isAtLeastNear",
      "op": "logic.gte",
      "args": [
        "$n.projectedPctScaled",
        "$n.thresholdNearScaled"
      ]
    },
    {
      "id": "isBelowLimit",
      "op": "logic.lt",
      "args": [
        "$n.projectedTurnover",
        "$n.thresholdLimit"
      ]
    },
    {
      "id": "isNearThreshold",
      "op": "logic.and",
      "args": [
        "$n.isAtLeastNear",
        "$n.isBelowLimit"
      ]
    },
    {
      "id": "statusBelowOrNear",
      "op": "logic.if",
      "args": [
        "$n.isNearThreshold",
        {
          "literal": "near"
        },
        {
          "literal": "below"
        }
      ]
    },
    {
      "id": "statusNotOver",
      "op": "logic.if",
      "args": [
        "$n.isAtThreshold",
        {
          "literal": "at"
        },
        "$n.statusBelowOrNear"
      ]
    },
    {
      "id": "thresholdStatus",
      "op": "logic.if",
      "args": [
        "$n.isOverThreshold",
        {
          "literal": "over"
        },
        "$n.statusNotOver"
      ]
    }
  ],
  "outputs": [
    {
      "id": "vatNet",
      "ref": "$n.vatNet",
      "type": "money"
    },
    {
      "id": "vatTax",
      "ref": "$n.vatTax",
      "type": "money"
    },
    {
      "id": "vatGross",
      "ref": "$n.vatGross",
      "type": "money"
    },
    {
      "id": "vatRateBps",
      "ref": "$n.rateBps",
      "type": "integer"
    },
    {
      "id": "vatRateKey",
      "ref": "$n.rateKey",
      "type": "text"
    },
    {
      "id": "vatEffectiveShareBps",
      "ref": "$n.vatEffectiveShareBps",
      "type": "integer"
    },
    {
      "id": "thresholdLimit",
      "ref": "$n.thresholdLimit",
      "type": "money"
    },
    {
      "id": "annualizedBase",
      "ref": "$n.annualizedBase",
      "type": "money"
    },
    {
      "id": "invoiceAdded",
      "ref": "$n.invoiceAdded",
      "type": "money"
    },
    {
      "id": "projectedTurnover",
      "ref": "$n.projectedTurnover",
      "type": "money"
    },
    {
      "id": "remainingCents",
      "ref": "$n.remainingCents",
      "type": "money"
    },
    {
      "id": "excessCents",
      "ref": "$n.excessCents",
      "type": "money"
    },
    {
      "id": "impliedMonthlyCap",
      "ref": "$n.impliedMonthlyCap",
      "type": "money"
    },
    {
      "id": "thresholdStatus",
      "ref": "$n.thresholdStatus",
      "type": "text"
    },
    {
      "id": "isOverThreshold",
      "ref": "$n.isOverThreshold",
      "type": "boolean"
    },
    {
      "id": "isAtThreshold",
      "ref": "$n.isAtThreshold",
      "type": "boolean"
    },
    {
      "id": "isNearThreshold",
      "ref": "$n.isNearThreshold",
      "type": "boolean"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "vatGross",
          "projectedTurnover"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "vat",
      "threshold"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "IE-SPOT-1-STD23-ADD-1000",
      "IE-SPOT-2-STD23-EXTRACT-1230",
      "IE-SPOT-3-RED135-ADD-1000",
      "IE-SPOT-4-SEC9-ADD-200",
      "IE-SPOT-5-THRESHOLDS-SVC-GOODS",
      "IE-P3-001-AT-EXACT-42500",
      "IE-VAT-LIVESTOCK-48-ADD-1000",
      "IE-VAT-ZERO-EXTRACT-7777"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
