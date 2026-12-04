/* ============================================================================
 * Mercury Electronic Industrial Co., Ltd. — MEC Part Number Decoder & Spec Advisor (UMD)
 * Consumes `mercury_catalog.js` (286 official series).
 *
 * Capabilities:
 *   1. Detects Official MEC P/Ns & Internal ERP Sales P/Ns (FX/FH/FG/FM/FV/FO/FF)
 *      inside bare inputs OR natural-language questions (EN / 繁體中文 / 简体中文).
 *   2. Decodes every token (ERP prefix, VDD, Series, Pin-1 OE, Stability/Temp,
 *      Frequency, Duty Cycle -S, SSXO Spread, Crystal CL, VCXO Pullability).
 *   3. Smart Fuzzy Typo Recovery (e.g. HPK56710D-156.250 -> 3HPK5761-D-156.250).
 *   4. Generates detailed Specifications, Frequency Range Check, Learning/BD Notes,
 *      and Same-Footprint Upgrade / Cost-Down Alternatives.
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./mercury_catalog.js'));
  } else {
    root.MercuryPNDecoder = factory(root.MercuryCatalog || []);
  }
}(typeof self !== 'undefined' ? self : this, function (CATALOG_RAW) {

  function asArray(v) {
    if (v == null) return [];
    return Array.isArray(v) ? v : [v];
  }

  const CATALOG = asArray(CATALOG_RAW).map(item => ({
    ...item,
    freqRangesMHz: asArray(item.freqRangesMHz),
    voltages: asArray(item.voltages),
    tags: asArray(item.tags)
  }));

  // ==================== REFERENCE CODE TABLES ====================
  const ERP_PREFIX_DESC = {
    FX: 'Internal ERP Finished-Goods Prefix — Passive Quartz Crystal',
    FH: 'Internal ERP Finished-Goods Prefix — Active Clock Oscillator (XO / SSXO / Diff)',
    FG: 'Internal ERP Finished-Goods Prefix — VCXO (Voltage Controlled)',
    FM: 'Internal ERP Finished-Goods Prefix — TCXO / VCTCXO',
    FV: 'Internal ERP Finished-Goods Prefix — VCTCXO',
    FO: 'Internal ERP Finished-Goods Prefix — OCXO (Oven Controlled)',
    FF: 'Internal ERP Finished-Goods Prefix — Monolithic Crystal Filter (MCF)'
  };

  const VDD_STD = {
    '10': '+1.0V ±5%',
    '12': '+1.2V ±5%',
    '18': '+1.8V ±5%',
    '25': '+2.5V ±5%',
    '28': '+2.8V ±5%',
    '3': '+3.3V ±10%',
    '33': '+3.3V ±10%',
    '5': '+5.0V ±10%',
    '12V3': 'Wide +1.2V ~ +3.3V',
    '18V3': 'Wide +1.8V ~ +3.3V',
    '25V3': 'Wide +2.5V ~ +3.3V',
    '18V5': 'Wide +1.8V ~ +5.0V'
  };

  const VDD_TCXO = {
    '18': '+1.8V ±5%',
    '25': '+2.5V ±5%',
    '28': '+2.8V ±5%',
    '3': '+3.0V ±5% (Note: TCXO "3"=3.0V, "33"=3.3V)',
    '33': '+3.3V ±5%',
    '5': '+5.0V ±5%',
    '50': '+5.0V ±5%',
    '18V5': 'Wide +1.8V ~ +5.0V'
  };

  const OUT_MAP = {
    T: 'CMOS / HCMOS',
    S: 'Clipped Sine Wave',
    E: 'True Sine Wave',
    P: 'LVPECL',
    D: 'LVDS',
    C: 'HCSL',
    Q: 'CML'
  };

  const XTAL_TEMP = {
    W: '0°C to +50°C',
    X: '-10°C to +60°C',
    Y: '-20°C to +70°C (Commercial)',
    F: '-30°C to +80°C',
    G: '-30°C to +85°C',
    H: '-40°C to +75°C',
    I: '-40°C to +85°C (Industrial)',
    J: '-40°C to +90°C',
    K: '-40°C to +105°C (Extended Ind)',
    L: '-40°C to +125°C (Automotive Grade 1)',
    M: '-55°C to +105°C',
    N: '-55°C to +125°C (Mil / Extended)'
  };

  const ARCH_NOTES = {
    EK: 'Flagship Ultra-Low Phase Noise (98 fs typ RMS jitter, -157 dBc/Hz floor, up to +105°C)',
    JFN: 'Ultra-Low Jitter Quick-Turn (150 fs typ, up to 2,100 MHz, Next-Day prototype support)',
    K: 'High-Performance Fundamental / Low-Jitter Differential (200 fs typ)',
    CL: 'Low-Power HCSL (LPHCSL, 180 fs typ, ~11 mA typ, no external load resistors)',
    QN: 'High-Frequency PLL Low-Jitter (600 fs typ, up to 1,500 MHz)',
    QF: 'High-Frequency Programmable Quick-Turn (up to 1,500 MHz)',
    JK: 'Low-Jitter High-Frequency Fundamental',
    RK: 'Low-Jitter Differential Clock Reference',
    WH: 'Ultra-Miniature 2016 High-Frequency Differential'
  };

  const COST_TIER_LABELS = {
    1: 'Tier 1 — Mainstream / Lowest Volume Cost',
    2: 'Tier 2 — Specialty / Mid-Range (Automotive, SSXO, Low-Power, TCXO)',
    3: 'Tier 3 — High-Performance Flagship (Sub-100fs, 2.1 GHz JFN, Mini OCXO)',
    4: 'Tier 4 — Precision Holdover / Custom (SC-Cut OCXO)'
  };

  // ==================== HELPERS ====================
  function normalizeInput(text) {
    return String(text || '')
      .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .trim();
  }

  function parseFreqToMHz(str) {
    if (!str) return null;
    const u = String(str).toUpperCase().replace(/HZ$/i, '');
    if (u.endsWith('K')) return parseFloat(u.slice(0, -1)) / 1000;
    return parseFloat(u);
  }

  function decodeOscStability(code, explicitTemp) {
    const map = {
      A: '±25 ppm over -20°C to +70°C (Commercial)',
      B: '±50 ppm over -20°C to +70°C (Commercial)',
      C: '±100 ppm over -20°C to +70°C (Commercial)',
      D: '±25 ppm over -40°C to +85°C (Industrial)',
      E: '±50 ppm over -40°C to +85°C (Industrial)',
      F: '±100 ppm over -40°C to +85°C (Industrial)',
      G: '±25 ppm over -40°C to +105°C (Extended Industrial)',
      H: '±50 ppm over -40°C to +105°C (Extended Industrial)',
      J: '±100 ppm over -40°C to +105°C (Extended Industrial)'
    };
    if (map[code]) return explicitTemp ? `${map[code].split(' over ')[0]} over ${explicitTemp}°C` : map[code];
    let m;
    if ((m = code.match(/^K(\d+)$/))) return `±${m[1]} ppm over -40°C to +125°C (Car Grade / Automotive Grade 1)`;
    if ((m = code.match(/^M(\d+)$/))) return `±${m[1]} ppm over ${explicitTemp ? explicitTemp + '°C' : '-40°C to +105°C'} (Custom Extended Temp)`;
    if ((m = code.match(/^C(\d+)$/))) return `±${m[1]} ppm over -20°C to +70°C (Custom Commercial)`;
    if ((m = code.match(/^F(\d+)$/))) return `±${m[1]} ppm over -40°C to +85°C (Custom Industrial)`;
    if ((m = code.match(/^J(\d+)$/))) return `±${m[1]} ppm over -40°C to +105°C (Custom Extended Ind)`;
    return code;
  }

  function checkFreqInCatalogRange(freqMHz, item) {
    if (freqMHz == null || !item || !item.freqRangesMHz.length) return { ok: null, text: item ? item.frequency : '' };
    const ok = item.freqRangesMHz.some(r => freqMHz >= r.min - 0.0005 && freqMHz <= r.max + 0.0005);
    const disp = freqMHz < 1 ? `${+(freqMHz * 1000).toFixed(3)} kHz` : `${+freqMHz.toFixed(4)} MHz`;
    return {
      ok,
      text: ok ? `✓ ${disp} is within official range (${item.frequency})` : `⚠ ${disp} is outside standard range (${item.frequency})`
    };
  }

  function normalizeSeriesKey(s) {
    return String(s || '').toUpperCase().replace(/^\(V\)/, '').replace(/_[BCD]$/, '');
  }

  function damerauLevenshtein(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
        }
      }
    }
    return dp[m][n];
  }

  function isAdjacentTransposition(a, b) {
    if (a.length !== b.length) return false;
    const diffs = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diffs.push(i);
    return diffs.length === 2 && diffs[1] === diffs[0] + 1 && a[diffs[0]] === b[diffs[1]] && a[diffs[1]] === b[diffs[0]];
  }

  function voltageValueToCode(v) {
    return { '1.0': '10', '1.2': '12', '1.8': '18', '2.5': '25', '2.8': '28', '3.0': '3', '3.3': '3', '5.0': '5', '1.2~3.3': '12V3', '1.8~3.3': '18V3', '2.5~3.3': '25V3', '1.8~5.0': '18V5' }[v] || '3';
  }

  function findCatalogEntries(seriesName, opts = {}) {
    let target = String(seriesName || '').toUpperCase();
    // Sales alias: M49G -> M49 (49US-SMD crystal)
    if (target === 'M49G') target = 'M49';

    let matches = CATALOG.filter(item => {
      const raw = item.series.toUpperCase();
      if (raw === target) return true;
      if (raw.startsWith('(V)')) {
        const base = raw.slice(3);
        if (target === base || target === 'V' + base) return true;
      }
      if (opts.group && raw === target + '_' + opts.group) return true;
      if (!opts.group && raw.replace(/_[BCD]$/, '') === target) return true;
      return false;
    });

    if (opts.category && matches.length > 1) {
      const byCat = matches.filter(m => m.category === opts.category);
      if (byCat.length) matches = byCat;
    }
    if (opts.freqMHz != null && matches.length > 1) {
      const byFreq = matches.filter(m => checkFreqInCatalogRange(opts.freqMHz, m).ok === true);
      if (byFreq.length) matches = byFreq;
    }
    if (opts.voltageVal && matches.length > 1) {
      const byV = matches.filter(m => m.voltages.includes(opts.voltageVal));
      if (byV.length) matches = byV;
    }
    return matches;
  }

  function findRelatedSeries(primaryItem) {
    if (!primaryItem) return { siblings: [], upgrades: [] };
    const s = primaryItem.series;
    const alphaPrefix = s.replace(/^\(V\)/, '').replace(/\d+.*$/, '');
    const siblings = CATALOG.filter(c =>
      c.category === primaryItem.category &&
      c.series !== s &&
      c.series.replace(/^\(V\)/, '').replace(/\d+.*$/, '') === alphaPrefix
    ).slice(0, 4);

    const upgrades = CATALOG.filter(c =>
      c.category === primaryItem.category &&
      c.series !== s &&
      c.output === primaryItem.output &&
      c.dimCode && primaryItem.dimCode &&
      c.dimCode === primaryItem.dimCode &&
      !siblings.includes(c)
    ).slice(0, 4);

    return { siblings, upgrades };
  }

  // ==================== LEARNING & BD POSITIONING ADVISOR ====================
  function buildLearningAdvice(item, fields, opts = {}) {
    const notes = [];
    if (opts.erpPrefix) {
      notes.push(`ERP Sales Code "${opts.erpPrefix}" is Mercury's internal finished-goods prefix (stripped to official datasheet P/N "${opts.cleanPN}"). Remove "${opts.erpPrefix}" when searching official customer-facing datasheets.`);
    }
    if (fields.schemaNote) notes.push(fields.schemaNote);
    if (!item) return notes;

    const s = item.series;
    if (item.category === 'Clock Oscillator') {
      if (s.startsWith('HY')) {
        notes.push('BD Positioning: Mercury flagship Car Grade (-40°C to +125°C, 150 fs typ jitter, IATF 16949) — ideal for Automotive ECUs, CAN-FD, EV BMS, and high-temp Industrial.');
      } else if (s.startsWith('HM')) {
        notes.push('BD Positioning: Spread Spectrum (SSXO) reduces peak radiated EMI by up to 18 dB without PCB respin — high-value problem solver for Medical (IEC 60601-1-2) and Automotive/Industrial EMC failures.');
      } else if (/EK\d{3}$/.test(s)) {
        notes.push('BD Positioning: Flagship sub-100 fs (98 fs typ, -157 dBc/Hz floor, +105°C) differential XO — direct challenger to SiTime SiT9501, NDK NP3225, and Taitien in 10G/100G Ethernet & Industrial TSN.');
      } else if (/JFN\d{3}$/.test(s)) {
        notes.push('BD Positioning: 150 fs ultra-low-jitter differential XO covering up to 2,100 MHz with Next-Day prototype turnaround — great for urgent telecom/networking design-ins.');
      } else if (/^HCL/.test(s)) {
        notes.push('BD Positioning: Low-Power HCSL (LPHCSL, ~11 mA typ, 180 fs) eliminates external 50Ω load resistors — strong pitch for PCIe Gen 4/5 & IPC designs.');
      } else if (s.startsWith('HTF')) {
        notes.push('BD Positioning: Low-cost quick-turn programmable CMOS XO — ideal for fast prototypes & short lead times. For mass-production cost reduction, cross-offer standard H-series (e.g., H22/H32/H53).');
      } else if (s.startsWith('HU') || s.startsWith('HUA')) {
        notes.push('BD Positioning: Ultra-low voltage (1.0V/1.2V) / micro-amp (µA) oscillator tailored for battery-powered Medical wearables, ECG/CGM patches, and IoT nodes.');
      } else if (item.costTier === 1) {
        notes.push('BD Positioning: Mainstream Tier-1 lowest-volume-cost CMOS XO. Upsell paths in the exact same footprint: HTF (quick-turn samples), HY (+125°C automotive), or HM_D (EMI reduction SSXO).');
      }
    } else if (item.category === 'Quartz Crystal') {
      notes.push('BD Positioning: Passive quartz resonator — always verify Load Capacitance (CL in pF), max ESR, and operating temp code (Y=-20~70°C, I=-40~85°C, K=-40~105°C, L=-40~125°C) against the customer MCU reference design.');
    } else if (item.category === 'TCXO/VCTCXO') {
      if (s === 'MER32T' || s.startsWith('ME')) {
        notes.push('BD Positioning: Hero 32.768 kHz D-TCXO — MER32T achieves 0.8 µA typ @ 1.8V with ±5 ppm accuracy (±0.432 s/day) across wide 1.8–5.0V, beating SiTime SiT1552 on sleep current.');
      } else {
        notes.push('BD Positioning: Precision ±0.5–2.5 ppm TCXO/VCTCXO for GNSS, LoRa, telecom sync, and smart-grid telemetry. Watchout: code "3" = 3.0V while "33" = 3.3V!');
      }
    } else if (item.category === 'OCXO') {
      if (s.startsWith('OC51')) {
        notes.push('BD Positioning: Miniaturized 9.7×7.5mm SMD OCXO (±20 ppb, 0.4W steady-state) — compelling non-China Taiwan-made alternative for Smart Grid, IEEE 1588 PTP, and GNSS holdover.');
      } else {
        notes.push('BD Positioning: SC-cut / IT-cut precision OCXO (±5–10 ppb) for telecom Stratum-3E / PNT holdover timing.');
      }
    } else if (item.category === 'VCXO') {
      notes.push('BD Positioning: Voltage-Controlled Crystal Oscillator (root prefix "G") for PLL clock recovery, broadcast video, and SyncE. Verify Control Voltage (Vc) slope and minimum APR pull range.');
    } else if (item.category === 'Crystal Filter') {
      notes.push('BD Positioning: Monolithic Crystal Filter (MCF) for RF IF bandpass filtering (10.7 / 21.4 / 45 MHz) in two-way radios, medical telemetry, and industrial RF receivers.');
    }

    return notes.slice(0, 4);
  }

  // ==================== CANDIDATE TOKEN EXTRACTOR ====================
  // Detects if user text contains a Mercury P/N (or explicit "decode <series>" request)
  // while strictly avoiding false positives on Competitor P/Ns or normal parametric queries.
  function isCompetitorToken(tok) {
    return /^(?:SiT\d{4}|(?:NX|NZ|NT|NP|NV)\d{4}|(?:7C|7W|7X|7M|7B|7L|7P|8W|8X|8Y|8Z|8N|9H|AM|AW|BB|BF|BR)-|SG-|FA-|ABM\d|ASE|ASD\d|ASV|ASTX|AX\d|KC\d{4}|CX\d{4}|KT\d{4}|MC\d{4}|KV\d{4}|XY[A-Z]{3}|OA[A-Z]{4})/i.test(tok);
  }

  function extractMECToken(rawText) {
    const clean = normalizeInput(rawText);
    if (!clean) return null;

    // If the message explicitly asks to cross a competitor brand, never hijack as MEC decode
    if (/\b(sitime|txc|tcx|ndk|epson|abracon|taitien|kyocera|avx)\b|台灣晶技|台湾晶技|日本電波|日本电波|泰藝|泰艺|京瓷/i.test(clean)) {
      return null;
    }

    // Split into candidate tokens (keep hyphens, slashes, dots inside P/N)
    const tokens = clean.split(/[\s,\uFF0C;!?()\[\]"']+/).filter(Boolean);

    // Pass 1: Look for structured hyphenated MEC P/Ns or MCF tokens (high precision!)
    for (const rawTok of tokens) {
      const tok = rawTok.replace(/^[.:;]+|[.:;]+$/g, '').toUpperCase();
      if (tok.length < 5 || isCompetitorToken(tok)) continue;
      // Ignore pure temp ranges like -40+85, -40~+105, ±50ppm
      if (/^[-+±]?\d+(?:\.\d+)?(?:[~+-]+\d+)?(?:°?C|PPM|PPB|MHZ|KHZ|GHZ|PF|FS|V)?$/i.test(tok)) continue;
      // Must contain either a hyphen (most MEC P/Ns) OR match MCF format (10M15A49T / 21MQ15B)
      const looksHyphenMec = tok.includes('-') && /^(?:F[XHGMVOF])?(?:18V5|18V3|25V3|12V3|10|12|18|25|33|3|5)?(?:H|G|OC\d{2}|V?M|X|T\d{2}|SWO|ML?49|MP\d|HUS|U[15])/.test(tok);
      const looksMcf = /^\d+(?:\.\d+)?MQ?\d+(?:\.\d+)?[ABCD](?:49T|U1|U5)?$/i.test(tok);
      if (looksHyphenMec || looksMcf) {
        return { token: tok, explicitIntent: true };
      }
    }

    // Pass 2: Explicit decode/explain intent + bare Mercury Series (e.g., "What is HDEK326?", "Decode MER32T", "介紹 HY32")
    const hasDecodeIntent = /\b(decode|explain|what\s+is|tell\s+me\s+about|spec(?:s|ification)?\s*(?:of|for)?|datasheet\s*(?:of|for)?|info\s*(?:on|about)?|mec\s*p\/?n)\b|解析|解碼|查規格|規格是什麼|介紹一下|幫我看/i.test(clean);
    if (hasDecodeIntent || tokens.length === 1) {
      for (const rawTok of tokens) {
        const tok = rawTok.replace(/^[.:;?]+|[.:;?]+$/g, '').toUpperCase();
        if (tok.length < 2 || isCompetitorToken(tok)) continue;
        // Skip common English words / units
        if (/^(WHAT|IS|THE|SPEC|SPECS|DECODE|EXPLAIN|FOR|ME|ABOUT|PLEASE|MEC|PN|OF|ON|IN|TO|A|AN|XO|TCXO|VCXO|OCXO|CMOS|LVDS|LVPECL|HCSL|SMD|DIP|\d+[MKG]?HZ|\d+V)$/.test(tok)) continue;
        const stripped = (/^F[XHGMVOF]/.test(tok) && tok.length >= 4) ? tok.slice(2) : tok;
        const hit = findCatalogEntries(stripped);
        if (hit.length) {
          return { token: tok, explicitIntent: true, bareSeries: true };
        }
      }
    }

    return null;
  }

  // ==================== CORE DECODER ====================
  function decodeCoreToken(rawToken) {
    let input = String(rawToken || '').toUpperCase().trim();
    if (!input) return null;

    let erpPrefix = null;
    if (/^F[XHGMVOF]/.test(input) && input.length >= 4) {
      const p2 = input.slice(0, 2);
      erpPrefix = p2;
      input = (p2 === 'FV' && input.startsWith('FVM')) ? input.slice(1) : input.slice(2);
    }

    const decodedTokens = [];
    if (erpPrefix) {
      decodedTokens.push({ field: 'ERP Prefix', code: erpPrefix, meaning: ERP_PREFIX_DESC[erpPrefix] || 'Internal ERP Prefix' });
    }

    let m;

    // 1. OCXO (e.g. OC51S3-10.000-20/-40+85)
    if ((m = input.match(/^(OC\d{2})([TES])([35])-([0-9.]+)-(\d+)\/([+-]?\d+[+-]\d+)$/))) {
      const seriesCode = m[1] + m[2];
      const freqMHz = parseFreqToMHz(m[4]);
      const vVal = m[3] === '3' ? '3.3' : '5.0';
      const item = findCatalogEntries(seriesCode, { category: 'OCXO', freqMHz, voltageVal: vVal })[0] || null;
      decodedTokens.push(
        { field: 'Series', code: seriesCode, meaning: `OCXO Holder ${m[1]} · ${OUT_MAP[m[2]]}` },
        { field: 'VDD', code: m[3], meaning: VDD_STD[m[3]] },
        { field: 'Frequency', code: m[4], meaning: `${m[4]} MHz` },
        { field: 'Stability/Temp', code: `${m[5]}/${m[6]}`, meaning: `±${m[5]} ppb over ${m[6]}°C` }
      );
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'OCXO (Oven Controlled Crystal Oscillator)',
        series: item ? item.series : seriesCode,
        voltage: `${VDD_STD[m[3]]} (Code "${m[3]}")`,
        output: OUT_MAP[m[2]],
        frequency: `${m[4]} MHz`,
        freqMHz,
        stability: `±${m[5]} ppb over ${m[6]}°C`,
        extra: 'SC-cut / IT-cut high-stability ovenized reference',
        schemaNote: 'OCXO places Supply Voltage as an infix ("3"=3.3V, "5"=5.0V) and expresses stability in ±ppb.'
      });
    }

    // 2. TCXO / VCTCXO (e.g. MER32T33-32.768K-5.0/-40+85, VM32S33-26.000-1.0/-40+85)
    if ((m = input.match(/^(V?)(M(?:ER|E|JF|QN|QF|TF)?\d{1,3})([STPDQC])(18V5|33|28|25|18|50|3|5)-([0-9.]+K?)-([0-9.]+)\/([+-]?\d+[+-]\d+)(?:-(AB))?$/))) {
      const isVC = m[1] === 'V';
      const baseSeries = m[2] + m[3] + (m[8] ? '-AB' : '');
      const freqMHz = parseFreqToMHz(m[5]);
      const vMapVal = { '18': '1.8', '25': '2.5', '28': '2.8', '3': '3.0', '33': '3.3', '5': '5.0', '50': '5.0', '18V5': '1.8~5.0' }[m[4]];
      const item = findCatalogEntries((isVC ? 'V' : '') + baseSeries, { category: 'TCXO/VCTCXO', freqMHz, voltageVal: vMapVal })[0] || null;
      decodedTokens.push(
        { field: 'Type/Series', code: m[1] + m[2] + m[3], meaning: `${isVC ? 'VCTCXO' : 'TCXO'} · ${OUT_MAP[m[3]]}` },
        { field: 'VDD', code: m[4], meaning: VDD_TCXO[m[4]] || m[4] },
        { field: 'Frequency', code: m[5], meaning: m[5].endsWith('K') ? `${m[5]}Hz` : `${m[5]} MHz` },
        { field: 'Stability/Temp', code: `${m[6]}/${m[7]}`, meaning: `±${m[6]} ppm over ${m[7]}°C` }
      );
      if (m[8]) decodedTokens.push({ field: 'Option', code: 'AB', meaning: 'Adapter Board Package' });
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: isVC ? 'VCTCXO (Voltage Controlled TCXO)' : 'TCXO (Temperature Compensated Crystal Oscillator)',
        series: item ? item.series : (m[1] + baseSeries),
        voltage: `${VDD_TCXO[m[4]] || m[4]} (Code "${m[4]}")`,
        output: OUT_MAP[m[3]],
        frequency: m[5].endsWith('K') ? `${m[5]}Hz` : `${m[5]} MHz`,
        freqMHz,
        stability: `±${m[6]} ppm over ${m[7]}°C`,
        extra: m[8] ? 'Adapter Board (-AB)' : (isVC ? 'Voltage Control (EFC) on Pad 1' : 'Fixed-frequency TCXO'),
        schemaNote: m[4] === '3'
          ? 'Schema Watchout: In TCXO/VCTCXO, code "3" = +3.0V while "33" = +3.3V — verify customer rail!'
          : 'TCXO/VCTCXO places voltage as an infix after Holder + Output letter and uses explicit ±ppm/temp.'
      });
    }

    // 3. Monolithic Crystal Filter (MCF) (e.g. 10M15A49T, 21MQ15B)
    if ((m = input.match(/^([0-9.]+)(MQ|M)([0-9.]+)([ABCD])(49T|U1|U5)?(?:\/([+-]?\d+[+-]\d+))?$/))) {
      const seriesLookup = m[2] === 'MQ' ? 'MQ' : (m[5] || '49T');
      const freqMHz = parseFloat(m[1]) === 10 ? 10.7 : (parseFloat(m[1]) === 21 ? 21.4 : parseFloat(m[1]));
      const item = findCatalogEntries(seriesLookup, { category: 'Crystal Filter' })[0] || null;
      const poles = { A: '2 Poles', B: '4 Poles', C: '6 Poles', D: '8 Poles' }[m[4]];
      decodedTokens.push(
        { field: 'Center Freq', code: m[1], meaning: `${freqMHz} MHz` },
        { field: 'Series', code: seriesLookup, meaning: `Monolithic Crystal Filter (${poles})` },
        { field: 'Pass BW', code: m[3], meaning: `±${parseFloat(m[3]) / 2} kHz (3 dB BW)` },
        { field: 'Poles', code: m[4], meaning: poles }
      );
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'Monolithic Crystal Filter (M.C.F.)',
        series: item ? item.series : seriesLookup,
        voltage: 'Passive (No VDD)',
        output: `Monolithic Bandpass (${poles})`,
        frequency: `${freqMHz} MHz (Code "${m[1]}")`,
        freqMHz,
        stability: m[6] ? `${m[6]}°C (Custom)` : '-20°C to +70°C (Standard)',
        extra: `3 dB Bandwidth: ±${parseFloat(m[3]) / 2} kHz · ${poles}`,
        schemaNote: 'Crystal Filters are the only Mercury family placing Center Frequency as the leading prefix.'
      });
    }

    // 4. SSXO (Spread Spectrum Clock Oscillator — HM_B / HM_C / HM_D / Legacy Group R e.g. FH3HM572-ET-16.000R-C1.5)
    if ((m = input.match(/^(18V3|25V3|18|25|3)(HM\d{2,3})-([A-HJ])(T?)-([0-9.]+)([A-Z])-([CD][0-9.]+)$/))) {
      const freqMHz = parseFreqToMHz(m[5]);
      const grp = m[6];
      let items = findCatalogEntries(m[2], { category: 'Clock Oscillator', group: grp, freqMHz });
      const isLegacyGroup = !items.length;
      if (isLegacyGroup) {
        items = findCatalogEntries(m[2], { category: 'Clock Oscillator', group: 'D', freqMHz });
        if (!items.length) items = findCatalogEntries(m[2], { category: 'Clock Oscillator', group: 'B', freqMHz });
        if (!items.length) items = findCatalogEntries(m[2], { category: 'Clock Oscillator', freqMHz });
      }
      const item = items[0] || null;
      const spreadDesc = (m[7].startsWith('C') ? 'Center Spread ±' : 'Down Spread -') + m[7].slice(1) + '%';
      decodedTokens.push(
        { field: 'VDD', code: m[1], meaning: VDD_STD[m[1]] },
        { field: 'Series', code: `${m[2]}_${grp}`, meaning: isLegacyGroup ? `Legacy SSXO Group "${grp}" (Active equiv: ${item ? item.series : m[2] + '_D'})` : `Spread Spectrum XO (${m[2]}_${grp})` },
        { field: 'Stab/Temp', code: m[3] + m[4], meaning: `${decodeOscStability(m[3])}${m[4] === 'T' ? ' + OE Pad 1' : ''}` },
        { field: 'Frequency', code: m[5], meaning: `${m[5]} MHz` },
        { field: 'Spread', code: m[7], meaning: spreadDesc }
      );
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'Spread Spectrum Clock Oscillator (SSXO — EMI Reduction)',
        series: isLegacyGroup ? `${m[2]}_${grp} (Active equiv: ${item ? item.series : m[2] + '_D'})` : (item ? item.series : `${m[2]}_${grp}`),
        voltage: `${VDD_STD[m[1]]} (Code "${m[1]}")`,
        output: 'CMOS (Spread Spectrum)',
        frequency: `${m[5]} MHz`,
        freqMHz,
        stability: decodeOscStability(m[3]),
        extra: `IC Group "${grp}"${isLegacyGroup ? ' (Legacy — use active _D datasheet)' : ''} · ${spreadDesc} · ${m[4] === 'T' ? 'OE on Pad 1' : 'No OE'}`,
        schemaNote: isLegacyGroup
          ? `Legacy Group "${grp}" is retired from the online catalog; active drop-in replacement is ${item ? item.series : m[2] + '_D'} (1–160 MHz, up to 18 dB EMI reduction).`
          : 'HM_D delivers up to 18 dB EMI reduction without PCB redesign.'
      });
    }

    // 5. VCXO (e.g. 3GPJFN578-E-100N-644.530)
    if ((m = input.match(/^(18|25|33|3)(G(?:C?[PDCQT]?(?:JFN|QN|QF))?\d{1,3})-([A-J]|C\d+|F\d+|J\d+)-(\d+)([MNT])-([0-9.]+)$/))) {
      const freqMHz = parseFreqToMHz(m[6]);
      const item = findCatalogEntries(m[2], { category: 'VCXO', freqMHz })[0] || null;
      const qual = { M: 'Maximum', N: 'Minimum', T: 'Typical (±20%)' }[m[5]];
      decodedTokens.push(
        { field: 'VDD', code: m[1], meaning: VDD_STD[m[1]] },
        { field: 'Series', code: m[2], meaning: `VCXO (${item ? item.output : 'CMOS/Diff'})` },
        { field: 'Stab/Temp', code: m[3], meaning: decodeOscStability(m[3]) },
        { field: 'Pull Range', code: m[4] + m[5], meaning: `±${m[4]} ppm (${qual})` },
        { field: 'Frequency', code: m[6], meaning: `${m[6]} MHz` }
      );
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'VCXO (Voltage Controlled Crystal Oscillator)',
        series: item ? item.series : m[2],
        voltage: `${VDD_STD[m[1]]} (Code "${m[1]}")`,
        output: item ? item.output : 'CMOS / Differential',
        frequency: `${m[6]} MHz`,
        freqMHz,
        stability: decodeOscStability(m[3]),
        extra: `Pullability: ±${m[4]} ppm (${qual}) · Control Voltage (Vc) on Pad 1`,
        schemaNote: 'VCXO uses root prefix "G" and encodes Pulling Range + M/N/T qualifier before Frequency.'
      });
    }

    // 6. Differential Clock Oscillator (e.g. 3HDEK3261-H-156.250, FH18HDK3261-E-25.000)
    if ((m = input.match(/^(25V3|18|25|3)(H(?:C)?(?:CL|[PDCQT])(?:EK|JK|RK|WH|JFN|QN|QF|K)\d{3})([12])-([A-J]|C\d+|F\d+|J\d+)-([0-9.]+)$/))) {
      const freqMHz = parseFreqToMHz(m[5]);
      const vVal = { '18': '1.8', '25': '2.5', '3': '3.3', '25V3': '2.5~3.3' }[m[1]];
      const item = findCatalogEntries(m[2], { category: 'Clock Oscillator', freqMHz, voltageVal: vVal })[0] || null;
      const archMatch = m[2].match(/(CL|EK|JK|RK|WH|JFN|QN|QF|K)\d{3}$/);
      const arch = archMatch ? archMatch[1] : '';
      decodedTokens.push(
        { field: 'VDD', code: m[1], meaning: VDD_STD[m[1]] },
        { field: 'Series', code: m[2], meaning: `${item ? item.output : 'Differential'} XO (${item ? item.dimensions : ''})` },
        { field: 'OE Pad', code: m[3], meaning: `Output Enable on Pad #${m[3]}` },
        { field: 'Stab/Temp', code: m[4], meaning: decodeOscStability(m[4]) },
        { field: 'Frequency', code: m[5], meaning: `${m[5]} MHz` }
      );
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'Differential Clock Oscillator (XO)',
        series: item ? item.series : m[2],
        voltage: `${VDD_STD[m[1]]} (Code "${m[1]}")`,
        output: item ? item.output : 'Differential',
        frequency: `${m[5]} MHz`,
        freqMHz,
        stability: decodeOscStability(m[4]),
        extra: `OE on Pad #${m[3]} · ${ARCH_NOTES[arch] || 'Differential SMD Oscillator'}`,
        schemaNote: 'Differential XOs append the OE-pad digit ("1" or "2") directly after the 3-digit package/pad code.'
      });
    }

    // 7. CMOS / Car-Grade / Low-V / kHz XO (supports custom M40, /-40+105, trailing Y, and -S duty!)
    if ((m = input.match(/^(12V3|10|12|18|25|3|5)(H(?:UA|JN|TF|Y|U|A|S)?\d{1,2}|SWO)-([A-J]|K\d+|M\d+|C\d+|F\d+|J\d+)(T?)-([0-9.]+K?)(Y?)(?:\/([+-]?\d+[+-]\d+))?(-S)?$/))) {
      const freqMHz = parseFreqToMHz(m[5]);
      const vVal = { '10': '1.0', '12': '1.2', '18': '1.8', '25': '2.5', '3': '3.3', '5': '5.0', '12V3': '1.2~3.3' }[m[1]];
      const item = findCatalogEntries(m[2], { category: 'Clock Oscillator', freqMHz, voltageVal: vVal })[0] || null;
      const isHY = m[2].startsWith('HY');
      const stabText = decodeOscStability(m[3], m[7]);
      decodedTokens.push(
        { field: 'VDD', code: m[1], meaning: VDD_STD[m[1]] },
        { field: 'Series', code: m[2], meaning: `${isHY ? 'Automotive Car-Grade ' : ''}CMOS XO (${item ? item.dimensions : ''})` },
        { field: 'Stab/Temp', code: m[3] + (m[7] ? '/' + m[7] : ''), meaning: stabText },
        { field: 'Pin 1', code: m[4] || '(none)', meaning: m[4] === 'T' ? 'Tri-State Output Enable (OE)' : 'No Connection' },
        { field: 'Frequency', code: m[5], meaning: m[5].endsWith('K') ? `${m[5]}Hz` : `${m[5]} MHz` }
      );
      if (m[6]) decodedTokens.push({ field: 'Option', code: 'Y', meaning: 'Special / Factory Option "Y"' });
      if (m[8]) decodedTokens.push({ field: 'Duty Cycle', code: '-S', meaning: 'Tight Symmetry 50% ± 5% (45/55%)' });
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: isHY ? 'Clock Oscillator — Automotive Car Grade (AEC-Q)' : 'Clock Oscillator (CMOS / kHz / Low-Voltage)',
        series: item ? item.series : m[2],
        voltage: `${VDD_STD[m[1]]} (Code "${m[1]}")`,
        output: item ? item.output : 'CMOS',
        frequency: m[5].endsWith('K') ? `${m[5]}Hz` : `${m[5]} MHz`,
        freqMHz,
        stability: stabText,
        extra: `${m[4] === 'T' ? 'OE on Pad 1' : 'No OE'} · Duty Cycle: ${m[8] ? '50% ± 5% (-S)' : '50% ± 10% (Std)'}${m[6] ? ' · Factory Opt "Y"' : ''}`,
        schemaNote: isHY ? 'HY is Mercury\'s Car Grade (-40°C to +125°C, 150 fs) automotive CMOS series.' : 'Standard CMOS XOs place Supply Voltage at position [1] and Frequency at the end.'
      });
    }

    // 8. 32.768 kHz Tuning-Fork Crystal (e.g. X3215-32.768K-12.5-10)
    if ((m = input.match(/^(X2012|X3215|T26|T38)-(32\.768K)-([0-9.]+)(?:-(\d+))?$/))) {
      const item = findCatalogEntries(m[1], { category: 'Quartz Crystal' })[0] || null;
      decodedTokens.push(
        { field: 'Series', code: m[1], meaning: `32.768 kHz Tuning-Fork Crystal (${item ? item.dimensions : ''})` },
        { field: 'Frequency', code: '32.768K', meaning: '32.768 kHz' },
        { field: 'Load CL', code: m[3], meaning: `${m[3]} pF` },
        { field: '25°C Tol', code: m[4] || '(blank)', meaning: `±${m[4] || '20'} ppm @ 25°C` }
      );
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'Quartz Crystal — 32.768 kHz Tuning Fork',
        series: m[1],
        voltage: 'Passive (No VDD)',
        output: 'Passive XT-Cut Resonator',
        frequency: '32.768 kHz',
        freqMHz: 0.032768,
        stability: `±${m[4] || '20'} ppm @ 25°C`,
        extra: `Load Capacitance: ${m[3]} pF`,
        schemaNote: 'Leaving position [4] blank on 32.768 kHz crystals specifies standard ±20 ppm @ 25°C.'
      });
    }

    // 9. MHz Quartz Crystal (Full OR Short Sales Format e.g. FXX32-25.000-18-10/10I or FXM49G-10.000-20)
    if ((m = input.match(/^(X11|X21|X22|X32|MJ|MQ|M49G?|ML49|MP4|MP5|MP24|MP25|H49|HUS|HUSL|U1|U5)-([0-9.]+)(A3|A5|B|SL)?-([0-9S]+)([VKRGI]?)(?:-(\d+)\/(\d+)([WXYFGHIJKLMN])(?:\/(.+))?)?$/))) {
      const freqMHz = parseFreqToMHz(m[2]);
      const item = findCatalogEntries(m[1], { category: 'Quartz Crystal', freqMHz })[0] || null;
      const cutMap = { '': 'AT-Cut Fundamental', 'A3': 'AT-Cut 3rd Overtone', 'A5': 'AT-Cut 5th Overtone', 'B': 'BT-Cut Fundamental', 'SL': 'SL-Cut Fundamental' };
      const hasTol = !!(m[6] && m[7] && m[8]);
      decodedTokens.push(
        { field: 'Series', code: m[1], meaning: `Quartz Crystal (${item ? item.dimensions : ''})` },
        { field: 'Frequency', code: m[2] + (m[3] || ''), meaning: `${m[2]} MHz · ${cutMap[m[3] || '']}` },
        { field: 'Load CL', code: m[4], meaning: m[4] === 'S' ? 'Series Resonant' : `${m[4]} pF` }
      );
      if (hasTol) {
        decodedTokens.push({ field: 'Tol/Stab/Temp', code: `${m[6]}/${m[7]}${m[8]}`, meaning: `±${m[6]} ppm @25°C / ±${m[7]} ppm over ${XTAL_TEMP[m[8]]}` });
      }
      return finalizeDecode('exact', rawToken, input, erpPrefix, item, decodedTokens, {
        family: 'Quartz Crystal Unit (Passive Resonator)',
        series: item ? item.series : m[1],
        voltage: 'Passive (No VDD)',
        output: cutMap[m[3] || ''],
        frequency: `${m[2]} MHz`,
        freqMHz,
        stability: hasTol ? `Tol ±${m[6]} ppm (@25°C) / Stab ±${m[7]} ppm over ${XTAL_TEMP[m[8]]} (Code "${m[8]}")` : 'Standard datasheet tolerance/temp (omitted in short P/N)',
        extra: `Load Cap: ${m[4] === 'S' ? 'Series' : m[4] + ' pF'}${m[5] ? ' · Opt "' + m[5] + '"' : ''}${m[9] ? ' · Special: ' + m[9] : ''}`,
        schemaNote: 'Crystal temperature codes (Y=-20~70°C, I=-40~85°C, K=-40~105°C, L=-40~125°C) differ from Oscillator stability codes.'
      });
    }

    // 10. Direct Bare Series Lookup (e.g. "HDEK326", "MER32T", "HY32")
    const bareHit = findCatalogEntries(input)[0] || null;
    if (bareHit) {
      decodedTokens.push({ field: 'Series', code: bareHit.series, meaning: `${bareHit.category} (${bareHit.dimensions})` });
      return finalizeDecode('series', rawToken, input, erpPrefix, bareHit, decodedTokens, {
        family: bareHit.category,
        series: bareHit.series,
        voltage: bareHit.voltage ? bareHit.voltage + ' V' : 'Passive (No VDD)',
        output: bareHit.output || 'Passive Resonator / Filter',
        frequency: bareHit.frequency,
        freqMHz: null,
        stability: bareHit.stability || 'See datasheet',
        extra: bareHit.features || 'Base series overview — enter full orderable P/N to decode exact voltage, stability & frequency.',
        schemaNote: 'Base series lookup — paste a full orderable P/N (e.g. 3' + bareHit.series + '-ET-25.000) for character-by-character decoding.'
      });
    }

    // 11. Fuzzy Typo Recovery (e.g. HPK56710D-156.250 -> 3HPK5761-D-156.250)
    return runFuzzyRecovery(rawToken, input, erpPrefix, decodedTokens);
  }

  function runFuzzyRecovery(rawToken, input, erpPrefix, decodedTokens) {
    const corrections = [];
    let work = input;
    let freqStr = null, freqMHz = null;

    const lastSeg = work.match(/-([0-9]+(?:\.[0-9]+)?K?)$/);
    if (lastSeg) {
      freqStr = lastSeg[1];
      freqMHz = parseFreqToMHz(freqStr);
      work = work.slice(0, -lastSeg[0].length);
    }

    let vddCode = null;
    const vPrefix = work.match(/^(18V5|18V3|25V3|12V3|10|12|18|25|33|3|5)(?=[HG])/);
    if (vPrefix) {
      vddCode = vPrefix[1];
      work = work.slice(vddCode.length);
    }

    const coreMatch = work.match(/^([A-Z]+)(\d{2,})(.*)$/);
    const candidates = [];
    if (coreMatch) {
      const [, letters, digitsAll, afterDigits] = coreMatch;
      CATALOG.forEach(item => {
        const norm = normalizeSeriesKey(item.series);
        const sm = norm.match(/^([A-Z]+)(\d+)$/);
        if (!sm) return;
        const [, sLetters, sDigits] = sm;
        if (digitsAll.length < sDigits.length) return;
        const candDigits = digitsAll.slice(0, sDigits.length);
        const residual = digitsAll.slice(sDigits.length) + afterDigits;
        const letDist = damerauLevenshtein(letters, sLetters);
        const digDist = damerauLevenshtein(candDigits, sDigits);
        if (letDist <= 1 && digDist <= 1) {
          let score = 100 - letDist * 25 - digDist * 15;
          const transposed = isAdjacentTransposition(candDigits, sDigits);
          if (transposed) score += 6;
          const fCheck = checkFreqInCatalogRange(freqMHz, item);
          if (fCheck.ok === true) score += 12;
          if (fCheck.ok === false) score -= 25;
          candidates.push({ item, score, letDist, digDist, transposed, matchedToken: letters + candDigits, residual, fCheck });
        }
      });
    }

    candidates.sort((a, b) => b.score - a.score);
    if (!candidates.length || candidates[0].score < 70) return null;

    const best = candidates[0];
    const item = best.item;
    const isDiffXO = item.category === 'Clock Oscillator' && /\d{3}$/.test(item.series);

    if (best.letDist > 0 || best.digDist > 0) {
      corrections.push(best.transposed
        ? `Series Typo (Digit Transposition): "${best.matchedToken}" → Official Series "${item.series}".`
        : `Series Typo Recovery: "${best.matchedToken}" → Official Series "${item.series}" (${Math.min(98, best.score)}% confidence).`);
    }
    if (!vddCode && (item.category === 'Clock Oscillator' || item.category === 'VCXO')) {
      const vList = item.voltages.map(v => `"${voltageValueToCode(v)}"=+${v}V`).join(', ');
      corrections.push(`Missing Leading Supply Voltage Prefix: Mercury ${item.category} P/Ns require a voltage code (${vList}).`);
    }

    let oePad = null, stabCode = null, stabDesc = null;
    const res = (best.residual || '').replace(/^-+/, '');
    if (isDiffXO && res) {
      let rm;
      if ((rm = res.match(/^([12])0([A-J]|C\d+|F\d+|J\d+)$/))) {
        oePad = rm[1]; stabCode = rm[2]; stabDesc = decodeOscStability(stabCode);
        corrections.push(`Separator Typo ("0" → "-"): Tail "${res}" decoded as Pad #${oePad} OE + stray "0" (adjacent key to "-") + Stability "${stabCode}" (${stabDesc}).`);
      } else if ((rm = res.match(/^([12])[-_]?([A-J]|C\d+|F\d+|J\d+)$/))) {
        oePad = rm[1]; stabCode = rm[2]; stabDesc = decodeOscStability(stabCode);
      } else if ((rm = res.match(/^([A-J]|C\d+|F\d+|J\d+)$/))) {
        oePad = '1'; stabCode = rm[1]; stabDesc = decodeOscStability(stabCode);
        corrections.push(`Missing OE Pad Digit: Defaulted to Pad #1 with Stability "${stabCode}".`);
      }
    }

    const vPrefixes = vddCode ? [vddCode] : (item.voltages.length ? item.voltages.slice().reverse().map(voltageValueToCode) : ['3']);
    const suggestedMPNs = [];
    if (isDiffXO && freqStr) {
      vPrefixes.forEach(vc => suggestedMPNs.push({ mpn: `${vc}${item.series}${oePad || '1'}-${stabCode || 'D'}-${freqStr}`, label: VDD_STD[vc] || vc }));
    } else if (item.category === 'Clock Oscillator' && freqStr) {
      vPrefixes.forEach(vc => suggestedMPNs.push({ mpn: `${vc}${item.series}-${stabCode || 'D'}T-${freqStr}`, label: VDD_STD[vc] || vc }));
    }

    decodedTokens.push(
      { field: 'VDD', code: vddCode || '(omitted)', meaning: vddCode ? VDD_STD[vddCode] : `Missing — supports ${item.voltage} V` },
      { field: 'Series (Recovered)', code: `${best.matchedToken} → ${item.series}`, meaning: `${item.category} (${item.dimensions})` }
    );
    if (oePad) decodedTokens.push({ field: 'OE Pad', code: oePad, meaning: `Output Enable on Pad #${oePad}` });
    if (stabCode) decodedTokens.push({ field: 'Stab/Temp', code: stabCode, meaning: stabDesc });
    if (freqStr) decodedTokens.push({ field: 'Frequency', code: freqStr, meaning: freqStr.endsWith('K') ? `${freqStr}Hz` : `${freqStr} MHz` });

    return finalizeDecode('fuzzy', rawToken, input, erpPrefix, item, decodedTokens, {
      family: `${item.category}${isDiffXO ? ' — Differential SMD' : ''}`,
      series: item.series,
      voltage: vddCode ? `${VDD_STD[vddCode]} (Code "${vddCode}")` : `Omitted ⚠ — Series supports ${item.voltage || 'See PDF'} V`,
      output: item.output || 'See Datasheet',
      frequency: freqStr ? (freqStr.endsWith('K') ? `${freqStr}Hz` : `${freqStr} MHz`) : item.frequency,
      freqMHz,
      stability: stabDesc || `${item.stability} (confirm code)`,
      extra: isDiffXO ? `OE Pad #${oePad || '1'} · ${item.features || 'Differential XO'}` : (item.features || 'Verify in PDF'),
      schemaNote: 'Smart typo recovery reconstructed the valid official Mercury orderable MPN(s) below.'
    }, { confidence: Math.min(98, Math.max(65, best.score)), corrections, suggestedMPNs });
  }

  function finalizeDecode(mode, rawToken, cleanPN, erpPrefix, item, decodedTokens, fields, extraMeta = {}) {
    const freqCheck = checkFreqInCatalogRange(fields.freqMHz, item);
    const related = findRelatedSeries(item);
    const learningNotes = buildLearningAdvice(item, fields, { erpPrefix, cleanPN });
    const officialMPN = (extraMeta.suggestedMPNs && extraMeta.suggestedMPNs.length)
      ? extraMeta.suggestedMPNs[0].mpn
      : (mode === 'series' ? (item ? item.series : cleanPN) : cleanPN);

    const specRows = [
      { k: 'Product Family', v: fields.family },
      { k: 'Official Series', v: fields.series },
      { k: 'Package Dimensions', v: item ? item.dimensions : 'See Datasheet' },
      { k: 'Output Logic / Mode', v: fields.output },
      { k: 'Supply Voltage', v: fields.voltage },
      { k: 'Target Frequency', v: fields.frequency + (freqCheck.ok === true ? ' (✓ In Range)' : (freqCheck.ok === false ? ' (⚠ Out of Range)' : '')) },
      { k: 'Catalog Freq Range', v: item ? item.frequency : 'See Datasheet' },
      { k: 'Stability & Temp', v: fields.stability },
      { k: 'Key Specs / Options', v: fields.extra },
      { k: 'Cost / Positioning Tier', v: item ? (COST_TIER_LABELS[item.costTier] || `Tier ${item.costTier}`) : 'See Sales' }
    ];
    if (item && item.jitterFs) {
      specRows.splice(8, 0, { k: 'Verified RMS Jitter', v: `${item.jitterFs} fs typ (from official PDF audit)` });
    }

    return {
      mode,
      rawToken,
      cleanPN,
      erpPrefix,
      officialMPN,
      confidence: extraMeta.confidence || (mode === 'exact' ? 100 : 95),
      item,
      fields,
      decodedTokens,
      specRows,
      freqCheck,
      corrections: extraMeta.corrections || [],
      suggestedMPNs: extraMeta.suggestedMPNs || [],
      learningNotes,
      related
    };
  }

  function decodeFromText(text) {
    const cand = extractMECToken(text);
    if (!cand) return null;
    const res = decodeCoreToken(cand.token);
    if (!res) return null;
    return res;
  }

  return {
    decodeFromText,
    decodeCoreToken,
    extractMECToken
  };
}));
