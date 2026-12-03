/* ============================================================================
 * Mercury Crystal — Competitor P/N Decoder & Hybrid Cross-Reference Engine (UMD)
 * Consumes pure data from `mercury_competitor_db.js` (auto-compiled from
 * `competitor_db/vendors/*.json` — SiTime, TXC, NDK + pluggable future vendors).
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
      '1508': '1.5 × 0.8 mm (CSP)',
      'CSP1508': '1.5 × 0.8 mm (CSP)',
      'SOT23-5': '2.9 × 2.8 mm (SOT23-5)',
      '1612': '1.6 × 1.2 mm (1612)',
      '2012': '2.0 × 1.2 mm (2012)',
      '2016': '2.0 × 1.6 mm (2016)',
      '2520': '2.5 × 2.0 mm (2520)',
      '3215': '3.2 × 1.5 mm (3215)',
      '3225': '3.2 × 2.5 mm (3225)',
      '5032': '5.0 × 3.2 mm (5032)',
      '7050': '7.0 × 5.0 mm (7050)',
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
      const dimMatch = low.match(/\b(1612|2012|2016|2520|3215|3225|5032|7050)\b/);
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
      out.gapReasons.push(`Package Footprint Gap: ${out.origDimDisplay} requires PCB layout adaptation to Mercury SMD ceramic equivalents.`);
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
      : (cx.technology === 'MEMS' || heightCheck || /NX3225GA|NX3225GD|NX5032GA/i.test(cx.matchedPN) ? 'NEAR_CROSS' : 'DROP_IN');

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
