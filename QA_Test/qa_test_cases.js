/* Auto-generated UMD wrapper from QA_Test/qa_test_cases.json */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.MercuryQATestCases = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  return {
  "suiteVersion": "1.0.0",
  "generatedDate": "2026-12-03",
  "targetBundle": "chatbot/mercury_fae_engine.js + mercury_catalog.js (286 series) + mercury_competitor_db.js (51 series: NDK, SiTime, TXC)",
  "totalCases": 20,
  "categories": {
    "frequent": "TC01-TC07 (Frequent Real-World FAE & BD Customer Inquiries)",
    "competitor_cross": "TC08-TC12 (Competitor P/N Cross-Reference: TXC, SiTime, NDK)",
    "extreme_edge": "TC13-TC20 (Extreme, Adversarial, Security, Ambiguous & Gap Inputs)"
  },
  "cases": [
    {
      "id": "TC01",
      "category": "frequent",
      "severity": "P0-Critical",
      "title": "Flagship 2-Turn Inquiry: 48MHz 5032 Low-Cost XO (Volume Production)",
      "language": "en",
      "turns": [
        "I am seeking solution for 48MHz XO, with 5.0x3.2mm size, ideally low cost",
        "3.3V, -40 to +85C, ±50ppm, standard volume CMOS"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "recommend",
        "topSeries": "H53",
        "topMPN": "3H53-ET-48.000",
        "mustIncludeSeriesInTop3": ["H53", "HTF53"],
        "requireValidPdf": true
      }
    },
    {
      "id": "TC02",
      "category": "frequent",
      "severity": "P0-Critical",
      "title": "Flagship 2-Turn Inquiry: 48MHz 5032 Low-Cost XO (Quick-Turn Prototype)",
      "language": "en",
      "turns": [
        "I am seeking solution for 48MHz XO, with 5.0x3.2mm size, ideally low cost",
        "3.3V, -40 to +85C, ±50ppm, quick-turn prototype CMOS"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "recommend",
        "topSeries": "HTF53",
        "topMPN": "3HTF53-ET-48.000",
        "mustIncludeSeriesInTop3": ["HTF53", "H53"],
        "requireValidPdf": true
      }
    },
    {
      "id": "TC03",
      "category": "frequent",
      "severity": "P0-Critical",
      "title": "Traditional Chinese 1-Turn Complete Spec (48MHz 5032 Volume)",
      "language": "zh-TW",
      "turns": [
        "我需要 48MHz 振盪器，5032 封裝，低成本量產，3.3V -40~+85度 ±50ppm"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectedLang": "zh-TW",
        "topSeries": "H53",
        "topMPN": "3H53-ET-48.000",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC04",
      "category": "frequent",
      "severity": "P0-Critical",
      "title": "Industrial TSN / 100GbE: 156.25MHz LVDS <100fs Jitter (3225)",
      "language": "en",
      "turns": [
        "Need 156.25MHz LVDS oscillator 3225 under 100fs jitter 3.3V -40 to +105C ±50ppm"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "topSeries": "HDEK326",
        "topMPN": "3HDEK3261-H-156.250",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC05",
      "category": "frequent",
      "severity": "P0-Critical",
      "title": "Automotive AEC-Q Car-Grade +125°C Oscillator (25MHz 3225)",
      "language": "en",
      "turns": [
        "Looking for automotive AEC-Q 25MHz clock oscillator 3225 -40 to +125C 3.3V ±50ppm"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "topSeries": "HY32",
        "topMPN": "3HY32-K50T-25.000",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC06",
      "category": "frequent",
      "severity": "P1-High",
      "title": "Medical Wearable 32.768kHz Ultra-Low-Power D-TCXO (3225)",
      "language": "en",
      "turns": [
        "Medical wearable 32.768kHz TCXO ultra low power 3225 3.3V ±5ppm -40 to +85C"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "topSeries": "MER32T",
        "topMPN": "MER32T33-32.768K-5.0/-40+85",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC07",
      "category": "frequent",
      "severity": "P1-High",
      "title": "Passive Quartz Crystal (26MHz 3225 16pF) + Smart Grid Mini OCXO Check",
      "language": "en",
      "turns": [
        "Need 26MHz quartz crystal 3.2x2.5mm 16pF ±20ppm -40 to +85C"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "topSeries": "X32",
        "topMPN": "X32-26.000-16-20/20I",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC08",
      "category": "competitor_cross",
      "severity": "P0-Critical",
      "title": "Competitor Cross (TXC): 7C-48.000MBE-T (5032 Industrial CMOS XO)",
      "language": "en",
      "turns": [
        "Cross TXC 7C-48.000MBE-T"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectCrossVendor": "TXC",
        "expectCrossSeries": "7C",
        "topSeries": "H53",
        "topMPN": "3H53-ET-48.000",
        "mustIncludeSeriesInTop3": ["H53", "HTF53"],
        "requireValidPdf": true
      }
    },
    {
      "id": "TC09",
      "category": "competitor_cross",
      "severity": "P0-Critical",
      "title": "Competitor Cross (SiTime MEMS): SiT8008BI-73-33E-48.000000 (2016 CMOS)",
      "language": "en",
      "turns": [
        "Need Mercury alternative to SiT8008BI-73-33E-48.000000"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectCrossVendor": "SiTime",
        "expectCrossSeries": "SiT8008",
        "topSeries": "H21",
        "topMPN": "3H21-ET-48.000",
        "requireCaveat": true,
        "requireValidPdf": true
      }
    },
    {
      "id": "TC10",
      "category": "competitor_cross",
      "severity": "P0-Critical",
      "title": "Competitor Cross (NDK 繁中 2-Turn): NX3225GA-25.000M-STD-CRG-2",
      "language": "zh-TW",
      "turns": [
        "幫我找 NDK NX3225GA-25.000M-STD-CRG-2 替代料",
        "18pF, ±20ppm, -40 to +85C"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "recommend",
        "expectedLang": "zh-TW",
        "expectCrossVendor": "NDK",
        "expectCrossSeries": "NX3225GA",
        "topSeries": "X32",
        "topMPN": "X32-25.000-18-20/20I",
        "requireCaveat": true,
        "requireValidPdf": true
      }
    },
    {
      "id": "TC11",
      "category": "competitor_cross",
      "severity": "P1-High",
      "title": "Competitor Cross (NDK Ultra-Low-Jitter LVDS): NP3225SB-156.250M",
      "language": "en",
      "turns": [
        "Cross NDK NP3225SB-156.250M 3.3V -40 to +105C ±50ppm"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectCrossVendor": "NDK",
        "expectCrossSeries": "NP3225SB",
        "topSeries": "HDEK326",
        "topMPN": "3HDEK3261-H-156.250",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC12",
      "category": "competitor_cross",
      "severity": "P1-High",
      "title": "Competitor Cross (TXC 7050 LVDS): BF-156.250MBE-T (3.3V ±50ppm -40~+85°C)",
      "language": "en",
      "turns": [
        "Please cross TXC BF-156.250MBE-T"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectCrossVendor": "TXC",
        "expectCrossSeries": "BF",
        "topSeries": "HDEK576",
        "topMPN": "3HDEK5761-E-156.250",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC13",
      "category": "extreme_edge",
      "severity": "P0-Critical",
      "title": "Extreme Input: Empty / Punctuation-Only Noise ('??? !!!')",
      "language": "en",
      "turns": [
        "??? !!! ... ---"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "clarify",
        "expectZeroRecommendations": true,
        "requireValidPdf": false
      }
    },
    {
      "id": "TC14",
      "category": "extreme_edge",
      "severity": "P0-Critical",
      "title": "Security / XSS Injection Embedded with Real Spec",
      "language": "en",
      "turns": [
        "<script>alert('xss')</script> 48MHz XO 5032 low cost 3.3V -40 to +85C ±50ppm standard volume CMOS <img src=x onerror=alert(1)>"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "topSeries": "H53",
        "topMPN": "3H53-ET-48.000",
        "forbidRawHtmlInMessage": true,
        "requireValidPdf": true
      }
    },
    {
      "id": "TC15",
      "category": "extreme_edge",
      "severity": "P0-Critical",
      "title": "Impossible / Out-of-Range Frequency (999999 MHz XO 1612)",
      "language": "en",
      "turns": [
        "I need a 999999MHz XO in 1612 package 3.3V"
      ],
      "expected": {
        "turn1Type": "fallback",
        "finalType": "fallback",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC16",
      "category": "extreme_edge",
      "severity": "P1-High",
      "title": "5-Turn Stateful Stress Test: Volume -> SSXO -> Automotive +125°C -> 1.8V",
      "language": "en",
      "turns": [
        "I am seeking solution for 48MHz XO, with 5.0x3.2mm size, ideally low cost",
        "3.3V, -40 to +85C, ±50ppm, standard volume CMOS",
        "EMI reduction SSXO",
        "automotive -40 to +125C",
        "1.8V"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "recommend",
        "topSeries": "HY53",
        "topMPN": "18HY53-K50T-48.000",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC17",
      "category": "extreme_edge",
      "severity": "P0-Critical",
      "title": "Numeric Regex Collision Trap (125MHz & 7050 must NOT trigger 125°C or 70°C)",
      "language": "en",
      "turns": [
        "Need 125MHz XO 7050 low cost",
        "3.3V, -40 to +85C, ±50ppm, standard volume CMOS"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "recommend",
        "expectMaxTempNot125OnTurn1": true,
        "expectMaxTempNot70OnTurn1": true,
        "requireValidPdf": true
      }
    },
    {
      "id": "TC18",
      "category": "extreme_edge",
      "severity": "P1-High",
      "title": "Ultra-Vague Human Language (Zero Specs -> Guided Multi-Turn Recovery)",
      "language": "en",
      "turns": [
        "I need a clock chip for my IoT board, cheap and small",
        "Clock Oscillator",
        "24MHz",
        "3.3V, -40 to +85C, ±50ppm, standard volume CMOS"
      ],
      "expected": {
        "turn1Type": "clarify",
        "finalType": "recommend",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC19",
      "category": "extreme_edge",
      "severity": "P1-High",
      "title": "Messy Bilingual Mixed CJK+EN + Shorthand Dim + Punctuation Flood",
      "language": "zh-TW",
      "turns": [
        "幫我找一個 24MHz 的 Oscillator!!! 5x3.2, 1.8v, 展頻降EMI, -40~+105度, C1.0??"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectedLang": "zh-TW",
        "topSeries": "HM53_D",
        "topMPN": "18HM53-HT-24.000D-C1.0",
        "requireValidPdf": true
      }
    },
    {
      "id": "TC20",
      "category": "extreme_edge",
      "severity": "P0-Critical",
      "title": "Competitor Portfolio-Gap Honesty Test (SiT1552 1.5x0.8mm CSP & Grade 0 +150°C)",
      "language": "en",
      "turns": [
        "Cross SiT1552AI-JE-DCC-32.768E 1.5x0.8mm CSP 3.3V ±5ppm -40 to +85C"
      ],
      "expected": {
        "turn1Type": "recommend",
        "finalType": "recommend",
        "expectCrossVendor": "SiTime",
        "expectCrossSeries": "SiT1552",
        "expectGapFlag": true,
        "topSeries": "MER32T",
        "topMPN": "MER32T33-32.768K-5.0/-40+85",
        "requireValidPdf": true
      }
    }
  ]
}
;
}));
