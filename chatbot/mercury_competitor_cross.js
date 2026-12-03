/* ============================================================================
 * Mercury Crystal — Competitor P/N Decoder & Hybrid Cross-Reference Engine (UMD)
 * Consumes pure data from `mercury_competitor_db.js` (auto-compiled from
 * `competitor_db/vendors/*.json` — SiTime, TXC, NDK, Abracon, Taitien, Kyocera AVX).
 *
 * Clean separation of concerns:
 *   - `mercury_competitor_db.js`    = auto-generated vendor/series DATA only
 *   - `mercury_competitor_cross.js` = deterministic MPN DECODER, honest verdict
 *     grading (DROP_IN / NEAR_CROSS / SPEC_GAP), side-by-side spec diff,
 *     application intelligence, and dual-safe public/internal FAE guidance.
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    let db = null;
    try { db = require('./mercury_competitor_db.js'); } catch (e) { db = null; }
    module.exports = factory(db);
  } else {
    root.MercuryCompetitorCross = factory(root.MercuryCompetitorDB || null);
  }
}(typeof self !== 'undefined' ? self : this, function (DB) {

  function asArray(v) {
    if (v == null) return [];
    return Array.isArray(v) ? v : [v];
  }

  const VENDORS = (DB && Array.isArray(DB.vendors)) ? DB.vendors : [];
  const SERIES = (DB && Array.isArray(DB.series)) ? DB.series : [];

  function getVendor(vendorId) {
    return VENDORS.find(v => v.id === vendorId) || {
      id: vendorId || 'unknown',
      name: vendorId || 'Competitor',
      fullName: vendorId || 'Competitor',
      technology: 'Quartz',
      generalCrossNotes: []
    };
  }

  function dimCodeToDisplay(code) {
    const map = {
      '1210': '1.2 × 1.0 mm (1210)',
      '1508': '1.5 × 0.8 mm (CSP)',
      'CSP1508': '1.5 × 0.8 mm (CSP)',
      '1610': '1.6 × 1.0 mm (1610)',
      'SOT23-5': '2.9 × 2.8 mm (SOT23-5)',
      '1612': '1.6 × 1.2 mm (1612)',
      '2012': '2.0 × 1.2 mm (2012)',
      '2016': '2.0 × 1.6 mm (2016)',
      '2520': '2.5 × 2.0 mm (2520)',
      '3215': '3.2 × 1.5 mm (3215)',
      '3225': '3.2 × 2.5 mm (3225)',
      '5032': '5.0 × 3.2 mm (5032)',
      '7050': '7.0 × 5.0 mm (7050)',
      '9070': '9.0 × 7.0 mm (9070)',
      '9775': '9.7 × 7.5 mm (Mini SMD OCXO)'
    };
    return map[code] || code;
  }

  function formatFreqDisplay(mhz) {
    if (mhz == null || isNaN(mhz)) return null;
    if (mhz < 1) return +(mhz * 1000).toFixed(3) + ' kHz';
    return +Number(mhz).toFixed(4) + ' MHz';
  }

  function findSeriesByName(name) {
    const target = String(name || '').trim().toLowerCase();
    if (!target) return null;
    for (const r of SERIES) {
      if (String(r.series || '').toLowerCase() === target) {
        return { vendor: getVendor(r.vendorId), record: r };
      }
      if (asArray(r.aliases).some(a => String(a || '').toLowerCase() === target)) {
        return { vendor: getVendor(r.vendorId), record: r };
      }
    }
    for (const r of SERIES) {
      const sLow = String(r.series || '').toLowerCase();
      if ((sLow.length >= 4 && target.startsWith(sLow)) || (sLow.length >= 6 && sLow.startsWith(target))) {
        return { vendor: getVendor(r.vendorId), record: r };
      }
    }
    return null;
  }

  function findPkgInfo(record, dimCode, vendorCode) {
    const pkgs = asArray(record.packages);
    if (vendorCode) {
      const byV = pkgs.find(p => p.vendorCode && p.vendorCode.toUpperCase() === String(vendorCode).toUpperCase());
      if (byV) return byV;
    }
    if (dimCode) {
      const byD = pkgs.find(p => p.dimCode === dimCode);
      if (byD) return byD;
    }
    return pkgs.length === 1 ? pkgs[0] : (pkgs[0] || null);
  }

  // ==================== EXTENSIBLE VENDOR DECODER REGISTRY ====================
  const CUSTOM_DECODERS = {};
  function registerVendorDecoder(vendorId, fn) {
    CUSTOM_DECODERS[vendorId] = fn;
  }

  // ==================== DETERMINISTIC COMPETITOR P/N DECODER ====================
  function decodeCompetitorPN(text) {
    if (!SERIES.length) return null;
    const raw = String(text || '')
      .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .trim();
    if (!raw) return null;
    const upper = raw.toUpperCase();

    // 0. Check any registered custom vendor decoders (for future vendors like Epson, Abracon, Kyocera)
    for (const vid of Object.keys(CUSTOM_DECODERS)) {
      const customHit = CUSTOM_DECODERS[vid](raw, { SERIES, VENDORS, findSeriesByName, buildCrossResult });
      if (customHit) return customHit;
    }

    // 1. SiTime P/N (e.g. SiT8008BI-73-33E-48.000000, SiT9501AI-2B3-33N156.250000, SiT5356AI-FQ-33E0-10.000000)
    const sitMatch = raw.match(/\bSiT\d{4,5}[A-Z0-9.\-]*/i);
    if (sitMatch) {
      const fullToken = sitMatch[0];
      const baseModel = fullToken.match(/^(SiT\d{4,5})/i)[1];
      const hit = findSeriesByName(baseModel);
      if (hit) {
        const extracted = {};
        const decodedFields = [{ field: 'Family', code: baseModel.toUpperCase(), meaning: `SiTime ${hit.record.series} (${hit.record.subCategory})` }];

        const revTemp = fullToken.match(/^SiT\d{4,5}([A-Z])([CIEAMGH])(?:-|$)/i);
        if (revTemp) {
          decodedFields.push({ field: 'Rev', code: revTemp[1].toUpperCase(), meaning: `Silicon Rev ${revTemp[1].toUpperCase()}` });
          const tc = revTemp[2].toUpperCase();
          const isAutoSiTime = /^SiT(89|20|939)/i.test(baseModel) || asArray(hit.record.tags).includes('aec-q');
          if (tc === 'C') { extracted.maxTempC = 70; decodedFields.push({ field: 'Temp', code: 'C', meaning: '-20~+70°C Commercial' }); }
          else if (tc === 'I') { extracted.maxTempC = 85; decodedFields.push({ field: 'Temp', code: 'I', meaning: '-40~+85°C Industrial' }); }
          else if (tc === 'E') {
            if (isAutoSiTime && hit.record.maxTempC >= 125) {
              extracted.maxTempC = 125;
              decodedFields.push({ field: 'Temp', code: 'E', meaning: '-40~+125°C Auto Grade 1 (AEC-Q100)' });
            } else {
              extracted.maxTempC = 105;
              decodedFields.push({ field: 'Temp', code: 'E', meaning: '-40~+105°C Extended Ind' });
            }
          }
          else if (tc === 'A' || tc === 'M') { extracted.maxTempC = 125; decodedFields.push({ field: 'Temp', code: tc, meaning: '-40~+125°C Auto Grade 1' }); }
          else if (tc === 'G' || tc === 'H') { extracted.maxTempC = 150; decodedFields.push({ field: 'Temp', code: tc, meaning: '-40~+150°C Auto Grade 0' }); }
        }

        const segs = fullToken.split('-');
        if (segs.length >= 2) {
          const pkgSeg = segs[1].toUpperCase();
          if (pkgSeg === 'JE' || pkgSeg === 'J8' || pkgSeg === 'J4') {
            extracted.dimCode = 'CSP1508';
            decodedFields.push({ field: 'Package', code: pkgSeg, meaning: '1.5 × 0.8 mm CSP' });
          } else if (/^[1-4][PABCE1-4][1-38]$/.test(pkgSeg) && asArray(hit.record.outputs).length > 1) {
            // Differential 3-char block: [Output][Package][Stability] e.g. 2B3 = LVDS, 3225, ±50ppm
            const outMap = { '1': 'LVPECL', '2': 'LVDS', '3': 'HCSL', '4': 'LPHCSL' };
            const validDims = asArray(hit.record.packages).map(p => p.dimCode);
            const matchedPkg = asArray(hit.record.packages).find(p => p.vendorCode && p.vendorCode.toUpperCase() === pkgSeg[1]);
            const pkgMap = { 'P': '2016', 'A': '2520', 'B': '3225', 'C': '5032', 'E': validDims.includes('7050') ? '7050' : (validDims.includes('3225') ? '3225' : validDims[0]), '1': '3225', '2': '5032', '3': '7050' };
            const stabMap = { '1': 20, '2': 25, '3': 50, '8': 30 };
            if (outMap[pkgSeg[0]]) { extracted.output = outMap[pkgSeg[0]]; decodedFields.push({ field: 'Output', code: pkgSeg[0], meaning: extracted.output }); }
            const resolvedDim = matchedPkg ? matchedPkg.dimCode : (pkgMap[pkgSeg[1]] || null);
            if (resolvedDim && (!validDims.length || validDims.includes(resolvedDim))) {
              extracted.dimCode = resolvedDim;
              decodedFields.push({ field: 'Package', code: pkgSeg[1], meaning: dimCodeToDisplay(extracted.dimCode) });
            }
            if (stabMap[pkgSeg[2]]) { extracted.stabilityPpm = stabMap[pkgSeg[2]]; decodedFields.push({ field: 'Stability', code: pkgSeg[2], meaning: `±${extracted.stabilityPpm} ppm` }); }
          } else if (/^F[A-Z]$/.test(pkgSeg) && hit.record.category === 'TCXO/VCTCXO') {
            extracted.dimCode = '5032';
            decodedFields.push({ field: 'Package', code: 'F', meaning: '5.0 × 3.2 mm (10-pad Super-TCXO)' });
            if (hit.record.series === 'SiT5356') {
              extracted.stabilityPpb = pkgSeg[1] === 'Q' ? 100 : 200;
              extracted.stabilityPpm = extracted.stabilityPpb / 1000;
              decodedFields.push({ field: 'Stability', code: pkgSeg[1], meaning: `±${extracted.stabilityPpb} ppb (Stratum 3)` });
            } else {
              extracted.stabilityPpm = pkgSeg[1] === 'K' ? 0.5 : (pkgSeg[1] === 'L' ? 1.0 : 2.5);
              decodedFields.push({ field: 'Stability', code: pkgSeg[1], meaning: `±${extracted.stabilityPpm} ppm` });
            }
          } else {
            const pChar = pkgSeg.charAt(0);
            const matchedPkg = asArray(hit.record.packages).find(p => p.vendorCode && p.vendorCode.toUpperCase() === pChar);
            const pkgMap = { '7': '2016', '1': '2520', '2': '3225', '3': '5032', '5': '5032', '8': '7050', '4': '7050', 'G': '2016' };
            extracted.dimCode = matchedPkg ? matchedPkg.dimCode : (pkgMap[pChar] || null);
            if (extracted.dimCode) decodedFields.push({ field: 'Package', code: pChar, meaning: dimCodeToDisplay(extracted.dimCode) });

            const stabChar = pkgSeg.charAt(1);
            const stabMap = { '1': 20, '2': 25, '3': 50, '8': 30 };
            if (stabMap[stabChar]) {
              extracted.stabilityPpm = stabMap[stabChar];
              decodedFields.push({ field: 'Stability', code: stabChar, meaning: `±${extracted.stabilityPpm} ppm` });
            }
          }
        }

        if (segs.length >= 3) {
          const vSeg = segs[2].toUpperCase();
          const vm = vSeg.match(/^(18|25|28|30|33|XX|YY)([ESND]?)/);
          if (vm) {
            const vMap = { '18': '1.8', '25': '2.5', '28': '2.8', '30': '3.0', '33': '3.3', 'XX': '2.5~3.3', 'YY': '1.8~3.3' };
            extracted.voltage = vMap[vm[1]];
            decodedFields.push({ field: 'VDD', code: vm[1], meaning: `+${extracted.voltage}V` });
            if (vm[2] === 'E') decodedFields.push({ field: 'Pin 1', code: 'E', meaning: 'Output Enable (OE)' });
            else if (vm[2] === 'S') decodedFields.push({ field: 'Pin 1', code: 'S', meaning: 'Standby (Sleep)' });
            else if (vm[2] === 'N') decodedFields.push({ field: 'Pin 1', code: 'N', meaning: 'No Connect (NC)' });
            else if (vm[2] === 'D' && asArray(hit.record.tags).includes('ssxo')) {
              extracted.spreadPct = 'D1.0';
              decodedFields.push({ field: 'Spread', code: 'D', meaning: 'Down-Spread EMI' });
            }
          }
        }

        const fm = fullToken.match(/(?:^|[-A-Z])(\d{1,4}\.\d{2,6})[A-Z]*$/i);
        if (fm) {
          const val = parseFloat(fm[1]);
          if (Math.abs(val - 32.768) < 0.01 && /SiT15/i.test(baseModel)) extracted.freqMHz = 0.032768;
          else if (val > 0 && val <= 3000) extracted.freqMHz = val;
          if (extracted.freqMHz != null) decodedFields.push({ field: 'Freq', code: fm[1], meaning: formatFreqDisplay(extracted.freqMHz) });
        }

        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 2. TXC Full MPN (e.g. 7M-24.000MAAJ-T, 7C-48.000MBE-T, 7X-25.000MBB-T, 8W-24.000MDE-T, 7L-26.000MBG-T, 9HT10-32.768KDZF-T)
    let m = raw.match(/\b(9HT10|9HT11|9HT9|8X|8Y|8Z|7M|7V|7B|7A|9H|AM|AV|AZ|AY|AX|8N|8W|7X|7C|7W|AW|AU|AC|BB|BA|BF|CA|CF|BR|CR|6U|7L|7P|7N|7Q)-(\d+(?:\.\d+)?)([MK])([A-Z0-9]{1,6})?(?:-[A-Z0-9]+)?\b/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const freqVal = parseFloat(m[2]);
      const unit = m[3].toUpperCase();
      const code = (m[4] || '').toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const pkgObj = findPkgInfo(hit.record, null, ser);
        const extracted = {
          freqMHz: unit === 'K' ? freqVal / 1000 : freqVal,
          dimCode: pkgObj ? pkgObj.dimCode : null
        };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `TXC ${ser} (${hit.record.subCategory})` },
          { field: 'Package', code: ser, meaning: pkgObj ? pkgObj.dimensions : '' },
          { field: 'Freq', code: m[2] + unit, meaning: formatFreqDisplay(extracted.freqMHz) }
        ];

        if (['AW', 'AU', 'AC', 'AM', 'AV', 'AZ', 'AY', 'AX'].includes(ser)) {
          extracted.maxTempC = 125;
          decodedFields.push({ field: 'Grade', code: ser, meaning: 'AEC-Q Automotive (-40~+125°C)' });
        }

        if (hit.record.category === 'Quartz Crystal' && code.length >= 2) {
          // TXC Crystal suffix: [Tol][Stab+Temp][CL] e.g. AAJ = ±30ppm, -20~70C, 18pF; EEQ = ±10ppm, 10pF
          const tolMap = { A: 30, B: 50, C: 100, D: 20, E: 10, F: 15 };
          const stabMap = {
            A: { ppm: 30, maxT: 70 }, B: { ppm: 50, maxT: 70 }, D: { ppm: 100, maxT: 70 },
            F: { ppm: 30, maxT: 85 }, G: { ppm: 50, maxT: 85 }, H: { ppm: 100, maxT: 85 },
            E: { ppm: 10, maxT: 85 }, J: { ppm: 30, maxT: 125 }, K: { ppm: 50, maxT: 125 }
          };
          const clMap = { B: 6, Y: 7, V: 8, C: 9, Q: 10, E: 12, I: 16, J: 18, K: 20, M: 22, P: 30, D: 12.5 };
          if (tolMap[code[0]]) decodedFields.push({ field: '25°C Tol', code: code[0], meaning: `±${tolMap[code[0]]} ppm` });
          if (stabMap[code[1]]) {
            extracted.stabilityPpm = stabMap[code[1]].ppm;
            if (!extracted.maxTempC) extracted.maxTempC = stabMap[code[1]].maxT;
            decodedFields.push({ field: 'Stab/Temp', code: code[1], meaning: `±${stabMap[code[1]].ppm} ppm (up to +${stabMap[code[1]].maxT}°C)` });
          }
          if (code[2] && clMap[code[2]]) {
            extracted.loadCapPf = clMap[code[2]];
            decodedFields.push({ field: 'Load CL', code: code[2], meaning: `${extracted.loadCapPf} pF` });
          }
        } else if ((hit.record.category === 'Clock Oscillator' || hit.record.category === 'VCXO') && code.length >= 2) {
          // TXC XO suffix: [Voltage][Stab+Temp] e.g. BE = 3.3V ±50ppm -40~+85C; BB = 3.3V ±50ppm -10~+70C; DD = 1.8V ±25ppm -40~+85C
          const vMap = { A: '5.0', B: '3.3', C: '2.5', D: '1.8', E: '2.8' };
          const stMap = {
            A: { ppm: 25, maxT: 70 }, B: { ppm: 50, maxT: 70 }, C: { ppm: 100, maxT: 70 },
            D: { ppm: 25, maxT: 85 }, E: { ppm: 50, maxT: 85 }, F: { ppm: 100, maxT: 85 },
            G: { ppm: 50, maxT: 105 }, H: { ppm: 50, maxT: 125 }
          };
          if (vMap[code[0]]) {
            extracted.voltage = vMap[code[0]];
            decodedFields.push({ field: 'VDD', code: code[0], meaning: `+${extracted.voltage}V` });
          }
          if (stMap[code[1]]) {
            extracted.stabilityPpm = stMap[code[1]].ppm;
            if (!extracted.maxTempC) extracted.maxTempC = stMap[code[1]].maxT;
            decodedFields.push({ field: 'Stab/Temp', code: code[1], meaning: `±${stMap[code[1]].ppm} ppm (up to +${stMap[code[1]].maxT}°C)` });
          }
        } else if (hit.record.category === 'TCXO/VCTCXO' && code.length >= 1) {
          const vMap = { A: '5.0', B: '3.3', C: '2.5', D: '1.8', E: '2.8', F: '3.0' };
          if (vMap[code[0]]) {
            extracted.voltage = vMap[code[0]];
            decodedFields.push({ field: 'VDD', code: code[0], meaning: `+${extracted.voltage}V` });
          }
          if (code.length >= 2) {
            extracted.maxTempC = 85;
            extracted.stabilityPpm = hit.record.series === '7P' ? 1.0 : 2.5;
          }
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3. NDK P/N (e.g. NX3225GA-25.000M-STD-CRG-2, NZ2520SH-48.000M, NP3225SB-156.250M, NT2016SE-26.000M)
    m = raw.match(/\b((?:NX|NZ|NT|NP|NV)(?:1610|1612|2012|2016|2520|3215|3225|5032|7050)[A-Z]{0,3})(?:[- ](\d+(?:\.\d+)?)([MK])(?:HZ)?)?(?:-[A-Z0-9\-]+)?\b/i);
    if (m) {
      const fullToken = m[0];
      const serFull = m[1].toUpperCase();
      const baseSer = serFull.slice(0, 6);
      const dim = serFull.slice(2, 6);
      const hit = findSeriesByName(serFull) || findSeriesByName(baseSer);
      if (hit) {
        const extracted = { dimCode: dim };
        const decodedFields = [
          { field: 'Series', code: serFull, meaning: `NDK ${serFull} (${hit.record.subCategory})` },
          { field: 'Package', code: dim, meaning: dimCodeToDisplay(dim) }
        ];
        if (m[2]) {
          const fv = parseFloat(m[2]);
          extracted.freqMHz = (m[3] || 'M').toUpperCase() === 'K' ? fv / 1000 : fv;
          decodedFields.push({ field: 'Freq', code: m[2] + (m[3] || 'M'), meaning: formatFreqDisplay(extracted.freqMHz) });
        }
        if (serFull.startsWith('NP')) {
          if (serFull.endsWith('SA')) { extracted.output = 'LVPECL'; decodedFields.push({ field: 'Output', code: 'SA', meaning: 'LVPECL Differential' }); }
          else if (serFull.endsWith('SB')) { extracted.output = 'LVDS'; decodedFields.push({ field: 'Output', code: 'SB', meaning: 'LVDS Differential' }); }
          else if (serFull.endsWith('SC')) { extracted.output = 'HCSL'; decodedFields.push({ field: 'Output', code: 'SC', meaning: 'HCSL Differential' }); }
        }
        if (serFull.endsWith('SH') || serFull.endsWith('SHA') || serFull.endsWith('GD') || serFull.endsWith('AA')) {
          extracted.maxTempC = serFull.startsWith('NT1612') ? 85 : 125;
          if (extracted.maxTempC === 125) decodedFields.push({ field: 'Grade', code: serFull.slice(6), meaning: 'AEC-Q (-40~+125°C)' });
        } else if (serFull.startsWith('NT2016') && serFull.endsWith('SE')) {
          extracted.maxTempC = 105;
          decodedFields.push({ field: 'Grade', code: 'SE', meaning: 'AEC-Q Automotive TCXO (-40~+105°C)' });
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3B. Abracon P/N Decoder (Crystals ABM/ABS, ClearClock AX/AK, CMOS/MEMS/VCXO AS*, TCXOs ASTX/ASVTX/AST3TQ/ASGTX)
    // 3B-1. Abracon Crystals: ABM12/11/10/8/8G/8W/8AIG/3B, ABS07/06/05
    m = raw.match(/\b(ABM12W|ABM12|ABM11AIG|ABM11W|ABM11|ABM10AIG|ABM10W|ABM10|ABM8AAIG|ABM8AIG|ABM8G|ABM8W|ABM8|ABM3B|ABM3|ABS07AIG|ABS07W|ABS07|ABS06|ABS05)(?:-[A-Z0-9.]+)*/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const dimMap = {
          ABM12: '1612', ABM11: '2016', ABM10: '2520', ABM8: '3225', ABM3: '5032',
          ABS07: '3215', ABS06: '2012', ABS05: '1610'
        };
        const dimKey = Object.keys(dimMap).find(k => ser.startsWith(k));
        const extracted = { dimCode: dimKey ? dimMap[dimKey] : null };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `Abracon ${ser} (${hit.record.subCategory})` }
        ];
        if (extracted.dimCode) decodedFields.push({ field: 'Package', code: ser, meaning: dimCodeToDisplay(extracted.dimCode) });
        if (/AIG$/.test(ser)) {
          extracted.maxTempC = 125;
          decodedFields.push({ field: 'Grade', code: 'AIG', meaning: 'AEC-Q200 Automotive (-40~+125°C)' });
        }
        const segs = fullToken.split('-').slice(1);
        for (const sRaw of segs) {
          const s = sRaw.toUpperCase();
          const fm = s.match(/^(\d+(?:\.\d+)?)(MHZ|KHZ)$/);
          if (fm) {
            const fv = parseFloat(fm[1]);
            extracted.freqMHz = fm[2] === 'KHZ' ? fv / 1000 : fv;
            decodedFields.push({ field: 'Freq', code: s, meaning: formatFreqDisplay(extracted.freqMHz) });
            continue;
          }
          if (/^\d{1,2}(?:\.\d)?$/.test(s)) {
            const clv = parseFloat(s);
            if (clv >= 4 && clv <= 30) {
              extracted.loadCapPf = clv;
              decodedFields.push({ field: 'Load CL', code: s, meaning: `${clv} pF` });
            }
            continue;
          }
          if (/^(?:T|T2|T3|T5|T10|TR)$/.test(s)) continue;
          // Temp + Tol/Stab codes (e.g. B2, D2Y, B1U, J2Z, K2Z, V2, 2Z)
          const tm = s.match(/([BDJKVZEN])?([1-5])?([YZUXQW])?/);
          if (tm && (tm[1] || tm[2])) {
            const tCode = tm[1] || (tm[3] === 'Z' ? 'Z' : null);
            const tMap = { B: 70, E: 70, D: 85, N: 85, J: 105, K: 125, Z: 125, V: 150 };
            const tolMap = { '1': 10, '2': 20, '3': 25, '4': 30, '5': 50 };
            if (tCode && tMap[tCode]) {
              extracted.maxTempC = Math.max(extracted.maxTempC || 0, tMap[tCode]);
              decodedFields.push({ field: 'Temp', code: tCode, meaning: tMap[tCode] >= 150 ? '-40~+150°C Grade 0' : `up to +${tMap[tCode]}°C` });
            }
            if (tm[2] && tolMap[tm[2]]) {
              extracted.stabilityPpm = tolMap[tm[2]];
              decodedFields.push({ field: 'Tol/Stab', code: tm[2], meaning: `±${tolMap[tm[2]]} ppm` });
            }
          }
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3B-2. Abracon ClearClock Differential XO/VCXO: AX3/AX5/AX7, AK2A/AK3A/AK5A/AK7A, AX5V/AX7V
    m = raw.match(/\b(AX[357]V|AX[357]|AK[2357]A)([PDHC])?([ABC])?([A-Z0-9]{0,3})(?:-(\d+(?:\.\d+)?)(?:MHZ)?[A-Z0-9\-]*)?\b/i);
    if (m && (m[2] || m[5] || /abracon|clearclock|cross|replace|替代/i.test(raw) || /^AK[2357]A|^AX[57]V/i.test(m[1]))) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const pkgMap = { AX3: '3225', AX5: '5032', AX7: '7050', AX5V: '5032', AX7V: '7050', AK2A: '2520', AK3A: '3225', AK5A: '5032', AK7A: '7050' };
        const outMap = { P: 'LVPECL', D: 'LVDS', H: 'HCSL', C: 'CML' };
        const vMap = { A: '3.3', B: '2.5', C: '1.8' };
        const stMap = {
          D: { ppm: 15, maxT: 70 }, E: { ppm: 25, maxT: 70 },
          Q: { ppm: 20, maxT: 85 }, F: { ppm: 25, maxT: 85 }, G: { ppm: 50, maxT: 85 },
          J: { ppm: 50, maxT: 105 }, K: { ppm: 50, maxT: 125 }
        };
        const extracted = { dimCode: pkgMap[ser] || null };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `Abracon ClearClock ${ser} (${hit.record.subCategory})` },
          { field: 'Package', code: ser, meaning: dimCodeToDisplay(extracted.dimCode) }
        ];
        if (m[2] && outMap[m[2].toUpperCase()]) {
          extracted.output = outMap[m[2].toUpperCase()];
          decodedFields.push({ field: 'Output', code: m[2].toUpperCase(), meaning: extracted.output });
        }
        if (m[3] && vMap[m[3].toUpperCase()]) {
          extracted.voltage = vMap[m[3].toUpperCase()];
          decodedFields.push({ field: 'VDD', code: m[3].toUpperCase(), meaning: `+${extracted.voltage}V` });
        }
        const stChar = (m[4] || '').toUpperCase().charAt(0);
        if (stChar && stMap[stChar]) {
          extracted.stabilityPpm = stMap[stChar].ppm;
          extracted.maxTempC = stMap[stChar].maxT;
          decodedFields.push({ field: 'Stab/Temp', code: stChar, meaning: `±${stMap[stChar].ppm} ppm (-40~+${stMap[stChar].maxT}°C)` });
        }
        if (m[5]) {
          extracted.freqMHz = parseFloat(m[5]);
          decodedFields.push({ field: 'Freq', code: m[5], meaning: formatFreqDisplay(extracted.freqMHz) });
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3B-3. Abracon TCXOs: ASTX-H11/H12, ASTX-13/11, ASVTX-13/12/11, ASTXR-13/12/11, AST3TQ53, AST3TQ, ASGTX
    m = raw.match(/\b(ASTX-H11|ASTX-H12|ASTX-13|ASTX-11|ASVTX-13|ASVTX-12|ASVTX-11|ASTXR-13|ASTXR-12|ASTXR-11|AST3TQ53|AST3TQ|ASGTX)(?:-[A-Z0-9.]+)*/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const pkgMap = {
          'ASTX-H11': '3225', 'ASTX-H12': '2520', 'ASTX-13': '2016', 'ASTX-11': '3225',
          'ASVTX-13': '2016', 'ASVTX-12': '2520', 'ASVTX-11': '3225',
          'ASTXR-13': '2016', 'ASTXR-12': '2520', 'ASTXR-11': '3225',
          'AST3TQ53': '5032', 'AST3TQ': '7050', 'ASGTX': '9070'
        };
        const extracted = { dimCode: pkgMap[ser] || null };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `Abracon ${ser} (${hit.record.subCategory})` },
          { field: 'Package', code: ser, meaning: dimCodeToDisplay(extracted.dimCode) }
        ];
        const segs = fullToken.slice(ser.length).split('-').filter(Boolean);
        for (const sRaw of segs) {
          const s = sRaw.toUpperCase();
          const fm = s.match(/^(\d+(?:\.\d+)?)(MHZ|KHZ)$/);
          if (fm) {
            const fv = parseFloat(fm[1]);
            extracted.freqMHz = fm[2] === 'KHZ' ? fv / 1000 : fv;
            decodedFields.push({ field: 'Freq', code: s, meaning: formatFreqDisplay(extracted.freqMHz) });
          } else if (ser === 'ASGTX' && (s === 'D' || s === 'P' || s === 'C')) {
            extracted.output = s === 'D' ? 'LVDS' : (s === 'P' ? 'LVPECL' : 'CMOS');
            decodedFields.push({ field: 'Output', code: s, meaning: extracted.output });
          } else if (/^AST3TQ/.test(ser) && /^(5|1|2|28)$/.test(s)) {
            const ppbMap = { '5': 50, '1': 100, '2': 280, '28': 280 };
            extracted.stabilityPpb = ppbMap[s];
            extracted.stabilityPpm = ppbMap[s] / 1000;
            decodedFields.push({ field: 'Stability', code: s, meaning: `±${ppbMap[s]} ppb (Stratum 3)` });
          } else if (/^AST3TQ/.test(ser) && (s === 'C' || s === 'SW')) {
            extracted.output = s === 'C' ? 'CMOS' : 'Clipped Sine';
            decodedFields.push({ field: 'Output', code: s, meaning: extracted.output });
          } else if (/^[IE](05|10|15|20|25)$/.test(s)) {
            extracted.maxTempC = 85;
            extracted.stabilityPpm = parseInt(s.slice(1), 10) / 10;
            decodedFields.push({ field: 'Stab/Temp', code: s, meaning: `±${extracted.stabilityPpm} ppm (-40~+85°C)` });
          }
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3B-4. Abracon CMOS / MEMS XO & CMOS VCXO: ASCO, ASA*, ASD*, ASE*, ASFL*, ASV*, ASDM, ASEMB, ASEV, ASFLV, ASVV
    m = raw.match(/\b(ASCO|ASAAIG|ASA1|ASA2|ASA|ASDAIG|ASD6|ASD3|ASD2|ASD1|ASD|ASEAIG|ASEMB|ASEV|ASE3|ASE2|ASE|ASFLMB|ASFLV|ASFL1|ASFL2|ASVMB|ASVV|ASV1|ASV|ASDM|ASDV)(?:-[A-Z0-9.]+)*/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const shortAmb = /^(ASA|ASD|ASE|ASV)$/.test(ser);
      if (!shortAmb || fullToken.includes('-') || /abracon|cross|replace|替代/i.test(raw)) {
        const hit = findSeriesByName(ser);
        if (hit) {
          const dimCode = ser === 'ASCO' ? '1612'
            : ser.startsWith('ASA') ? '2016'
            : ser.startsWith('ASD') ? '2520'
            : ser.startsWith('ASE') ? '3225'
            : ser.startsWith('ASFL') ? '5032' : '7050';
          const vMap = {
            ASD6: '1.0', ASD3: '1.8', ASE3: '1.8', ASA2: '1.8',
            ASD2: '2.5', ASE2: '2.5', ASA1: '2.5', ASFL2: '2.5',
            ASD1: '3.0', ASV1: '3.0',
            ASD: '3.3', ASE: '3.3', ASFL1: '3.3', ASV: '3.3', ASEV: '3.3', ASFLV: '3.3', ASVV: '3.3', ASDV: '3.3',
            ASCO: '1.8~3.3', ASA: '1.8~3.3', ASAAIG: '1.8~3.3', ASDAIG: '1.8~3.3', ASEAIG: '1.8~3.3',
            ASDM: '1.8~3.3', ASEMB: '1.8~3.3', ASFLMB: '1.8~3.3', ASVMB: '1.8~3.3'
          };
          const extracted = { dimCode, voltage: vMap[ser] || null, output: 'CMOS' };
          const decodedFields = [
            { field: 'Series', code: ser, meaning: `Abracon ${ser} (${hit.record.subCategory})` },
            { field: 'Package', code: ser, meaning: dimCodeToDisplay(dimCode) }
          ];
          if (extracted.voltage) decodedFields.push({ field: 'VDD', code: ser, meaning: `+${extracted.voltage}V` });
          if (/AIG$/.test(ser)) {
            extracted.maxTempC = 125;
            decodedFields.push({ field: 'Grade', code: 'AIG', meaning: 'AEC-Q100 Automotive (-40~+125°C)' });
          }
          const segs = fullToken.split('-').slice(1);
          for (const sRaw of segs) {
            const s = sRaw.toUpperCase();
            const fm = s.match(/^(\d+(?:\.\d+)?)(MHZ|KHZ)$/);
            if (fm) {
              const fv = parseFloat(fm[1]);
              extracted.freqMHz = fm[2] === 'KHZ' ? fv / 1000 : fv;
              decodedFields.push({ field: 'Freq', code: s, meaning: formatFreqDisplay(extracted.freqMHz) });
              continue;
            }
            if (/^(?:T|T2|T3|TR|XY|XYZ|LR|LC|EC|ER|EJ|EY|XC|XR|KC|KR|MC|MR|L|E|X|K|C|R|J|Y)$/.test(s)) {
              if (/^(?:T|T2|T3|TR)$/.test(s)) continue;
              const tMap = { L: 85, E: 85, X: 105, K: 125, M: 125 };
              const stMap = { Y: 10, J: 20, R: 25, C: 50, H: 100 };
              if (s.length >= 2) {
                if (tMap[s[0]]) { extracted.maxTempC = Math.max(extracted.maxTempC || 0, tMap[s[0]]); decodedFields.push({ field: 'Temp', code: s[0], meaning: `-40~+${tMap[s[0]]}°C` }); }
                if (stMap[s[1]]) { extracted.stabilityPpm = stMap[s[1]]; decodedFields.push({ field: 'Stability', code: s[1], meaning: `±${stMap[s[1]]} ppm` }); }
              } else if (tMap[s]) {
                extracted.maxTempC = Math.max(extracted.maxTempC || 0, tMap[s]);
                decodedFields.push({ field: 'Temp', code: s, meaning: `-40~+${tMap[s]}°C` });
              } else if (stMap[s]) {
                extracted.stabilityPpm = stMap[s];
                decodedFields.push({ field: 'Stability', code: s, meaning: `±${stMap[s]} ppm` });
              }
            }
          }
          return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
        }
      }
    }

    // 3C. Kyocera AVX P/N Decoder (CX/ST/DT Crystals, KC/MC Oscillators, KV VCXOs, KT TCXOs)
    // 3C-1. Kyocera Crystals: CX1210/1612/2016/2520/3225/5032 + ST/DT 3215/2012/1610
    m = raw.match(/\b((?:CX|ST|DT)(1008|1210|1610|1612|2012|2016|2520|3215|3225|5032)([A-Z]{2}))(?:(\d{5})([A-Z0-9]{2,10})?)?\b/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const dim = m[2];
      const suf = m[3].toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const extracted = { dimCode: dim };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `Kyocera AVX ${ser} (${hit.record.subCategory})` },
          { field: 'Package', code: dim, meaning: dimCodeToDisplay(dim) }
        ];
        if (ser.startsWith('CX') && (suf === 'SA' || suf === 'GA' || suf === 'CA')) {
          extracted.maxTempC = 125;
          decodedFields.push({ field: 'Grade', code: suf, meaning: 'AEC-Q200 Automotive (-40~+125°C)' });
        }
        if (m[4]) {
          const fRaw = parseInt(m[4], 10);
          if (/^(ST|DT)/.test(ser) || fRaw === 32768) extracted.freqMHz = fRaw / 1000000;
          else extracted.freqMHz = fRaw / 1000;
          decodedFields.push({ field: 'Freq', code: m[4], meaning: formatFreqDisplay(extracted.freqMHz) });
        }
        if (m[5]) {
          const clCode = m[5].slice(0, 2).toUpperCase();
          const clMap = { A0: 5, B0: 6, C0: 7, D0: 8, E0: 9, F0: 10, G0: 11, H0: (/^(ST|DT)/.test(ser) ? 12.5 : 12), J0: 14, K0: 15, M0: 16, P0: 18, Q0: 20 };
          if (clMap[clCode]) {
            extracted.loadCapPf = clMap[clCode];
            decodedFields.push({ field: 'Load CL', code: clCode, meaning: `${extracted.loadCapPf} pF` });
          }
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3C-2. Kyocera Oscillators & VCXOs: KC/MC/KV + 4-digit metric + series letter + [Freq][Out][V][StabTemp]
    m = raw.match(/\b((?:KC|MC|KV)(1612|2016|2520|3225|5032|7050)([A-Z]))(?:(\d{1,3}(?:\.\d{1,4})?)([CLPH])([1235])([A-Z0-9]{1,8}))?\b/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const dim = m[2];
      const serChar = m[3].toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const extracted = { dimCode: dim };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `Kyocera AVX ${ser} (${hit.record.subCategory})` },
          { field: 'Package', code: dim, meaning: dimCodeToDisplay(dim) }
        ];
        if (ser.startsWith('MC')) {
          extracted.maxTempC = 125;
          decodedFields.push({ field: 'Grade', code: 'MC', meaning: 'AEC-Q100 Automotive (-40~+125°C)' });
        }
        if (ser.startsWith('KC') && serChar === 'P') extracted.output = 'LVPECL';
        else if (ser.startsWith('KC') && serChar === 'L') extracted.output = 'LVDS';
        if (m[4]) {
          extracted.freqMHz = parseFloat(m[4]);
          decodedFields.push({ field: 'Freq', code: m[4], meaning: formatFreqDisplay(extracted.freqMHz) });
        }
        if (m[5]) {
          const outMap = { C: 'CMOS', L: 'LVDS', P: 'LVPECL', H: 'HCSL' };
          if (outMap[m[5].toUpperCase()]) {
            extracted.output = outMap[m[5].toUpperCase()];
            decodedFields.push({ field: 'Output', code: m[5].toUpperCase(), meaning: extracted.output });
          }
        }
        if (m[6]) {
          const vc = m[6];
          const isWide = serChar === 'Z' || serChar === 'K' || ser.startsWith('MC');
          extracted.voltage = vc === '1' ? (isWide ? '1.8~3.3' : '1.8') : (vc === '2' ? '2.5' : (vc === '3' ? '3.3' : '5.0'));
          decodedFields.push({ field: 'VDD', code: vc, meaning: `+${extracted.voltage}V` });
        }
        if (m[7]) {
          const stc = m[7].toUpperCase().charAt(0);
          const stMap = {
            U: { ppm: 50, maxT: 70 }, E: { ppm: 100, maxT: 85 }, G: { ppm: 50, maxT: 85 },
            H: { ppm: 30, maxT: 85 }, J: { ppm: 25, maxT: 85 }, K: { ppm: 20, maxT: 85 }, L: { ppm: 15, maxT: 85 },
            '5': { ppm: 30, maxT: 105 }, '6': { ppm: 50, maxT: 105 },
            X: { ppm: 100, maxT: 125 }, Z: { ppm: 50, maxT: 125 }
          };
          if (stMap[stc]) {
            extracted.stabilityPpm = stMap[stc].ppm;
            extracted.maxTempC = Math.max(extracted.maxTempC || 0, stMap[stc].maxT);
            decodedFields.push({ field: 'Stab/Temp', code: stc, meaning: `±${stMap[stc].ppm} ppm (up to +${stMap[stc].maxT}°C)` });
          }
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3C-3. Kyocera TCXOs: KT1612A, KT2016K, KT2520K/F/P, KT3225K/T, KT5032F, KT7050
    m = raw.match(/\b(KT(1612|2016|2520|3225|5032|7050)([A-Z]?))(?:(\d{5})([A-Z])([A-Z])([A-Z])(\d{2})[A-Z0-9]*)?\b/i);
    if (m) {
      const fullToken = m[0];
      const ser = m[1].toUpperCase();
      const dim = m[2];
      const hit = findSeriesByName(ser);
      if (hit) {
        const extracted = { dimCode: dim };
        const decodedFields = [
          { field: 'Series', code: ser, meaning: `Kyocera AVX ${ser} (${hit.record.subCategory})` },
          { field: 'Package', code: dim, meaning: dimCodeToDisplay(dim) }
        ];
        if (m[4]) {
          const fRaw = parseInt(m[4], 10);
          extracted.freqMHz = (fRaw === 32768 || ser === 'KT3225T') ? fRaw / 1000000 : fRaw / 1000;
          decodedFields.push({ field: 'Freq', code: m[4], meaning: formatFreqDisplay(extracted.freqMHz) });
        }
        if (m[5]) {
          const sc = m[5].toUpperCase();
          if (dim === '5032' || dim === '7050') {
            extracted.stabilityPpb = sc === 'A' ? 100 : 280;
            extracted.stabilityPpm = extracted.stabilityPpb / 1000;
            decodedFields.push({ field: 'Stability', code: sc, meaning: `±${extracted.stabilityPpb} ppb (Stratum 3)` });
          } else {
            extracted.stabilityPpm = sc === 'Z' ? 0.5 : (sc === 'E' ? 5.0 : 2.0);
            decodedFields.push({ field: 'Stability', code: sc, meaning: `±${extracted.stabilityPpm} ppm` });
          }
        }
        if (m[7]) {
          const tc = m[7].toUpperCase();
          extracted.maxTempC = (tc === 'Y' || tc === 'X') ? 105 : ((tc === 'T' || tc === 'S') ? 70 : 85);
          decodedFields.push({ field: 'Temp', code: tc, meaning: `up to +${extracted.maxTempC}°C` });
        }
        if (m[8]) {
          const vMap = { '18': '1.8', '25': '2.5', '28': '2.8', '30': '3.0', '33': '3.3' };
          if (vMap[m[8]]) {
            extracted.voltage = vMap[m[8]];
            decodedFields.push({ field: 'VDD', code: m[8], meaning: `+${extracted.voltage}V` });
          }
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3D. Taitien P/N Decoder (10-char prefix + -XX.XXXXXX MPN + hyphenated tier names + contextual 2-char series)
    // 3D-1. Full Taitien 10-char + freq MPN (e.g. XYCDDLNANF-40.000000, OAETGLVANF-156.250000, TWETMLJANF-10.000000)
    m = raw.match(/\b([XOVT][3ZYXVSDABWTJLPMK])([A-Z0-9])([A-Z0-9])([A-Z0-9])([A-Z0-9])([A-Z0-9])([A-Z0-9]{3})-(\d+(?:\.\d+)?)\b/i);
    if (m) {
      const fullToken = m[0];
      const prefix = m[1].toUpperCase();
      const c2 = m[2].toUpperCase();
      const c4 = m[4].toUpperCase();
      const c5 = m[5].toUpperCase();
      const c6 = m[6].toUpperCase();
      const freqVal = parseFloat(m[8]);
      const hit = findSeriesByName(prefix);
      if (hit) {
        const pkgMap = {
          X3: '1612', O3: '1612',
          XZ: '2016', OZ: '2016', TZ: '2016',
          XY: '2520', OY: '2520', OB: '2520', TY: '2520',
          XX: '3225', OX: '3225', OA: '3225', VA: '3225', TX: '3225', TP: '3225',
          XV: '5032', XS: '5032', OV: '5032', OW: '5032', VW: '5032', VJ: '5032', TW: '5032', TL: '5032',
          OT: '7050', OD: '7050', VT: '7050', TT: '7050', TV: '7050',
          XD: '3215'
        };
        const extracted = { dimCode: pkgMap[prefix] || null, freqMHz: freqVal };
        const decodedFields = [
          { field: 'Series', code: prefix, meaning: `Taitien ${prefix} (${hit.record.subCategory})` },
          { field: 'Package', code: prefix[1], meaning: dimCodeToDisplay(extracted.dimCode) },
          { field: 'Freq', code: m[8], meaning: formatFreqDisplay(extracted.freqMHz) }
        ];
        if (prefix[0] === 'X') {
          const clMap = { B: 8, C: 10, D: 12, F: 16, G: 18, H: 20, J: 7 };
          if (clMap[c2]) { extracted.loadCapPf = clMap[c2]; decodedFields.push({ field: 'Load CL', code: c2, meaning: `${clMap[c2]} pF` }); }
        } else {
          const vMap = { C: '5.0', E: '3.3', F: '2.8', G: '2.5', H: '2.5', K: '1.8', L: '1.8', M: '1.8~3.3' };
          if (vMap[c2]) { extracted.voltage = vMap[c2]; decodedFields.push({ field: 'VDD', code: c2, meaning: `+${extracted.voltage}V` }); }
          const outMap = { J: 'CMOS', K: 'CMOS', L: 'LVPECL', V: 'LVDS', H: 'HCSL', M: 'CML', S: 'Clipped Sine' };
          if (outMap[c6]) { extracted.output = outMap[c6]; decodedFields.push({ field: 'Output', code: c6, meaning: extracted.output }); }
          if (prefix[0] === 'T') {
            if (c4 === 'M' || c4 === 'K' || prefix === 'TW' || prefix === 'TL' || prefix === 'TT') {
              extracted.stabilityPpb = c4 === 'M' ? 100 : 280;
              extracted.stabilityPpm = extracted.stabilityPpb / 1000;
              decodedFields.push({ field: 'Stability', code: c4, meaning: `±${extracted.stabilityPpb} ppb (Stratum 3)` });
            } else {
              const tStab = { B: 0.5, D: 1.0, F: 2.5 };
              if (tStab[c4]) { extracted.stabilityPpm = tStab[c4]; decodedFields.push({ field: 'Stability', code: c4, meaning: `±${tStab[c4]} ppm` }); }
            }
          } else {
            const oStab = { C: 50, E: 30, G: 25, H: 20, J: 100 };
            if (oStab[c4]) { extracted.stabilityPpm = oStab[c4]; decodedFields.push({ field: 'Stability', code: c4, meaning: `±${oStab[c4]} ppm` }); }
          }
        }
        const tMap = { C: 70, L: 85, J: 105, H: 125, F: 125 };
        if (tMap[c5]) {
          extracted.maxTempC = tMap[c5];
          decodedFields.push({ field: 'Temp', code: c5, meaning: tMap[c5] === 70 ? '-20~+70°C' : `-40~+${tMap[c5]}°C` });
        }
        return buildCrossResult(fullToken, hit.vendor, hit.record, extracted, raw, decodedFields);
      }
    }

    // 3D-2. Taitien Hyphenated Tier Names (OA-U, OB-U, OW-U, OT-U, OA-M, OW-M, OT-M, OD-M, VA-M, VW-M, VJ-M, VT-M, VT-A, TY-J, TX-J, TX-D)
    m = raw.match(/\b(OB-U|OA-U|OA-M|OW-U|OW-M|OT-U|OT-M|OD-M|VA-M|VW-M|VJ-M|VT-M|VT-A|TY-J|TX-J|TX-D)\b/i);
    if (m) {
      const ser = m[1].toUpperCase();
      const hit = findSeriesByName(ser);
      if (hit) {
        const pkgObj = findPkgInfo(hit.record, null, ser.slice(0, 2));
        return buildCrossResult('Taitien ' + ser, hit.vendor, hit.record, { dimCode: pkgObj ? pkgObj.dimCode : null }, raw, [
          { field: 'Series', code: ser, meaning: `Taitien ${ser} (${hit.record.subCategory})` }
        ]);
      }
    }

    // 3D-3. Contextual Taitien 2-char Series (requires "Taitien" / "泰藝" / "泰艺" context to avoid English false positives)
    const hasTaitienContext = /\btaitien\b|泰藝|泰艺/i.test(raw);
    if (hasTaitienContext) {
      const taitienCodes = ['X3','XZ','XY','XX','XV','XS','XD','O3','OZ','OY','OX','OV','OB','OA','OW','OT','OD','VA','VW','VJ','VT','TZ','TY','TX','TP','TW','TL','TT'];
      for (const code of taitienCodes) {
        const tm = raw.match(new RegExp('(?:taitien|泰藝|泰艺)\\s*(?:type\\s*)?(' + code + ')\\b', 'i'));
        if (tm) {
          const hit = findSeriesByName(code);
          if (hit) {
            const pkgMap = { X3:'1612', O3:'1612', XZ:'2016', OZ:'2016', TZ:'2016', XY:'2520', OY:'2520', OB:'2520', TY:'2520', XX:'3225', OX:'3225', OA:'3225', VA:'3225', TX:'3225', TP:'3225', XV:'5032', XS:'5032', OV:'5032', OW:'5032', VW:'5032', VJ:'5032', TW:'5032', TL:'5032', OT:'7050', OD:'7050', VT:'7050', TT:'7050', XD:'3215' };
            return buildCrossResult('Taitien ' + code, hit.vendor, hit.record, { dimCode: pkgMap[code] || null }, raw, [
              { field: 'Series', code, meaning: `Taitien ${code} (${hit.record.subCategory})` }
            ]);
          }
        }
      }
    }

    // 4. Contextual TXC Series Match (e.g. "TXC 7M", "cross TXC 7C", "TXC BB", "TCX 7L") — avoids false positives like "I am"
    const hasTxcContext = /\b(txc|tcx)\b|台灣晶技|台湾晶技/i.test(raw);
    const hasCrossIntent = /\b(cross|replace|replacement|equivalent|alternative|substitute)\b|替代|取代|對照|对照/i.test(raw);
    if (hasTxcContext || hasCrossIntent) {
      const digitTxc = ['9HT10', '9HT11', '7M', '7V', '7B', '8Z', '8Y', '8X', '7C', '7X', '7W', '8W', '8N', '7L', '7P', '7N', '7Q', '9H', '6U'];
      const letterTxc = ['AM', 'AV', 'AZ', 'AY', 'AX', 'AW', 'AU', 'AC', 'BB', 'BA', 'BF', 'CA', 'CF', 'BR', 'CR'];
      if (hasTxcContext) {
        for (const code of letterTxc) {
          const lm = raw.match(new RegExp('(?:txc|tcx|台灣晶技|台湾晶技)\\s*(' + code + ')\\b', 'i'));
          if (lm) {
            const hit = findSeriesByName(code);
            if (hit) {
              const pkgObj = findPkgInfo(hit.record, null, code);
              return buildCrossResult('TXC ' + code, hit.vendor, hit.record, { dimCode: pkgObj ? pkgObj.dimCode : null }, raw, [
                { field: 'Series', code, meaning: `TXC ${code} (${hit.record.subCategory})` }
              ]);
            }
          }
        }
      }
      for (const code of digitTxc) {
        const dm = raw.match(new RegExp('(?:^|[\\s,(/])(' + code + ')(?:\\s*series)?(?=$|[\\s,)/-])', hasTxcContext ? 'i' : ''));
        if (dm) {
          const hit = findSeriesByName(code);
          if (hit) {
            const pkgObj = findPkgInfo(hit.record, null, code);
            return buildCrossResult(code, hit.vendor, hit.record, { dimCode: pkgObj ? pkgObj.dimCode : null }, raw, [
              { field: 'Series', code, meaning: `TXC ${code} (${hit.record.subCategory})` }
            ]);
          }
        }
      }
    }

    // 5. Generic schema-driven series/alias lookup (covers future vendors synced into mercury_competitor_db.js)
    for (const r of SERIES) {
      const names = [r.series].concat(asArray(r.aliases));
      for (const n of names) {
        const cleanN = String(n || '').trim();
        if (cleanN.length < 3) continue;
        const re = new RegExp('\\b' + cleanN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
        if (re.test(upper)) {
          const pkgs = asArray(r.packages);
          const extracted = {};
          if (pkgs.length === 1) extracted.dimCode = pkgs[0].dimCode;
          return buildCrossResult(cleanN, getVendor(r.vendorId), r, extracted, raw, [
            { field: 'Series', code: cleanN, meaning: `${r.vendorName} ${r.series} (${r.subCategory})` }
          ]);
        }
      }
    }

    // 6. Vendor + Spec Parametric Cross Query (e.g. "SiTime 48MHz 5032 alternative", "Replace TXC 3225 25MHz crystal", "NDK 156.25MHz LVDS cross")
    const vendorMatch = VENDORS.find(v => {
      const names = [v.name, v.id].concat(asArray(v.aliases));
      return names.some(n => {
        const clean = String(n || '').trim();
        if (clean.length < 3) return false;
        return new RegExp('(?:^|[^a-z0-9])' + clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^a-z0-9])', 'i').test(raw);
      });
    });
    if (vendorMatch) {
      const low = raw.toLowerCase();
      const wantsCrystal = /\b(crystal|xtal|x'tal|resonator)\b|石英晶體|石英晶体|晶體|晶体/.test(low);
      const wantsTcxo = /\b(vctcxo|tcxo)\b|溫補|温补/.test(low);
      const wantsVcxo = /\bvcxo\b|壓控|压控/.test(low);
      const wantsLvds = /\blvds\b/.test(low);
      const wantsLvpecl = /\blvpecl\b|\bpecl\b/.test(low);
      const wantsHcsl = /\bhcsl\b/.test(low);
      const wantsSsxo = /\b(emi|ssxo)\b|spread\s*spectrum|展頻|展频/.test(low);
      const wantsAuto = /\b(aec-?q|automotive|125c)\b|125°?c|車規|车规/.test(low);
      const dimMatch = low.match(/\b(1210|1610|1612|2012|2016|2520|3215|3225|5032|7050|9070)\b/);
      const reqDim = dimMatch ? dimMatch[1] : null;
      const reqCat = wantsCrystal ? 'Quartz Crystal' : (wantsTcxo ? 'TCXO/VCTCXO' : (wantsVcxo ? 'VCXO' : 'Clock Oscillator'));
      const reqOut = wantsLvds ? 'LVDS' : (wantsLvpecl ? 'LVPECL' : (wantsHcsl ? 'HCSL' : (wantsCrystal ? null : 'CMOS')));

      const vSeries = SERIES.filter(s => s.vendorId === vendorMatch.id && s.category === reqCat);
      let bestRec = null;
      let bestScore = -999;
      for (const s of vSeries) {
        let sc = 0;
        const pkgs = asArray(s.packages).map(p => p.dimCode);
        const outs = asArray(s.outputs).map(o => String(o).toLowerCase());
        const tgs = asArray(s.tags);
        if (reqDim && pkgs.includes(reqDim)) sc += 20;
        if (reqOut && outs.includes(reqOut.toLowerCase())) sc += 15;
        if (wantsSsxo && tgs.includes('ssxo')) sc += 25;
        if (wantsAuto && (tgs.includes('aec-q') || s.maxTempC >= 125)) sc += 20;
        if (sc > bestScore) { bestScore = sc; bestRec = s; }
      }
      if (bestRec) {
        const extracted = {};
        if (reqDim) extracted.dimCode = reqDim;
        if (reqOut) extracted.output = reqOut;
        if (wantsAuto) extracted.maxTempC = 125;
        return buildCrossResult(`${vendorMatch.name} ${bestRec.series} (Inferred)`, vendorMatch, bestRec, extracted, raw, [
          { field: 'Vendor', code: vendorMatch.name, meaning: `${vendorMatch.fullName} (${vendorMatch.technology})` },
          { field: 'Inferred Series', code: bestRec.series, meaning: `Best-match ${bestRec.subCategory} for your cross query` }
        ]);
      }
    }

    return null;
  }

  function buildCrossResult(matchedPN, vendor, record, extracted, rawText, decodedFields) {
    const lowRaw = String(rawText || '').toLowerCase();
    const pkgs = asArray(record.packages);
    const outs = asArray(record.outputs);
    const freqRanges = asArray(record.freqRangesMHz);
    const cg = record.crossGuidance || {};
    const apps = record.applications || {};

    const origDimCode = extracted.dimCode || (pkgs.length === 1 ? pkgs[0].dimCode : null);
    let dimCode = origDimCode;
    let freqMHz = extracted.freqMHz != null ? extracted.freqMHz : null;
    if (freqMHz == null && freqRanges.length === 1 && freqRanges[0].min === freqRanges[0].max) {
      freqMHz = freqRanges[0].min;
    }

    const compPkgObj = findPkgInfo(record, origDimCode, null);

    const out = {
      matchedPN,
      vendorId: vendor.id,
      vendorName: vendor.name,
      vendorFullName: vendor.fullName,
      competitorSeries: record.series,
      technology: record.technology,
      category: record.category,
      subCategory: record.subCategory,
      frequencyRange: record.frequency,
      jitterFsTyp: record.jitterFsTyp,
      powerTyp: record.powerTyp,
      aecQ: record.aecQ,
      pinout: record.pinout,
      keyFeatures: record.keyFeatures,
      minTempC: record.minTempC,
      maxTempC: record.maxTempC,
      origDimCode,
      origDimDisplay: compPkgObj ? compPkgObj.dimensions : (origDimCode ? dimCodeToDisplay(origDimCode) : pkgs.map(p => p.dimCode).join(' / ')),
      origHeightMm: compPkgObj ? compPkgObj.heightMm : null,
      decodedFields: decodedFields || [],
      applications: {
        verticals: asArray(apps.verticals),
        subApplications: asArray(apps.subApplications),
        targetInterfaces: asArray(apps.targetInterfaces),
        designWinDrivers: apps.designWinDrivers || ''
      },
      extractedSpecs: {
        category: record.category,
        freqMHz,
        dimCode,
        dimDisplay: dimCode ? dimCodeToDisplay(dimCode) : null,
        voltage: extracted.voltage || null,
        output: extracted.output || (outs.length === 1 ? outs[0] : null),
        maxTempC: extracted.maxTempC || null,
        stabilityPpm: extracted.stabilityPpm || null,
        stabilityPpb: extracted.stabilityPpb || null,
        loadCapPf: extracted.loadCapPf || null,
        spreadPct: extracted.spreadPct || null,
        vertical: asArray(apps.verticals)[0] || null
      },
      preferredMercurySeries: asArray(cg.preferredMercurySeries),
      defaultPriority: asArray(cg.defaultPriority),
      dropInCaveats: [].concat(asArray(cg.dropInCaveats), asArray(vendor.generalCrossNotes)).slice(0, 4),
      knownGapConditions: asArray(cg.knownGapConditions).slice(),
      // Dual-safe internal-only fields (UI only renders when Internal FAE Mode is explicitly enabled!)
      internalOnly: {
        mercuryAdvantage: cg.mercuryAdvantageInternal || '',
        vendorGeneralNotes: asArray(vendor.generalCrossNotes),
        localPdf: (record.sourceRef && record.sourceRef.localPdfVerified) ? record.sourceRef.localPdf : null,
        datasheetUrl: (record.sourceRef && record.sourceRef.datasheetUrl) || null
      },
      gapTriggered: false,
      gapReasons: [],
      verdict: 'DROP_IN',
      sourceRef: record.sourceRef || null
    };

    // Detect honest portfolio/mechanical gap triggers
    if (/150\s*°?c|grade\s*0|150度/.test(lowRaw) || extracted.maxTempC >= 150) {
      out.gapTriggered = true;
      out.gapReasons.push('Grade 0 (+150°C) Spec Gap: Mercury standard catalog supports up to +125°C (Car Grade HY / Crystal Temp Code L).');
      out.extractedSpecs.maxTempC = 125; // surface closest +125°C Grade 1 option with honest gap warning
    }
    const nonStdPkg = ['1508', 'CSP1508', 'SOT23-5', '1610'].includes(origDimCode);
    if (nonStdPkg || /1\.5\s*[x×*]\s*0\.8|\bcsp\b|\b1508\b|sot23/i.test(lowRaw)) {
      out.gapTriggered = true;
      out.gapReasons.push(origDimCode === '1610'
        ? '1610 32.768 kHz Crystal Footprint Gap: Smallest Mercury 32.768 kHz SMD crystal is 2012 (X2012).'
        : `Package Footprint Gap: ${out.origDimDisplay} requires PCB layout adaptation to Mercury SMD ceramic equivalents.`);
      out.extractedSpecs.dimCode = null;
      out.extractedSpecs.dimDisplay = null;
    }
    if (record.category === 'Quartz Crystal' && (origDimCode === '1210' || origDimCode === '1008')) {
      out.gapTriggered = true;
      out.gapReasons.push('1210/1008 Ultra-Miniature Crystal Footprint Gap: Smallest Mercury MHz SMD crystal is 1612 (X11).');
      out.extractedSpecs.dimCode = null;
      out.extractedSpecs.dimDisplay = null;
    }
    if (record.category === 'Clock Oscillator' && origDimCode === '1612') {
      out.gapTriggered = true;
      out.gapReasons.push('1612 Active XO Footprint Gap: Smallest Mercury active CMOS oscillator is 2016 (H21 / HTF21).');
      out.extractedSpecs.dimCode = null;
      out.extractedSpecs.dimDisplay = null;
    }
    if (origDimCode === '9070') {
      out.gapTriggered = true;
      out.gapReasons.push('9.0 × 7.0 mm Differential TCXO Footprint Gap: Mercury standard TCXOs are 2016–5032 CMOS/Clipped Sine ((V)M series); consider Mercury OC51T/OC51S Mini SMD OCXO (9.7×7.5 mm) or H_EK differential XO.');
      out.extractedSpecs.dimCode = null;
      out.extractedSpecs.dimDisplay = null;
    }
    if (record.category === 'TCXO/VCTCXO' && origDimCode === '1612') {
      out.gapTriggered = true;
      out.gapReasons.push('1612 MHz TCXO Footprint Gap: Smallest Mercury MHz TCXO is 2016 ((V)M21S).');
      out.extractedSpecs.dimCode = null;
      out.extractedSpecs.dimDisplay = null;
    }
    if (record.category === 'TCXO/VCTCXO' && (asArray(record.stabilityPpbOptions).length > 0 || (extracted.stabilityPpb && extracted.stabilityPpb <= 300))) {
      out.gapTriggered = true;
      out.gapReasons.push(`Stratum-3 (±100–280 ppb) Gap: Mercury standard TCXOs are ±1.0 ppm; consider Mercury OC51T/OC51S Mini SMD OCXO (±20 ppb, 9.7×7.5 mm, 0.4W) or custom factory TCXO.`);
      // Keep standard catalog TCXO MPN grounded at ±1.0 ppm (never invent non-catalog ±0.1 ppm MPN!)
      if (out.extractedSpecs.stabilityPpm && out.extractedSpecs.stabilityPpm < 0.5) out.extractedSpecs.stabilityPpm = 1.0;
    }
    if (record.category === 'Clock Oscillator' && asArray(record.tags).includes('differential') && (extracted.maxTempC >= 125 || /sit9396|sit9397/i.test(matchedPN))) {
      out.gapTriggered = true;
      out.gapReasons.push('Automotive +125°C Differential XO Gap: Mercury H_EK (98 fs) / H_JFN (150 fs) standard catalog max is +105°C (Grade 2).');
      out.extractedSpecs.maxTempC = 105;
    }
    if (record.category === 'TCXO/VCTCXO' && extracted.maxTempC >= 105) {
      out.gapTriggered = true;
      out.gapReasons.push('+105°C TCXO Temp Gap: Mercury standard catalog (V)M TCXO max is +85°C (request factory high-temp qualification).');
      out.extractedSpecs.maxTempC = 85;
    }
    // 2016 +125°C CMOS XO gap (e.g. NDK NZ2016SH, SiT8924 2016): Mercury smallest Car-Grade +125°C HY is 2520 (HY22)
    if (record.category === 'Clock Oscillator' && !asArray(record.tags).includes('differential') && origDimCode === '2016' && (extracted.maxTempC >= 125)) {
      out.gapTriggered = true;
      out.gapReasons.push('2016 +125°C Car-Grade Footprint Gap: Mercury Car-Grade HY (+125°C) starts at 2520 (HY22); H21 (2016) max is +85°C.');
      out.extractedSpecs.dimCode = null;
      out.extractedSpecs.dimDisplay = null;
    }
    // >50 MHz +125°C CMOS XO gap (Mercury HY Car-Grade covers 1.25~50 MHz)
    if (record.category === 'Clock Oscillator' && !asArray(record.tags).includes('differential') && extracted.maxTempC >= 125 && freqMHz != null && freqMHz > 50) {
      out.gapTriggered = true;
      out.gapReasons.push('>50 MHz +125°C Car-Grade Freq Gap: Mercury standard Car-Grade HY (+125°C) covers 1.25–50 MHz; contact Mercury factory for >50 MHz Grade 1 options.');
    }

    if (out.gapTriggered) out.verdict = 'SPEC_GAP';
    else if (record.technology === 'MEMS' || out.dropInCaveats.length > 0) out.verdict = 'NEAR_CROSS';
    else out.verdict = 'DROP_IN';

    return out;
  }

  // ==================== SIDE-BY-SIDE COMPARISON & VERDICT EVALUATOR ====================
  function buildComparison(cx, topRec) {
    if (!cx || !topRec || !topRec.item) return null;
    const m = topRec.item;
    const mMaxT = asArray(m.tags).includes('125c') ? 125 : (asArray(m.tags).includes('105c') ? 105 : m.maxTempC);
    const hm = String(m.dimensions || '').match(/H:\s*([0-9.]+)\s*mm/i);
    const mHeight = hm ? parseFloat(hm[1]) : null;

    const dimMatch = !cx.origDimCode || cx.origDimCode === m.dimCode;
    const heightCheck = (cx.origHeightMm && mHeight && (mHeight - cx.origHeightMm) > 0.25);
    const tempReq = cx.extractedSpecs.maxTempC || 85;
    const tempOk = mMaxT >= tempReq;

    let verdict = cx.gapTriggered || !dimMatch || !tempOk ? 'SPEC_GAP'
      : (cx.technology === 'MEMS' || heightCheck || /NX3225GA|NX3225GD|NX5032GA|CX3225GA|CX5032GA/i.test(cx.matchedPN) ? 'NEAR_CROSS' : 'DROP_IN');

    const verdictMeta = {
      DROP_IN: { code: 'DROP_IN', en: '✓ Drop-In Compatible', zh: '✓ 完全相容 (Drop-In)', color: '#065f46', bg: '#d1fae5' },
      NEAR_CROSS: { code: 'NEAR_CROSS', en: '⚠ Near Cross — Verify Caveats', zh: '⚠ 高度相容 — 確認細項規格', color: '#92400e', bg: '#fef3c7' },
      SPEC_GAP: { code: 'SPEC_GAP', en: '⚑ Spec Gap — Factory Review / Layout Check', zh: '⚑ 規格差異 — 需評估或原廠客製', color: '#991b1b', bg: '#fee2e2' }
    }[verdict];

    const rows = [
      { spec: 'Technology', comp: cx.technology, merc: 'Quartz (Taiwan Mfg)', status: cx.technology === 'Quartz' ? 'match' : 'check' },
      { spec: 'Package & Height', comp: cx.origDimDisplay || 'Multi-pkg', merc: m.dimensions, status: dimMatch ? (heightCheck ? 'check' : 'match') : 'gap' },
      { spec: 'Frequency', comp: cx.extractedSpecs.freqMHz ? formatFreqDisplay(cx.extractedSpecs.freqMHz) : cx.frequencyRange, merc: m.frequency, status: 'match' },
      { spec: 'Output Logic', comp: cx.extractedSpecs.output || (cx.category === 'Quartz Crystal' ? 'Passive' : 'Standard'), merc: m.output || 'Passive', status: 'match' },
      { spec: 'Supply Voltage', comp: cx.extractedSpecs.voltage ? `+${cx.extractedSpecs.voltage}V` : (cx.category === 'Quartz Crystal' ? 'Passive' : '1.8~3.3V'), merc: m.voltage ? m.voltage + ' V' : 'Passive', status: 'match' },
      { spec: 'Operating Temp', comp: `${cx.minTempC}°C to +${cx.maxTempC}°C`, merc: `${m.minTempC}°C to +${mMaxT}°C`, status: tempOk ? (mMaxT > cx.maxTempC ? 'better' : 'match') : 'gap' },
      { spec: 'RMS Phase Jitter', comp: cx.jitterFsTyp ? `${cx.jitterFsTyp} fs typ` : 'Standard / N/A', merc: m.jitterFs ? `${m.jitterFs} fs typ` : 'Standard Quartz (<1 ps)', status: (cx.jitterFsTyp && m.jitterFs) ? (m.jitterFs <= cx.jitterFsTyp ? 'better' : 'check') : 'info' },
      { spec: 'Quality / AEC-Q', comp: cx.aecQ || 'Commercial / Industrial', merc: asArray(m.tags).includes('aec-q') ? 'Car Grade (IATF 16949 / AEC-Q)' : 'IATF 16949 / ISO 9001', status: 'match' }
    ];

    return { verdict: verdictMeta, rows };
  }

  return {
    STATS: (DB && DB.stats) || { vendorCount: VENDORS.length, seriesCount: SERIES.length },
    VENDORS,
    SERIES,
    registerVendorDecoder,
    findSeriesByName,
    decodeCompetitorPN,
    buildComparison
  };
}));
