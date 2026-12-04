/* ============================================================================
 * Mercury Electronic Industrial Co., Ltd. — Hybrid Bilingual FAE Chatbot Engine
 * Stage 1 (Local HTML) -> Stage 2 (mercury-crystal.com Production Widget / API)
 *
 * Zero DOM dependencies. UMD compatible (browser <script> + Node.js).
 * Architecture:
 *   1. Deterministic Bilingual NLU (EN / zh-TW / zh-CN) & Slot Extraction
 *   2. Parametric Catalog Filtering & Weighted FAE Scoring (286 official series)
 *   3. Intelligent Multi-Turn Clarification Planner (asks only missing key specs)
 *   4. Verified Official Part-Number Builder (zero hallucinated MPNs!)
 *   5. Optional Grounded LLM Adapter (Gemini / OpenAI / Stage 2 Proxy)
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    let compCross = null, pnDecoder = null;
    try { compCross = require('./mercury_competitor_cross.js'); } catch (e) { compCross = null; }
    try { pnDecoder = require('./mercury_pn_decoder.js'); } catch (e) { pnDecoder = null; }
    module.exports = factory(require('./mercury_catalog.js'), compCross, pnDecoder);
  } else {
    root.MercuryFAEEngine = factory(root.MercuryCatalog || [], root.MercuryCompetitorCross || null, root.MercuryPNDecoder || null);
  }
}(typeof self !== 'undefined' ? self : this, function (CATALOG_RAW, COMP_DB, PN_DECODER) {

  // Normalize PowerShell single-item vs array serialization cleanly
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

  // ==================== BILINGUAL COPY & LANGUAGE DETECTION ====================
  function detectLanguage(text, fallback) {
    const s = String(text || '');
    const hasCJK = /[\u4e00-\u9fff]/.test(s);
    if (!hasCJK) return fallback && fallback !== 'auto' ? fallback : 'en';
    // Distinguish Traditional vs Simplified Chinese via common engineering chars
    const simpChars = /[振荡频车规医疗封装规格书压控温补恒温滤波低抖动电池量产样品]/;
    const tradChars = /[振盪頻車規醫療封裝規格書壓控溫補恆溫濾波低抖動電池量產樣品]/;
    if (simpChars.test(s) && !tradChars.test(s)) return 'zh-CN';
    return 'zh-TW';
  }

  const I18N = {
    en: {
      welcome: "Hello! I'm the **Mercury Crystal AI FAE Assistant**.\n\nTell me what you're designing in plain language—for example: *\"I need a 48MHz XO, 5.0×3.2mm, low cost\"*, cross a competitor P/N (*\"Cross TXC 7C-48.000MBE-T\"*), **or paste any Mercury (MEC) P/N** (*\"FH3HM572-ET-16.000R-C1.5\"* or *\"HPK56710D-156.250\"*) to decode its full specification.\n\nI search all **286 official Mercury series** & **51 competitor series**, construct exact orderable **Part Numbers**, and link official **PDF datasheets**.",
      mecDecodeExact: (pn, series) => `Decoded Mercury P/N **\`${pn}\`** → Official Series **\`${series}\`**. Below is the complete field-by-field breakdown, detailed catalog specification, BD/FAE learning notes, and official PDF datasheet:`,
      mecDecodeFuzzy: (pn, series, conf) => `Smart Typo Recovery (**${conf}% confidence**) for **\`${pn}\`** → Official Mercury Series **\`${series}\`**. See the corrections applied, reconstructed valid orderable MPN(s), full specifications, and PDF datasheet below:`,
      mecDecodeSeries: (series) => `Here is the detailed specification overview and BD/FAE learning guide for Mercury Series **\`${series}\`** (paste a full orderable P/N like \`3${series}-ET-25.000\` to decode every field):`,
      clarifyIntro: (count, summary) => `Got it! Based on **${summary}**, I found **${count} matching Mercury series**. To narrow this down to the #1 best fit and construct your exact orderable Part Number, please clarify:`,
      recIntro: (count, summary) => `Here are the top Mercury Crystal solutions for **${summary}** (ranked from **${count}** compatible series in our 286-line catalog):`,
      noMatch: (summary) => `I didn't find an exact catalog match for **${summary}**. Below are the **closest Mercury alternatives** (relaxing package or frequency slightly), or you can adjust one constraint / request custom factory engineering from Mercury Taiwan:`,
      skipBtn: 'Show Best Matches Now →',
      resetMsg: 'Requirements cleared! Describe your next timing requirement whenever you are ready.',
      whyCostVol: 'Lowest unit cost tier for standard volume production (Tier 1)',
      whyQuickTurn: 'Low-cost quick-turn programmable option — ideal for fast prototypes & short lead times',
      whyAuto: 'Automotive Car Grade (-40°C to +125°C, 150 fs) backed by IATF 16949',
      whyEmi: 'Spread Spectrum (SSXO) — up to 18 dB EMI reduction without PCB respin',
      why98fs: 'Superb phase noise flagship — 98 fs typ RMS jitter (-157 dBc/Hz floor, up to +105°C)',
      whyJfn: 'Ultra-low jitter (150–250 fs) with Next-Day prototype support up to 2,100 MHz',
      whyUltraLowPwr: 'Ultra-low current consumption for battery-powered / wearable / medical RTC designs',
      whyOcxoMini: 'Miniaturized 9.7×7.5mm SMD OCXO (±20 ppb, 0.4W steady-state)',
      whyOcxoPrec: 'SC-cut / IT-cut OCXO for ultra-high stability holdover (±5–10 ppb)',
      whyFreqOk: (f) => `Covers ${f} cleanly`,
      whyDimOk: (d) => `Exact ${d} footprint match`,
      whyVoltOk: (v) => `Supports +${v}V supply`,
      whyCross: (v, s) => `Direct Mercury cross-reference for ${v} ${s}`,
      crossRecIntro: (v, pn, count) => `Decoded competitor P/N **${v} \`${pn}\`**! Here are the top **Mercury Crystal cross-reference** solutions (ranked from **${count}** compatible catalog series):`,
      crossClarifyIntro: (v, pn, count) => `Decoded competitor P/N **${v} \`${pn}\`** (**${count}** matching Mercury series found). To lock in the exact drop-in Mercury Part Number, please confirm:`,
      unknownCompNote: (brand) => `*(Note: **${brand}** is outside our current 51-series NDK/SiTime/TXC direct cross-reference DB, so I cross-referenced your extracted specs parametrically across all 286 official Mercury series.)*`,
      invalidPrompt: 'Please share a timing requirement (e.g., frequency, oscillator/crystal type, package size) or a competitor P/N (e.g., `TXC 7C-48.000MBE-T`, `SiT8008BI-73-33E-48.000000`) so I can recommend the right Mercury part.'
    },
    'zh-TW': {
      welcome: "您好！我是 **瑪居禮 (Mercury Crystal) AI FAE 選型與料號解析助手**。\n\n您可以直接用自然語言描述需求（如 *「找 48MHz 振盪器，5.0×3.2mm，低成本」*）、輸入競品料號做交叉替換（如 *「TXC 7C-48.000MBE-T」*），**或直接輸入任何 Mercury (MEC) 料號**（如 *「FH3HM572-ET-16.000R-C1.5」*、*「HPK56710D-156.250」*）來解碼詳細規格與學習產品定位。\n\n完整涵蓋 **286 個官方產品系列** 與 **51 個競品系列**，提供精確料號與 **官方 PDF 規格書下載**。",
      mecDecodeExact: (pn, series) => `已完整解析 Mercury (MEC) 料號 **\`${pn}\`** → 官方系列 **\`${series}\`**。以下為逐碼解說、詳細規格表、FAE/BD 產品定位建議與官方 PDF 規格書：`,
      mecDecodeFuzzy: (pn, series, conf) => `已透過智慧容錯修正（信心度 **${conf}%**）解析 **\`${pn}\`** → 對應官方系列 **\`${series}\`**。請參考下方的修正說明、正確可下單料號、詳細規格與規格書：`,
      mecDecodeSeries: (series) => `以下為 Mercury 官方系列 **\`${series}\`** 的詳細規格與產品定位說明（輸入完整料號即可逐碼解碼電壓、穩定度與頻率）：`,
      clarifyIntro: (count, summary) => `收到！根據 **${summary}**，目前在資料庫中符合的有 **${count} 個系列**。為了幫您鎖定最佳型號並產生精確可下單料號，請協助確認以下項目：`,
      recIntro: (count, summary) => `為您整理最適合 **${summary}** 的 Mercury 方案（從 286 個官方系列中篩選出 **${count}** 個相容系列，依適配度排序）：`,
      noMatch: (summary) => `目前資料庫中沒有完全符合 **${summary}** 的標準品。以下為最接近的替代方案（稍微放寬尺寸或頻率），您也可調整條件或直接向台灣原廠申請客製規格：`,
      skipBtn: '略過提問，直接看推薦方案 →',
      resetMsg: '已清空規格條件！請輸入您的下一個時脈元件需求。',
      whyCostVol: '標準量產最低成本等級（Tier 1），最適合大量生產',
      whyQuickTurn: '低成本快速燒錄型（Quick-Turn），適合急單打樣與縮短交期',
      whyAuto: '車規級（-40°C ~ +125°C，150 fs），符合 IATF 16949 車用品質體系',
      whyEmi: '展頻降 EMI 振盪器（SSXO），最高可降低 18 dB 電磁干擾',
      why98fs: '旗艦超低相噪差分振盪器 — 98 fs RMS 抖動（-157 dBc/Hz，最高 +105°C）',
      whyJfn: '超低抖動（150–250 fs）且支援次日打樣，頻率高達 2,100 MHz',
      whyUltraLowPwr: '超低功耗（微安級 µA），專為電池供電、穿戴式與醫療 RTC 設計',
      whyOcxoMini: '微型 9.7×7.5mm SMD 恆溫振盪器（±20 ppb，穩態僅 0.4W）',
      whyOcxoPrec: 'SC-cut / IT-cut 超高穩定度 OCXO（±5~10 ppb 守時等級）',
      whyFreqOk: (f) => `完整支援 ${f}`,
      whyDimOk: (d) => `完全符合 ${d} 封裝尺寸`,
      whyVoltOk: (v) => `支援 +${v}V 工作電壓`,
      whyCross: (v, s) => `可直接對應替換 ${v} ${s} 系列`,
      crossRecIntro: (v, pn, count) => `已解析競品料號 **${v} \`${pn}\`**！以下為您推薦最合適的 **Mercury 替代方案**（從 **${count}** 個相容系列中排序）：`,
      crossClarifyIntro: (v, pn, count) => `已解析競品料號 **${v} \`${pn}\`**（找到 **${count}** 個相容系列）。為了幫您組合精確可下單的 Mercury 替代料號，請確認：`,
      unknownCompNote: (brand) => `*(註：**${brand}** 尚未收錄於目前的 51 系列 NDK/SiTime/TXC 競品庫中，因此我直接依據您提供的規格於 286 個官方 Mercury 系列中進行參數比對選型。)*`,
      invalidPrompt: '請輸入時脈元件需求（例如頻率、振盪器/晶體類型、封裝尺寸）或競品料號（如 `TXC 7C-48.000MBE-T`、`NDK NX3225GA-25.000M`），我將立即為您選型。'
    },
    'zh-CN': {
      welcome: "您好！我是 **玛居礼 (Mercury Crystal) AI FAE 选型与料号解析助手**。\n\n您可以直接用自然语言描述需求（如 *“找 48MHz 振荡器，5.0×3.2mm，低成本”*）、输入竞品料号做交叉替换（如 *“TXC 7C-48.000MBE-T”*），**或直接输入任何 Mercury (MEC) 料号**（如 *“FH3HM572-ET-16.000R-C1.5”*、*“HPK56710D-156.250”*）来解码详细规格与产品定位。\n\n完整涵盖 **286 个官方产品系列** 与 **51 个竞品系列**，提供精确料号与 **官方 PDF 规格书下载**。",
      mecDecodeExact: (pn, series) => `已完整解析 Mercury (MEC) 料号 **\`${pn}\`** → 官方系列 **\`${series}\`**。以下为逐码解说、详细规格表、FAE/BD 产品定位建议与官方 PDF 规格书：`,
      mecDecodeFuzzy: (pn, series, conf) => `已通过智能容错修正（置信度 **${conf}%**）解析 **\`${pn}\`** → 对应官方系列 **\`${series}\`**。请参考下方的修正说明、正确可下单料号、详细规格与规格书：`,
      mecDecodeSeries: (series) => `以下为 Mercury 官方系列 **\`${series}\`** 的详细规格与产品定位说明（输入完整料号即可逐码解码电压、稳定度与频率）：`,
      clarifyIntro: (count, summary) => `收到！根据 **${summary}**，目前数据库中有 **${count} 个系列** 符合条件。为了帮您锁定最佳型号并生成精确可下单料号，请协助确认：`,
      recIntro: (count, summary) => `为您整理最适合 **${summary}** 的 Mercury 方案（从 286 个官方系列中筛选出 **${count}** 个兼容系列，按适配度排序）：`,
      noMatch: (summary) => `目前数据库中没有完全符合 **${summary}** 的标准品。以下为最接近的替代方案（适当放宽尺寸或频率），您也可调整条件或联系原厂定制：`,
      skipBtn: '跳过提问，直接查看推荐方案 →',
      resetMsg: '已清空规格条件！请输入您的下一个时钟器件需求。',
      whyCostVol: '标准量产最低成本等级（Tier 1），最适合大批量生产',
      whyQuickTurn: '低成本快速烧录型（Quick-Turn），适合快速打样与短交期',
      whyAuto: '车规级（-40°C ~ +125°C，150 fs），符合 IATF 16949 汽车质量体系',
      whyEmi: '展频降 EMI 振荡器（SSXO），最高可降低 18 dB 电磁干扰',
      why98fs: '旗舰超低相噪差分振荡器 — 98 fs RMS 抖动（-157 dBc/Hz，最高 +105°C）',
      whyJfn: '超低抖动（150–250 fs）且支持次日打样，频率高达 2,100 MHz',
      whyUltraLowPwr: '超低功耗（微安级 µA），专为电池供电、穿戴式与医疗 RTC 设计',
      whyOcxoMini: '微型 9.7×7.5mm SMD 恒温振荡器（±20 ppb，稳态仅 0.4W）',
      whyOcxoPrec: 'SC-cut / IT-cut 超高稳定度 OCXO（±5~10 ppb 守时等级）',
      whyFreqOk: (f) => `完整支持 ${f}`,
      whyDimOk: (d) => `完全符合 ${d} 封装尺寸`,
      whyVoltOk: (v) => `支持 +${v}V 工作电压`,
      whyCross: (v, s) => `可直接对应替换 ${v} ${s} 系列`,
      crossRecIntro: (v, pn, count) => `已解析竞品料号 **${v} \`${pn}\`**！以下为您推荐最合适的 **Mercury 替代方案**（从 **${count}** 个兼容系列中排序）：`,
      crossClarifyIntro: (v, pn, count) => `已解析竞品料号 **${v} \`${pn}\`**（找到 **${count}** 个兼容系列）。为了帮您组合精确可下单的 Mercury 替代料号，请确认：`,
      unknownCompNote: (brand) => `*(注：**${brand}** 尚未收录于目前的 51 系列 NDK/SiTime/TXC 竞品库中，因此我直接依据您提供的规格在 286 个官方 Mercury 系列中进行参数比对选型。)*`,
      invalidPrompt: '请输入时钟器件需求（例如频率、振荡器/晶体类型、封装尺寸）或竞品料号（如 `TXC 7C-48.000MBE-T`、`SiT8008BI-73-33E-48.000000`），我将立即为您选型。'
    }
  };

  function tr(lang) { return I18N[lang] || I18N.en; }

  // ==================== SLOT EXTRACTION (BILINGUAL DETERMINISTIC NLU) ====================
  function createEmptySlots() {
    return {
      category: null,
      freqMHz: null,
      freqDisplay: null,
      dimCode: null,
      dimDisplay: null,
      mountType: null,
      voltage: null,
      output: null,
      maxTempC: null,
      stabilityPpm: null,
      stabilityPpb: null,
      loadCapPf: null,
      pullPpm: null,
      spreadPct: null,
      vcxoMode: false,
      oeEnabled: true,
      dutyTight: false,
      priority: [],
      vertical: null,
      volumeMode: null, // 'volume' | 'prototype'
      competitorCross: null,
      unknownCompetitor: null,
      askedKeys: []
    };
  }

  function addUnique(arr, val) {
    if (val && !arr.includes(val)) arr.push(val);
  }

  function formatFreqDisplay(mhz) {
    if (mhz == null) return null;
    if (mhz < 1) {
      const khz = +(mhz * 1000).toFixed(3);
      return `${khz} kHz`;
    }
    return `${+mhz.toFixed(4)} MHz`;
  }

  function formatFreqCode(mhz) {
    if (mhz == null) return '25.000';
    if (Math.abs(mhz - 0.032768) < 0.0001) return '32.768K';
    if (mhz < 1) return `${+(mhz * 1000).toFixed(3)}K`;
    return Number(mhz).toFixed(3);
  }

  function normalizeInputText(text) {
    // Normalize full-width Unicode digits/letters/punctuation (e.g. ４８ＭＨｚ -> 48MHz) & strip HTML tags
    return String(text || '')
      .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractSlotsFromText(text, prevSlots) {
    // Strip HTML/script tags & normalize full-width Unicode cleanly before NLU parsing
    const s = normalizeInputText(text);
    const low = s.toLowerCase();
    let slots = JSON.parse(JSON.stringify(prevSlots || createEmptySlots()));
    const extractedNow = [];

    // 0. Competitor Part-Number Cross-Reference Detection (SiTime / TXC / NDK / Epson / synced vendor DB)
    if (COMP_DB && typeof COMP_DB.decodeCompetitorPN === 'function') {
      const cross = COMP_DB.decodeCompetitorPN(s);
      if (cross) {
        // Switching to a new competitor cross mid-session starts cleanly so stale slots don't pollute the cross
        if (!slots.competitorCross || slots.competitorCross.matchedPN !== cross.matchedPN) {
          const prevLang = slots._lang;
          slots = createEmptySlots();
          slots._lang = prevLang;
        }
        slots.competitorCross = cross;
        const es = cross.extractedSpecs || {};
        if (es.category) slots.category = es.category;
        if (es.freqMHz != null) {
          slots.freqMHz = es.freqMHz;
          slots.freqDisplay = formatFreqDisplay(es.freqMHz);
        }
        if (es.dimCode) {
          slots.dimCode = es.dimCode;
          slots.dimDisplay = es.dimDisplay || es.dimCode;
          slots.mountType = es.dimCode === 'DIP' ? 'Thru-Hole' : 'SMD';
        }
        if (es.voltage) slots.voltage = es.voltage;
        if (es.output) slots.output = es.output;
        if (es.maxTempC) slots.maxTempC = es.maxTempC;
        if (es.stabilityPpm) slots.stabilityPpm = es.stabilityPpm;
        if (es.stabilityPpb) slots.stabilityPpb = es.stabilityPpb;
        if (es.loadCapPf) slots.loadCapPf = es.loadCapPf;
        if (es.spreadPct) slots.spreadPct = es.spreadPct;
        if (es.vertical && !slots.vertical) slots.vertical = es.vertical;
        (cross.defaultPriority || []).forEach(p => addUnique(slots.priority, p));
        extractedNow.push(`Cross: ${cross.vendorName} ${cross.matchedPN}`);
      } else {
        // Detect uncataloged competitor brand/prefix (e.g. Epson SG-8018CB, Abracon ABM8, Kyocera KC3225, unknown SiT9999)
        const brandMatch = s.match(/\b(Epson|Abracon|Kyocera|AVX|Taitien|Raltron|IQD|Jauch|ECS)\b/i);
        const pnHint = s.match(/\b(SG-\d{4}[A-Z]*|FA-\d{3}[A-Z]*|ABM\d+[A-Z]*|ASE[A-Z0-9]*|KC\d{4}[A-Z]*|SiT\d{4,5})\b/i);
        if (brandMatch || pnHint) {
          slots.unknownCompetitor = [brandMatch ? brandMatch[1] : '', pnHint ? pnHint[1] : ''].filter(Boolean).join(' ');
          const tok = (pnHint ? pnHint[1] : '').toUpperCase();
          if (/^SG-|^ASE|^KC/.test(tok) && !slots.category) slots.category = 'Clock Oscillator';
          if (/^FA-|^ABM/.test(tok) && !slots.category) slots.category = 'Quartz Crystal';
          if (/SG-8018CB|SG-5032/.test(tok)) { slots.dimCode = '5032'; slots.dimDisplay = '5.0 × 3.2 mm (5032)'; slots.mountType = 'SMD'; }
          else if (/SG-8018CE|SG-3225|FA-238|ABM8|KC3225/.test(tok)) { slots.dimCode = '3225'; slots.dimDisplay = '3.2 × 2.5 mm (3225)'; slots.mountType = 'SMD'; }
          else if (/SG-8018CA|SG-7050/.test(tok)) { slots.dimCode = '7050'; slots.dimDisplay = '7.0 × 5.0 mm (7050)'; slots.mountType = 'SMD'; }
          else if (/SG-8018CG|SG-210|KC2520/.test(tok)) { slots.dimCode = '2520'; slots.dimDisplay = '2.5 × 2.0 mm (2520)'; slots.mountType = 'SMD'; }
        }
      }
    }

    // 1. Category detection (specific types before generic XO / Crystal)
    if (/\bocxo\b|oven\s*controlled|恆溫|恒温|\bppb\b/.test(low)) {
      slots.category = 'OCXO'; extractedNow.push('Category: OCXO');
    } else if (/\bvctcxo\b/.test(low)) {
      slots.category = 'TCXO/VCTCXO'; slots.vcxoMode = true; extractedNow.push('Category: VCTCXO');
    } else if (/\btcxo\b|temperature\s*compensated|溫補|温补/.test(low)) {
      slots.category = 'TCXO/VCTCXO'; extractedNow.push('Category: TCXO/VCTCXO');
    } else if (/\bvcxo\b|voltage\s*controlled|壓控|压控/.test(low)) {
      slots.category = 'VCXO'; extractedNow.push('Category: VCXO');
    } else if (/\bmcf\b|crystal\s*filter|monolithic\s*filter|bandpass|濾波器|滤波器/.test(low)) {
      slots.category = 'Crystal Filter'; extractedNow.push('Category: Crystal Filter');
    } else if (/\b(ssxo|spxo|xo|clock\s*osc|oscillator|osc)\b|spread\s*spectrum|振盪器|振荡器|有源晶振|展頻|展频/.test(low)) {
      slots.category = 'Clock Oscillator'; extractedNow.push('Category: Clock Oscillator');
    } else if (/\b(crystal|xtal|x'tal|resonator)\b|石英晶體|石英晶体|無源晶振|无源晶振|晶體諧振器|晶体谐振器/.test(low)) {
      slots.category = 'Quartz Crystal'; extractedNow.push('Category: Quartz Crystal');
    }

    // 2. Frequency detection (GHz, MHz, kHz — supports scientific notation & catches invalid negative frequencies)
    let fm;
    if ((fm = low.match(/(?:^|[\s,(])(-\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*(ghz|mhz|khz)\b/))) {
      const mult = fm[2] === 'ghz' ? 1000 : (fm[2] === 'khz' ? 0.001 : 1);
      slots.freqMHz = parseFloat(fm[1]) * mult;
      slots.freqDisplay = `${fm[1]} ${fm[2].toUpperCase()}`;
      extractedNow.push(`Freq: ${slots.freqDisplay}`);
    } else if ((fm = low.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*ghz\b/))) {
      slots.freqMHz = parseFloat(fm[1]) * 1000;
      slots.freqDisplay = formatFreqDisplay(slots.freqMHz);
      extractedNow.push(`Freq: ${slots.freqDisplay}`);
    } else if ((fm = low.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*mhz\b/))) {
      slots.freqMHz = parseFloat(fm[1]);
      slots.freqDisplay = formatFreqDisplay(slots.freqMHz);
      extractedNow.push(`Freq: ${slots.freqDisplay}`);
    } else if ((fm = low.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*khz\b/))) {
      slots.freqMHz = parseFloat(fm[1]) / 1000;
      slots.freqDisplay = formatFreqDisplay(slots.freqMHz);
      extractedNow.push(`Freq: ${slots.freqDisplay}`);
    } else if (/\b32\.768k?\b|\b32k\b/.test(low)) {
      slots.freqMHz = 0.032768;
      slots.freqDisplay = '32.768 kHz';
      extractedNow.push('Freq: 32.768 kHz');
    }

    // 3. Package Dimensions (L x W mm or 4-digit metric code)
    const dimPatterns = [
      { re: /1\.6\s*[x×*]\s*1\.2|\b1612\b/, code: '1612', disp: '1.6 × 1.2 mm (1612)' },
      { re: /2(?:\.05?)?\s*[x×*]\s*1\.2|\b2012\b/, code: '2012', disp: '2.0 × 1.2 mm (2012)' },
      { re: /2(?:\.05?)?\s*[x×*]\s*1\.65?|\b2016\b/, code: '2016', disp: '2.0 × 1.6 mm (2016)' },
      { re: /2\.5\s*[x×*]\s*2(?:\.0)?|\b2520\b/, code: '2520', disp: '2.5 × 2.0 mm (2520)' },
      { re: /3\.2\s*[x×*]\s*1\.5|\b3215\b/, code: '3215', disp: '3.2 × 1.5 mm (3215)' },
      { re: /3\.2\s*[x×*]\s*2\.5|\b3225\b/, code: '3225', disp: '3.2 × 2.5 mm (3225)' },
      { re: /5(?:\.0)?\s*[x×*]\s*3\.2|\b5032\b/, code: '5032', disp: '5.0 × 3.2 mm (5032)' },
      { re: /7(?:\.0)?\s*[x×*]\s*5(?:\.0)?|\b7050\b/, code: '7050', disp: '7.0 × 5.0 mm (7050)' },
      { re: /9\.7\s*[x×*]\s*7\.5|\b9775\b/, code: '9775', disp: '9.7 × 7.5 mm (Mini SMD OCXO)' },
      { re: /\bdip\b|thru[\s-]?hole|through[\s-]?hole|插件|直插/, code: 'DIP', disp: 'Thru-Hole DIP' }
    ];
    for (const dp of dimPatterns) {
      if (dp.re.test(low)) {
        slots.dimCode = dp.code;
        slots.dimDisplay = dp.disp;
        if (dp.code === 'DIP') slots.mountType = 'Thru-Hole';
        else slots.mountType = 'SMD';
        extractedNow.push(`Size: ${dp.disp}`);
        break;
      }
    }
    if (/\bsmd\b|表面貼裝|贴片/.test(low) && !slots.mountType) {
      slots.mountType = 'SMD';
    }

    // 4. Supply Voltage
    if (/1\.2\s*[-~to]+\s*3\.3\s*v?/.test(low)) { slots.voltage = '1.2~3.3'; extractedNow.push('VDD: 1.2~3.3V'); }
    else if (/1\.8\s*[-~to]+\s*5(\.0)?\s*v?/.test(low)) { slots.voltage = '1.8~5.0'; extractedNow.push('VDD: 1.8~5.0V'); }
    else if (/1\.8\s*[-~to]+\s*3\.3\s*v?/.test(low)) { slots.voltage = '1.8~3.3'; extractedNow.push('VDD: 1.8~3.3V'); }
    else if (/2\.5\s*[-~to]+\s*3\.3\s*v?/.test(low)) { slots.voltage = '2.5~3.3'; extractedNow.push('VDD: 2.5~3.3V'); }
    else if (/\b3\.3\s*v\b|\b3v3\b|\b3\.3v\b/.test(low)) { slots.voltage = '3.3'; extractedNow.push('VDD: 3.3V'); }
    else if (/\b2\.5\s*v\b|\b2v5\b|\b2\.5v\b/.test(low)) { slots.voltage = '2.5'; extractedNow.push('VDD: 2.5V'); }
    else if (/\b1\.8\s*v\b|\b1v8\b|\b1\.8v\b/.test(low)) { slots.voltage = '1.8'; extractedNow.push('VDD: 1.8V'); }
    else if (/\b1\.2\s*v\b|\b1v2\b|\b1\.2v\b/.test(low)) { slots.voltage = '1.2'; extractedNow.push('VDD: 1.2V'); }
    else if (/\b1\.0\s*v\b|\b1v0\b|\b1\.0v\b/.test(low)) { slots.voltage = '1.0'; extractedNow.push('VDD: 1.0V'); }
    else if (/\b2\.8\s*v\b|\b2\.8v\b/.test(low)) { slots.voltage = '2.8'; extractedNow.push('VDD: 2.8V'); }
    else if (/\b3\.0\s*v\b|\b3\.0v\b/.test(low)) { slots.voltage = '3.0'; extractedNow.push('VDD: 3.0V'); }
    else if (/\b5(\.0)?\s*v\b|\b5v0\b/.test(low)) { slots.voltage = '5.0'; extractedNow.push('VDD: 5.0V'); }

    // 5. Output Logic
    if (/\blphcsl\b|lp-hcsl|low[\s-]*power\s*hcsl/.test(low)) { slots.output = 'LPHCSL'; extractedNow.push('Output: LPHCSL'); }
    else if (/\bhcsl\b/.test(low)) { slots.output = 'HCSL'; extractedNow.push('Output: HCSL'); }
    else if (/\blvds\b/.test(low)) { slots.output = 'LVDS'; extractedNow.push('Output: LVDS'); }
    else if (/\blvpecl\b|\bpecl\b/.test(low)) { slots.output = 'LVPECL'; extractedNow.push('Output: LVPECL'); }
    else if (/\bcml\b/.test(low)) { slots.output = 'CML'; extractedNow.push('Output: CML'); }
    else if (/clipped\s*sine|削波正弦/.test(low)) { slots.output = 'Clipped Sine Wave'; extractedNow.push('Output: Clipped Sine'); }
    else if (/true\s*sine|正弦波/.test(low)) { slots.output = 'True Sine Wave'; extractedNow.push('Output: True Sine'); }
    else if (/square\s*wave|方波/.test(low)) { slots.output = 'Square Wave'; extractedNow.push('Output: Square Wave'); }
    else if (/\bcmos\b|\bhcmos\b/.test(low)) { slots.output = 'CMOS'; extractedNow.push('Output: CMOS'); }
    else if (/differential|差分/.test(low)) { addUnique(slots.priority, 'differential'); extractedNow.push('Priority: Differential'); }

    // 6. Operating Temp & Stability (strictly guarded against frequencies like 125MHz or package codes like 7050)
    const noUnitAfter = '(?!\\s*(?:mhz|khz|ghz|ppm|ppb|pf|fs)\\b)';
    const re125 = new RegExp('(?:(?:[-~]|\\bto)\\s*\\+?125\\b|\\+?125\\s*°\\s*c?\\b|\\+?125\\s*c\\b|\\+125\\b|125度)' + noUnitAfter + '|car\\s*grade|grade\\s*1|車規|车规');
    const re105 = new RegExp('(?:(?:[-~]|\\bto)\\s*\\+?105\\b|\\+?105\\s*°\\s*c?\\b|\\+?105\\s*c\\b|\\+105\\b|105度)' + noUnitAfter + '|extended\\s*ind');
    const re85  = new RegExp('(?:(?:[-~]|\\bto)\\s*\\+?85\\b|\\+?85\\s*°\\s*c?\\b|\\+?85\\s*c\\b|\\+85\\b|85度)' + noUnitAfter + '|\\bindustrial\\s*temp|工規|工规');
    const re70  = new RegExp('(?:(?:[-~]|\\bto)\\s*\\+?70\\b|\\+?70\\s*°\\s*c?\\b|\\+?70\\s*c\\b|\\+70\\b|70度)' + noUnitAfter + '|commercial|商規|商规');

    if (re125.test(low)) {
      slots.maxTempC = 125; addUnique(slots.priority, '125c'); extractedNow.push('Temp: -40~+125°C');
    } else if (re105.test(low)) {
      slots.maxTempC = 105; addUnique(slots.priority, '105c'); extractedNow.push('Temp: -40~+105°C');
    } else if (re85.test(low)) {
      slots.maxTempC = 85; extractedNow.push('Temp: -40~+85°C');
    } else if (re70.test(low)) {
      slots.maxTempC = 70; extractedNow.push('Temp: -20~+70°C');
    }

    let sm;
    if ((sm = low.match(/[±+-]?\s*(\d+(?:\.\d+)?)\s*ppb\b/))) {
      slots.stabilityPpb = parseFloat(sm[1]);
      if (!slots.category) slots.category = 'OCXO';
      extractedNow.push(`Stability: ±${slots.stabilityPpb} ppb`);
    } else if ((sm = low.match(/[±+-]?\s*(\d+(?:\.\d+)?)\s*ppm\b/))) {
      slots.stabilityPpm = parseFloat(sm[1]);
      extractedNow.push(`Stability: ±${slots.stabilityPpm} ppm`);
    }

    // Load Capacitance for Crystals
    let clm;
    if ((clm = low.match(/(\d+(?:\.\d+)?)\s*pf\b/))) {
      slots.loadCapPf = parseFloat(clm[1]);
      extractedNow.push(`CL: ${slots.loadCapPf} pF`);
    }

    // Duty cycle 45/55%
    if (/45\/55|50\s*[±+-]\s*5%|-s\b|tight\s*duty/.test(low)) {
      slots.dutyTight = true;
    }

    // 7. Priorities & Design Intent
    if (/low\s*cost|cheap|budget|cost[\s-]*effective|economical|mass\s*prod|volume\s*cost|standard\s*volume|低成本|便宜|經濟|经济|量產|量产/.test(low)) {
      addUnique(slots.priority, 'low-cost');
      if (/volume|mass\s*prod|standard\s*volume|量產|量产/.test(low)) slots.volumeMode = 'volume';
      extractedNow.push('Priority: Low Cost');
    }
    if (/quick[\s-]*turn|fast\s*lead|urgent|next[\s-]*day|prototype|programmable|sample\s*fast|急單|急单|快速|打樣|打样|可程式|可编程/.test(low)) {
      addUnique(slots.priority, 'quick-turn');
      slots.volumeMode = 'prototype';
      extractedNow.push('Priority: Quick-Turn');
    }
    if (/sub[\s-]*100\s*fs|<\s*100\s*fs|98\s*fs|100\s*fs|ultra[\s-]*low\s*jitter|超低抖動|超低抖动/.test(low)) {
      addUnique(slots.priority, 'ultra-low-jitter');
      extractedNow.push('Priority: Ultra-Low Jitter (<100–150 fs)');
    } else if (/low\s*jitter|low\s*phase\s*noise|femtosecond|\bfs\b|低抖動|低抖动|低相噪/.test(low)) {
      addUnique(slots.priority, 'low-jitter');
      extractedNow.push('Priority: Low Jitter / Phase Noise');
    }
    const askedEmiNow = /\bemi\b|\bemc\b|\bssxo\b|spread\s*spectrum|cispr|iec\s*60601|展頻|展频|降\s*emi/.test(low);
    const askedAutoNow = /aec[\s-]*q|iatf|automotive|\bcar\b|\bev\b|\badas\b|can[\s-]*fd|\becu\b|車用|车用|車規|车规|汽車|汽车/.test(low);

    if (askedEmiNow) {
      addUnique(slots.priority, 'emi-reduction');
      if (!slots.category) slots.category = 'Clock Oscillator';
      // SSXO max operating temp is +105°C; relax previous 125°C / AEC-Q toggle if user switched to SSXO
      if (!askedAutoNow && !re125.test(low) && slots.maxTempC === 125) {
        slots.maxTempC = 105;
        slots.priority = slots.priority.filter(p => p !== '125c' && p !== 'aec-q');
      }
      extractedNow.push('Priority: EMI Reduction (SSXO)');
    }
    if (/ultra[\s-]*low\s*(power|current|voltage)|low\s*power|battery|\bua\b|microamp|wearable|\brtc\b|低功耗|超低功耗|微安|電池|电池|穿戴/.test(low)) {
      addUnique(slots.priority, 'low-power');
      extractedNow.push('Priority: Ultra-Low Power');
    }
    if (askedAutoNow) {
      slots.vertical = 'automotive';
      addUnique(slots.priority, 'aec-q');
      if (!slots.maxTempC) slots.maxTempC = 125;
      // If user explicitly switched to +125°C automotive without asking for SSXO, clear conflicting SSXO filter
      if (!askedEmiNow && slots.maxTempC === 125) {
        slots.priority = slots.priority.filter(p => p !== 'emi-reduction');
      }
      extractedNow.push('Vertical: Automotive (AEC-Q)');
    } else if (/medical|healthcare|\becg\b|\bcgm\b|ultrasound|\bmri\b|hospital|patient|醫療|医疗/.test(low)) {
      slots.vertical = 'medical';
      extractedNow.push('Vertical: Medical');
    } else if (/industrial|\bplc\b|ethercat|\btsn\b|smart\s*grid|smart\s*meter|\bptp\b|holdover|robotics|工業|工业|工控|電表|电表/.test(low)) {
      slots.vertical = 'industrial';
      extractedNow.push('Vertical: Industrial');
    } else if (/telecom|5g|ethernet|10g|100g|pcie|server|smartnic|網通|网通|光通訊|光通信/.test(low)) {
      slots.vertical = 'telecom';
      extractedNow.push('Vertical: Telecom / Networking');
    }

    if (/miniature|tiny|small(?:est|er)?|compact|超小|微型|小尺寸|小型/.test(low)) {
      addUnique(slots.priority, 'miniature');
    }
    if (/multi[\s-]*freq|switchable|雙頻|双频|切換/.test(low)) {
      addUnique(slots.priority, 'multi-freq');
    }

    // Spread percentage if explicitly given
    let spm;
    if ((spm = low.match(/\b([cd]\d+(?:\.\d+)?)\b/))) {
      if (slots.priority.includes('emi-reduction')) slots.spreadPct = spm[1].toUpperCase();
    }

    // Smart inference: if user mentions 32.768 kHz + ultra-low power + TCXO/±5ppm -> TCXO
    if (!slots.category && slots.stabilityPpm && slots.stabilityPpm <= 5 && slots.freqMHz && slots.freqMHz >= 1) {
      slots.category = 'TCXO/VCTCXO';
    }
    // If user specifies LVDS/LVPECL/HCSL/LPHCSL/CML and no category -> Clock Oscillator
    if (!slots.category && ['LVDS', 'LVPECL', 'HCSL', 'LPHCSL', 'CML'].includes(slots.output)) {
      slots.category = 'Clock Oscillator';
    }

    return { slots, extractedNow };
  }

  // ==================== CATALOG FILTERING & WEIGHTED FAE SCORING ====================
  function freqMatchesItem(freqMHz, item) {
    if (freqMHz == null) return true;
    if (!item.freqRangesMHz || !item.freqRangesMHz.length) return true;
    return item.freqRangesMHz.some(r => freqMHz >= r.min - 0.0005 && freqMHz <= r.max + 0.0005);
  }

  function voltageMatchesItem(voltage, item) {
    if (!voltage) return true;
    if (item.category === 'Quartz Crystal' || item.category === 'Crystal Filter') return true;
    if (!item.voltages || !item.voltages.length) return true;
    if (item.voltages.includes(voltage)) return true;
    // Handle requested wide-supply ranges (e.g. SiTime XX=2.5~3.3, YY=1.8~3.3) matching items supporting any rail in range
    const reqRange = String(voltage).match(/^([0-9.]+)~([0-9.]+)$/);
    if (reqRange) {
      const rLo = parseFloat(reqRange[1]);
      const rHi = parseFloat(reqRange[2]);
      return item.voltages.some(v => {
        const bm = String(v).match(/^([0-9.]+)~([0-9.]+)$/);
        if (bm) return parseFloat(bm[2]) >= rLo - 0.01 && parseFloat(bm[1]) <= rHi + 0.01;
        const vn = parseFloat(v);
        return !isNaN(vn) && vn >= rLo - 0.01 && vn <= rHi + 0.01;
      });
    }
    // Check item wide-supply bands like "1.8~3.3" covering single rails "1.8", "2.5", "3.3"
    const vNum = parseFloat(voltage);
    if (!isNaN(vNum)) {
      return item.voltages.some(v => {
        const bm = String(v).match(/^([0-9.]+)~([0-9.]+)$/);
        return bm && vNum >= parseFloat(bm[1]) - 0.01 && vNum <= parseFloat(bm[2]) + 0.01;
      });
    }
    return false;
  }

  function scoreCatalog(slots, relaxMode = false) {
    const lang = slots._lang || 'en';
    const T = tr(lang);
    const results = [];

    for (const item of CATALOG) {
      // Hard filters (unless relaxMode is enabled for fallback alternatives)
      if (slots.category && item.category !== slots.category) continue;
      if (slots.freqMHz != null && !freqMatchesItem(slots.freqMHz, item)) {
        if (!relaxMode) continue;
      }
      if (!relaxMode && slots.dimCode && item.dimCode !== slots.dimCode) continue;
      if (!relaxMode && slots.mountType && item.mountType !== slots.mountType) continue;
      if (!relaxMode && slots.output && item.output && item.output.toLowerCase() !== slots.output.toLowerCase()) continue;
      if (!relaxMode && slots.voltage && !voltageMatchesItem(slots.voltage, item)) continue;
      if (!relaxMode && slots.maxTempC === 125 && item.maxTempC < 125 && !item.tags.includes('125c')) continue;
      if (!relaxMode && slots.maxTempC === 105 && item.maxTempC < 105 && !item.tags.includes('105c') && !item.tags.includes('125c')) continue;
      if (!relaxMode && slots.priority.includes('emi-reduction') && !item.tags.includes('ssxo')) continue;

      let score = 50;
      const reasons = [];

      // Exact spec matches
      if (slots.freqMHz != null && freqMatchesItem(slots.freqMHz, item)) {
        score += 18;
        reasons.push(T.whyFreqOk(slots.freqDisplay));
      } else if (slots.freqMHz != null) {
        score -= 30;
      }

      if (slots.dimCode) {
        if (item.dimCode === slots.dimCode) {
          score += 18;
          reasons.push(T.whyDimOk(item.dimensions.split('(')[0].trim() + ' mm'));
        } else {
          score -= 18;
        }
      }

      if (slots.voltage && voltageMatchesItem(slots.voltage, item)) {
        score += 8;
        reasons.push(T.whyVoltOk(slots.voltage));
      }

      if (slots.output && item.output && item.output.toLowerCase() === slots.output.toLowerCase()) {
        score += 12;
      }

      // Priority-based FAE weighting
      if (slots.priority.includes('low-cost')) {
        if (item.costTier === 1) {
          score += 24;
          if (item.tags.includes('volume-standard')) {
            score += (slots.volumeMode === 'prototype' ? 2 : 10);
            reasons.push(T.whyCostVol);
          } else if (item.tags.includes('quick-turn')) {
            score += (slots.volumeMode === 'prototype' ? 14 : 4);
            reasons.push(T.whyQuickTurn);
          }
        } else if (item.costTier === 2) {
          score -= 4;
        } else {
          score -= 16;
        }
        // For low cost when output not specified, strongly prefer CMOS over differential
        if (!slots.output && item.output === 'CMOS') score += 10;
      }

      if (slots.priority.includes('quick-turn')) {
        if (item.tags.includes('next-day')) { score += 22; reasons.push(T.whyJfn); }
        else if (item.tags.includes('quick-turn')) { score += 18; reasons.push(T.whyQuickTurn); }
      }

      if (slots.priority.includes('ultra-low-jitter')) {
        if (item.jitterFs && item.jitterFs <= 100) { score += 30; reasons.push(T.why98fs); }
        else if (item.jitterFs && item.jitterFs <= 160) { score += 22; reasons.push(T.whyJfn); }
        else if (item.jitterFs && item.jitterFs <= 250) { score += 14; }
        else score -= 12;
      } else if (slots.priority.includes('low-jitter')) {
        if (item.jitterFs && item.jitterFs <= 100) { score += 24; reasons.push(T.why98fs); }
        else if (item.jitterFs && item.jitterFs <= 200) { score += 18; }
        else if (item.tags.includes('low-phase-noise')) { score += 16; }
      }

      if (slots.priority.includes('emi-reduction') && item.tags.includes('ssxo')) {
        score += 28;
        if (item.series.endsWith('_D')) score += 6; // Prefer newest D group (18 dB, wide VDD, +105C)
        reasons.push(T.whyEmi);
      }

      if (slots.priority.includes('aec-q') || slots.vertical === 'automotive') {
        if (item.tags.includes('aec-q')) { score += 28; reasons.push(T.whyAuto); }
        else if (item.tags.includes('automotive')) { score += 14; }
      }

      if (slots.priority.includes('low-power')) {
        if (item.tags.includes('ultra-low-power') || item.tags.includes('ultra-low-voltage')) {
          score += 25; reasons.push(T.whyUltraLowPwr);
        } else if (item.tags.includes('low-power')) {
          score += 12;
        }
      }

      if (slots.priority.includes('differential')) {
        if (item.tags.includes('differential')) score += 18;
        else score -= 15;
      }

      if (slots.priority.includes('multi-freq') && item.tags.includes('multi-freq')) {
        score += 22;
      }

      if (slots.priority.includes('miniature')) {
        if (['1612', '2012', '2016', '2520', '9775'].includes(item.dimCode)) score += 14;
      }

      // Vertical alignment bonus
      if (slots.vertical && item.tags.includes(slots.vertical)) score += 8;

      // Competitor cross-reference preferred Mercury series boost
      if (slots.competitorCross && Array.isArray(slots.competitorCross.preferredMercurySeries)) {
        const prefIdx = slots.competitorCross.preferredMercurySeries.indexOf(item.series);
        if (prefIdx !== -1) {
          score += Math.max(10, 22 - prefIdx * 3);
          reasons.unshift(T.whyCross(slots.competitorCross.vendorName, slots.competitorCross.competitorSeries));
        }
      }

      // OCXO specifics
      if (item.category === 'OCXO') {
        if (item.series.startsWith('OC51')) reasons.push(T.whyOcxoMini);
        else if (item.series.startsWith('OC13') || item.series.startsWith('OC12')) reasons.push(T.whyOcxoPrec);
        if (slots.stabilityPpb && item.stability) {
          const pm = item.stability.match(/(\d+)\s*ppb/i);
          if (pm && parseFloat(pm[1]) <= slots.stabilityPpb) score += 15;
        }
      }

      // Default gentle preference for clean mainstream SMD / newer flagship series
      if (!slots.mountType && item.mountType === 'SMD') score += 4;
      if (!slots.priority.length && item.costTier === 1) score += 6;
      if (item.series === 'MER32T') score += 5; // Newer 0.8 uA wide-voltage 1.8~5.0V D-TCXO flagship
      if (item.series === 'HM53_D' || item.series === 'HM32_D' || item.series === 'HM22_D' || item.series === 'HM572_D') score += 3;

      results.push({
        item,
        rawScore: score,
        score: Math.min(99, Math.max(10, Math.round(score))),
        reasons: reasons.slice(0, 4)
      });
    }

    results.sort((a, b) => b.rawScore - a.rawScore || a.item.costTier - b.item.costTier);
    // Display relative match % cleanly when raw scores exceed 99
    if (results.length && results[0].rawScore > 99) {
      const topRaw = results[0].rawScore;
      results.forEach((r, idx) => {
        if (idx === 0) r.score = 99;
        else r.score = Math.max(60, Math.min(98, Math.round(99 - (topRaw - r.rawScore) * 0.7)));
      });
    }
    return results;
  }

  // ==================== EXACT VERIFIED MPN BUILDER ====================
  function voltageToCode(v, isTcxo) {
    const s = String(v || '3.3').trim();
    if (s === '1.0') return '10';
    if (s === '1.2') return '12';
    if (s === '1.8') return '18';
    if (s === '2.5') return '25';
    if (s === '2.8') return '28';
    if (s === '3.0') return '3';
    if (s === '3.3') return isTcxo ? '33' : '3';
    if (s === '5.0') return '5';
    if (s === '1.2~3.3') return '12V3';
    if (s === '1.8~3.3') return '18V3';
    if (s === '2.5~3.3') return '25V3';
    if (s === '1.8~5.0') return '18V5';
    return isTcxo ? '33' : '3';
  }

  function pickOscStabCode(slots, item) {
    const maxT = slots.maxTempC || (item.maxTempC === 125 ? 125 : 85);
    const ppm = slots.stabilityPpm || 50;
    if (item.series.startsWith('HY') || (maxT >= 125 && item.maxTempC >= 125)) {
      if (ppm === 50) return 'K50';
      if (ppm === 100) return 'K100';
      return 'K' + Math.round(ppm);
    }
    if (item.series.startsWith('HM')) {
      return maxT >= 105 ? 'H' : 'E';
    }
    if (maxT >= 105 && item.maxTempC >= 105) {
      if (ppm <= 25 && !item.series.includes('JFN')) return 'G';
      if (ppm <= 50) return 'H';
      return 'J';
    }
    if (maxT <= 70) {
      if (ppm === 25) return 'A';
      if (ppm === 50) return 'B';
      if (ppm === 100) return 'C';
      return 'C' + Math.round(ppm);
    }
    // Industrial -40 to +85C
    if (ppm === 25) return 'D';
    if (ppm === 50) return 'E';
    if (ppm === 100) return 'F';
    return 'F' + Math.round(ppm);
  }

  function resolveChosenVoltage(reqV, item) {
    const vs = item.voltages || [];
    if (!vs.length) return '3.3';
    if (reqV && vs.includes(reqV)) return reqV;
    if (reqV) {
      const rm = String(reqV).match(/^([0-9.]+)~([0-9.]+)$/);
      if (rm) {
        const lo = parseFloat(rm[1]);
        const hi = parseFloat(rm[2]);
        // Prefer 3.3V if inside requested wide-supply range, else highest matching discrete rail
        if (vs.includes('3.3') && 3.3 >= lo - 0.01 && 3.3 <= hi + 0.01) return '3.3';
        const matchRail = vs.find(v => {
          const vn = parseFloat(v);
          return !String(v).includes('~') && !isNaN(vn) && vn >= lo - 0.01 && vn <= hi + 0.01;
        });
        if (matchRail) return matchRail;
      } else if (voltageMatchesItem(reqV, item)) {
        // Single requested rail covered by an item wide-supply band (e.g. 1.8~3.3)
        return reqV;
      }
    }
    return vs.includes('3.3') ? '3.3' : vs[0];
  }

  function buildOfficialMPN(item, slots) {
    const fCode = formatFreqCode(slots.freqMHz != null ? slots.freqMHz : (item.freqRangesMHz[0] ? item.freqRangesMHz[0].min : 25));
    const chosenV = resolveChosenVoltage(slots.voltage, item);

    // 1. Quartz Crystal
    if (item.category === 'Quartz Crystal') {
      if (item.frequency.includes('32.768')) {
        const cl = slots.loadCapPf || 12.5;
        const tol = slots.stabilityPpm === 5 ? '-5' : (slots.stabilityPpm === 10 ? '-10' : '');
        return { mpn: `${item.series}-32.768K-${cl}${tol}`, chosenV: 'Passive', stabLabel: `±${slots.stabilityPpm || 20} ppm @ 25°C` };
      }
      const cl = slots.loadCapPf || 18;
      const ppm = slots.stabilityPpm || 20;
      const tCode = (slots.maxTempC && slots.maxTempC >= 125) ? 'L' : ((slots.maxTempC && slots.maxTempC >= 105) ? 'K' : ((slots.maxTempC && slots.maxTempC <= 70) ? 'Y' : 'I'));
      return {
        mpn: `${item.series}-${fCode}-${cl}-${ppm}/${ppm}${tCode}`,
        chosenV: 'Passive',
        stabLabel: `±${ppm} ppm / ±${ppm} ppm (${tCode})`
      };
    }

    // 2. Clock Oscillator
    if (item.category === 'Clock Oscillator') {
      const vCode = voltageToCode(chosenV, false);
      const stabCode = pickOscStabCode(slots, item);
      // SSXO (HM_B / HM_C / HM_D)
      if (item.series.startsWith('HM')) {
        const parts = item.series.split('_');
        const holder = parts[0];
        const grp = parts[1] || 'D';
        const spread = slots.spreadPct || 'C0.5';
        return { mpn: `${vCode}${holder}-${stabCode}T-${fCode}${grp}-${spread}`, chosenV, stabLabel: `${stabCode} / ${spread} Spread` };
      }
      // Differential / 6-pad / 8-pad XO
      if (/\d{3}$/.test(item.series)) {
        return { mpn: `${vCode}${item.series}1-${stabCode}-${fCode}`, chosenV, stabLabel: `${stabCode} (OE Pad #1)` };
      }
      // Standard / AEC-Q / Low-V / kHz CMOS XO
      const oe = slots.oeEnabled === false ? '' : 'T';
      const duty = slots.dutyTight ? '-S' : '';
      return { mpn: `${vCode}${item.series}-${stabCode}${oe}-${fCode}${duty}`, chosenV, stabLabel: `${stabCode}${oe ? ' + OE' : ''}` };
    }

    // 3. VCXO
    if (item.category === 'VCXO') {
      const vCode = voltageToCode(chosenV, false);
      const stabCode = pickOscStabCode(slots, item);
      const pull = slots.pullPpm || 100;
      return { mpn: `${vCode}${item.series}-${stabCode}-${pull}N-${fCode}`, chosenV, stabLabel: `${stabCode} / ±${pull}ppm min pull` };
    }

    // 4. TCXO / VCTCXO
    if (item.category === 'TCXO/VCTCXO') {
      const vCode = voltageToCode(chosenV, true);
      const isAB = item.series.endsWith('-AB');
      const rawSer = item.series.replace(/^\(V\)/, '').replace(/-AB$/, '');
      const prefix = (slots.vcxoMode && item.series.startsWith('(V)')) ? 'V' : '';
      const ppm = slots.stabilityPpm || (item.series.startsWith('ME') ? 5.0 : (item.series.includes('MJF') ? 1.5 : 1.0));
      const tempStr = (slots.maxTempC && slots.maxTempC <= 70) ? '-20+70' : '-40+85';
      return {
        mpn: `${prefix}${rawSer}${vCode}-${fCode}-${Number(ppm).toFixed(1)}/${tempStr}${isAB ? '-AB' : ''}`,
        chosenV,
        stabLabel: `±${Number(ppm).toFixed(1)} ppm (${tempStr}°C)`
      };
    }

    // 5. OCXO
    if (item.category === 'OCXO') {
      const vCode = voltageToCode(chosenV, false);
      const ppbMatch = (item.stability || '').match(/(\d+)\s*ppb/i);
      const ppb = slots.stabilityPpb || (ppbMatch ? parseInt(ppbMatch[1], 10) : 10);
      const tempStr = (slots.maxTempC && slots.maxTempC <= 70) ? '-20+70' : '-40+85';
      return { mpn: `${item.series}${vCode}-${fCode}-${ppb}/${tempStr}`, chosenV, stabLabel: `±${ppb} ppb (${tempStr}°C)` };
    }

    // 6. Crystal Filter (MCF)
    if (item.category === 'Crystal Filter') {
      const fNum = slots.freqMHz || (item.series === '49T' ? 10.7 : 21.4);
      const fShort = Math.abs(fNum - 10.7) < 0.2 ? '10' : (Math.abs(fNum - 21.4) < 0.2 ? '21' : String(Math.round(fNum)));
      if (item.series === 'MQ') return { mpn: `${fShort}MQ15B`, chosenV: 'Passive', stabLabel: '4-Pole, ±7.5 kHz BW' };
      return { mpn: `${fShort}M15A${item.series}`, chosenV: 'Passive', stabLabel: '2-Pole, ±7.5 kHz BW' };
    }

    return { mpn: item.series, chosenV, stabLabel: item.stability };
  }

  // ==================== MULTI-TURN CLARIFICATION PLANNER ====================
  function summarizeSlots(slots, lang) {
    const bits = [];
    if (slots.freqDisplay) bits.push(slots.freqDisplay);
    if (slots.category) bits.push(slots.category);
    if (slots.dimDisplay) bits.push(slots.dimDisplay);
    if (slots.output) bits.push(slots.output);
    if (slots.voltage) bits.push(`+${slots.voltage}V`);
    if (slots.maxTempC) bits.push(`up to +${slots.maxTempC}°C`);
    if (slots.stabilityPpm) bits.push(`±${slots.stabilityPpm} ppm`);
    if (slots.stabilityPpb) bits.push(`±${slots.stabilityPpb} ppb`);
    if (slots.vertical) bits.push(slots.vertical.toUpperCase());
    if (slots.priority.length) bits.push(slots.priority.join(', '));
    if (!bits.length) return lang === 'en' ? 'your project' : '您的需求';
    return bits.join(' · ');
  }

  function planClarification(slots, candidates, lang) {
    const isZh = lang !== 'en';
    const questions = [];
    const quickReplies = [];

    // 1. Missing Category
    if (!slots.category && !slots.askedKeys.includes('category')) {
      questions.push(isZh
        ? '**1. 元件類型 (Product Type):** 需要石英晶體 (Crystal)、時脈振盪器 (XO)、溫補 (TCXO)、壓控 (VCXO) 還是恆溫 (OCXO)?'
        : '**1. Product Type:** Do you need a Clock Oscillator (XO), passive Quartz Crystal, TCXO, VCXO, or OCXO?');
      quickReplies.push(
        { label: isZh ? '時脈振盪器 (XO)' : 'Clock Oscillator (XO)', text: 'Clock Oscillator' },
        { label: isZh ? '石英晶體 (Crystal)' : 'Quartz Crystal', text: 'Quartz Crystal' },
        { label: 'TCXO / VCTCXO', text: 'TCXO' },
        { label: 'VCXO', text: 'VCXO' },
        { label: 'OCXO', text: 'OCXO' }
      );
      return { askKey: 'category', questions, quickReplies };
    }

    // 2. Missing Frequency
    if (slots.freqMHz == null && !slots.askedKeys.includes('freq')) {
      questions.push(isZh
        ? '**目標頻率 (Frequency):** 請問需要哪個頻率？（例如 24MHz、25MHz、32.768kHz、48MHz、100MHz、156.25MHz）'
        : '**Target Frequency:** What output frequency do you need? (e.g., 24 MHz, 25 MHz, 32.768 kHz, 48 MHz, 100 MHz, 156.25 MHz)');
      quickReplies.push(
        { label: '32.768 kHz', text: '32.768kHz' },
        { label: '24 MHz', text: '24MHz' },
        { label: '25 MHz', text: '25MHz' },
        { label: '48 MHz', text: '48MHz' },
        { label: '100 MHz', text: '100MHz' },
        { label: '156.25 MHz', text: '156.25MHz' }
      );
      return { askKey: 'freq', questions, quickReplies };
    }

    const isPassive = slots.category === 'Quartz Crystal' || slots.category === 'Crystal Filter';

    // 3. Batch critical remaining specs cleanly in ONE smart turn (never tedious 1-by-1!)
    const missing = [];
    if (!isPassive && !slots.voltage && !slots.askedKeys.includes('voltage')) {
      // Collect actual supported voltages from top candidates
      const vSet = new Set();
      candidates.slice(0, 6).forEach(c => c.item.voltages.forEach(v => vSet.add(v)));
      const vArr = Array.from(vSet).slice(0, 5);
      missing.push('voltage');
      questions.push(isZh
        ? `**工作電壓 (VDD):** 候選型號支援 ${vArr.map(v => v + 'V').join(' / ')}，請問您的系統電源是？`
        : `**Supply Voltage (VDD):** Compatible series support ${vArr.map(v => v + 'V').join(' / ')} — which voltage does your board use?`);
    }

    if (!slots.maxTempC && !slots.stabilityPpm && !slots.stabilityPpb && !slots.askedKeys.includes('tempStab')) {
      missing.push('tempStab');
      if (slots.category === 'OCXO') {
        questions.push(isZh
          ? '**穩定度等級:** 需要 ±5 ppb / ±10 ppb（守時級）還是 ±20 ppb 微型 SMD（OC51）？'
          : '**Stability Grade:** Do you need ±5–10 ppb holdover precision or compact ±20 ppb mini SMD (`OC51`)?');
      } else if (slots.category === 'TCXO/VCTCXO') {
        questions.push(isZh
          ? '**穩定度與溫度:** 建議工業級 -40~+85°C ±1.0ppm、±2.5ppm 還是 ±5.0ppm？'
          : '**Stability & Temp:** Do you need ±1.0 ppm, ±2.5 ppm, or ±5.0 ppm over -40°C to +85°C?');
      } else {
        questions.push(isZh
          ? '**溫度與頻率穩定度:** 工業級 -40~+85°C (±50ppm / ±25ppm)、商規 -20~+70°C，還是車規 -40~+125°C？'
          : '**Operating Temp & Stability:** Industrial -40~+85°C (±50ppm or ±25ppm), Commercial -20~+70°C, or Automotive -40~+125°C?');
      }
    }

    // If low-cost XO has both Volume Standard (H53) and Quick-Turn Programmable (HTF53)
    const hasVol = candidates.some(c => c.item.tags.includes('volume-standard'));
    const hasQT = candidates.some(c => c.item.tags.includes('quick-turn'));
    if (!slots.competitorCross && !slots.volumeMode && hasVol && hasQT && !slots.askedKeys.includes('volumeMode')) {
      missing.push('volumeMode');
      questions.push(isZh
        ? '**採購情境 (Volume vs. Lead Time):** 偏好 **最低量產單價**（如 `H` 標準系列）還是 **快速打樣/短交期**（如 `HTF` 可程式系列）？'
        : '**Production Priority:** Do you prefer **lowest mass-production unit cost** (standard `H` series) or **fast quick-turn prototyping** (programmable `HTF` series)?');
    }

    if (slots.category === 'Quartz Crystal' && !slots.loadCapPf && !slots.askedKeys.includes('cl')) {
      missing.push('cl');
      questions.push(isZh
        ? '**負載電容 (Load Capacitance, CL):** 常見為 8pF、12pF、16pF、18pF 或 20pF（32.768kHz 為 7/9/12.5pF）。'
        : '**Load Capacitance (CL):** Typical values are 8 pF, 12 pF, 16 pF, 18 pF, or 20 pF (7 / 9 / 12.5 pF for 32.768 kHz).');
    }

    if (!missing.length) return null;

    // Build 1-click combined quick-reply bundles tailored to the user's exact scenario!
    if (slots.category === 'Clock Oscillator') {
      if (slots.priority.includes('low-cost')) {
        quickReplies.push(
          { label: isZh ? '3.3V · -40~+85°C ±50ppm · 最低量產成本' : '3.3V · -40~+85°C ±50ppm · Lowest Volume Cost', text: '3.3V, -40 to +85C, ±50ppm, standard volume CMOS' },
          { label: isZh ? '3.3V · -40~+85°C ±25ppm · 最低量產成本' : '3.3V · -40~+85°C ±25ppm · Lowest Volume Cost', text: '3.3V, -40 to +85C, ±25ppm, standard volume CMOS' },
          { label: isZh ? '3.3V · -40~+85°C ±50ppm · 快速打樣 (Quick-Turn)' : '3.3V · -40~+85°C ±50ppm · Quick-Turn Prototype', text: '3.3V, -40 to +85C, ±50ppm, quick-turn prototype CMOS' },
          { label: isZh ? '1.8V · -40~+85°C ±50ppm · CMOS' : '1.8V · -40~+85°C ±50ppm · CMOS', text: '1.8V, -40 to +85C, ±50ppm, standard volume CMOS' }
        );
      } else if (slots.priority.includes('aec-q') || slots.vertical === 'automotive') {
        quickReplies.push(
          { label: '3.3V · -40~+125°C ±50ppm (AEC-Q)', text: '3.3V, -40 to +125C, ±50ppm, AEC-Q' },
          { label: '1.8V · -40~+125°C ±50ppm (AEC-Q)', text: '1.8V, -40 to +125C, ±50ppm, AEC-Q' }
        );
      } else if (slots.priority.includes('emi-reduction')) {
        quickReplies.push(
          { label: '3.3V · -40~+85°C · Center ±0.5% (C0.5)', text: '3.3V, -40 to +85C, C0.5' },
          { label: '1.8~3.3V · -40~+105°C · Center ±1.0% (C1.0)', text: '1.8~3.3V, -40 to +105C, C1.0' }
        );
      } else {
        quickReplies.push(
          { label: '3.3V · -40~+85°C ±25ppm', text: '3.3V, -40 to +85C, ±25ppm' },
          { label: '3.3V · -40~+105°C ±50ppm', text: '3.3V, -40 to +105C, ±50ppm' },
          { label: '2.5V · -40~+85°C ±25ppm', text: '2.5V, -40 to +85C, ±25ppm' },
          { label: '1.8V · -40~+85°C ±50ppm', text: '1.8V, -40 to +85C, ±50ppm' }
        );
      }
    } else if (slots.category === 'Quartz Crystal') {
      quickReplies.push(
        { label: '18 pF · ±20ppm · -40~+85°C', text: '18pF, ±20ppm, -40 to +85C' },
        { label: '12 pF · ±10ppm · -40~+85°C', text: '12pF, ±10ppm, -40 to +85C' },
        { label: '12.5 pF · ±20ppm (32.768kHz)', text: '12.5pF, ±20ppm' }
      );
    } else if (slots.category === 'TCXO/VCTCXO') {
      quickReplies.push(
        { label: '3.3V · ±1.0ppm · -40~+85°C', text: '3.3V, ±1.0ppm, -40 to +85C' },
        { label: '1.8V · ±1.5ppm · -40~+85°C', text: '1.8V, ±1.5ppm, -40 to +85C' },
        { label: '3.3V · ±5.0ppm · 32.768kHz D-TCXO', text: '3.3V, ±5.0ppm, -40 to +85C' }
      );
    } else if (slots.category === 'OCXO') {
      quickReplies.push(
        { label: '3.3V · ±20ppb · Mini SMD (9.7×7.5)', text: '3.3V, ±20ppb, 9.7x7.5, -40 to +85C' },
        { label: '5.0V · ±5ppb · Ultra-Stable DIP', text: '5.0V, ±5ppb, -40 to +85C' }
      );
    } else {
      quickReplies.push(
        { label: '3.3V · -40~+85°C ±25ppm', text: '3.3V, -40 to +85C, ±25ppm' },
        { label: '2.5V · -40~+85°C ±50ppm', text: '2.5V, -40 to +85C, ±50ppm' }
      );
    }

    return { askKey: missing.join('+'), missingKeys: missing, questions, quickReplies };
  }

  // ==================== CONVERSATION TURN PROCESSOR ====================
  function createSession(preferredLang) {
    return {
      lang: preferredLang || 'auto',
      lastLang: (preferredLang && preferredLang !== 'auto') ? preferredLang : 'en',
      slots: createEmptySlots(),
      turnCount: 0,
      history: []
    };
  }

  function processTurn(session, userText, options = {}) {
    const forceRecommend = !!options.forceRecommend;
    const prevLang = session.lastLang || (session.slots && session.slots._lang) || 'en';
    const detected = detectLanguage(userText, session.lang === 'auto' ? prevLang : session.lang);
    const lang = session.lang === 'auto' ? detected : session.lang;
    session.lastLang = lang;
    const T = tr(lang);

    // Handle reset commands
    if (/^(reset|clear|start over|new search|重新開始|重新开始|清空)$/i.test(String(userText || '').trim())) {
      session.slots = createEmptySlots();
      session.turnCount = 0;
      return { type: 'reset', lang, message: T.resetMsg, slots: session.slots, recommendations: [], quickReplies: [] };
    }

    // Handle empty / punctuation-only / noise input gracefully when no slots captured yet
    const strippedNoise = String(userText || '').replace(/<[^>]*>/g, ' ').replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, '');
    if (!forceRecommend && !strippedNoise && !session.slots.category && session.slots.freqMHz == null) {
      return {
        type: 'clarify',
        lang,
        message: T.invalidPrompt,
        extractedNow: [],
        candidateCount: CATALOG.length,
        quickReplies: [
          { label: '48MHz 5032 Low-Cost XO', text: 'I am seeking solution for 48MHz XO, with 5.0x3.2mm size, ideally low cost' },
          { label: 'Cross TXC 7C-48.000MBB-T', text: 'Cross TXC 7C-48.000MBB-T' },
          { label: 'Cross SiT8008 48MHz', text: 'Cross SiT8008BI-73-33E-48.000000' }
        ],
        showSkipButton: false,
        slots: session.slots,
        recommendations: []
      };
    }

    // 0. Mercury (MEC) Part-Number Decoder & Spec Advisor (Official & Internal ERP P/Ns)
    if (!forceRecommend && PN_DECODER && typeof PN_DECODER.decodeFromText === 'function') {
      const isComp = COMP_DB && typeof COMP_DB.decodeCompetitorPN === 'function' && COMP_DB.decodeCompetitorPN(userText);
      if (!isComp) {
        const mec = PN_DECODER.decodeFromText(userText);
        if (mec) {
          // Populate session slots from decoded MEC part so follow-up tweaks & RFQ work seamlessly
          const newSlots = createEmptySlots();
          newSlots._lang = lang;
          if (mec.item) {
            newSlots.category = mec.item.category;
            if (mec.item.dimCode) {
              newSlots.dimCode = mec.item.dimCode;
              newSlots.dimDisplay = mec.item.dimensions;
              newSlots.mountType = mec.item.mountType;
            }
            if (mec.item.output) newSlots.output = mec.item.output;
          }
          if (mec.fields && mec.fields.freqMHz != null) {
            newSlots.freqMHz = mec.fields.freqMHz;
            newSlots.freqDisplay = formatFreqDisplay(mec.fields.freqMHz);
          }
          const vMatch = String((mec.fields && mec.fields.voltage) || '').match(/(\d\.\d(?:~\d\.\d)?)/);
          if (vMatch) newSlots.voltage = vMatch[1];
          session.slots = newSlots;
          session.turnCount += 1;

          const msg = mec.mode === 'fuzzy'
            ? T.mecDecodeFuzzy(mec.rawToken, mec.fields.series, mec.confidence)
            : (mec.mode === 'series' ? T.mecDecodeSeries(mec.fields.series) : T.mecDecodeExact(mec.rawToken, mec.fields.series));

          const recs = mec.item ? [{
            rank: 1,
            score: mec.confidence,
            item: mec.item,
            mpn: mec.officialMPN,
            chosenVoltage: newSlots.voltage || (mec.item.voltages[0] || 'Passive'),
            stabLabel: mec.fields.stability,
            reasons: mec.learningNotes
          }] : [];

          const isZh = lang !== 'en';
          const qrs = [];
          if (mec.related && mec.related.upgrades && mec.related.upgrades.length) {
            mec.related.upgrades.slice(0, 2).forEach(u => {
              qrs.push({ label: (isZh ? '比較同封裝升級：' : 'Compare Upgrade: ') + u.series, text: 'Explain ' + u.series });
            });
          }
          if (mec.item && mec.item.category === 'Clock Oscillator' && !mec.item.series.startsWith('HY')) {
            qrs.push({ label: isZh ? '升級車規 -40~+125°C' : 'Upgrade to Automotive -40~+125°C', text: 'automotive -40 to +125C' });
          }
          qrs.push({ label: isZh ? '開始新選型' : 'Start New Search', text: 'reset' });

          return {
            type: 'decode_mec',
            lang,
            message: msg,
            extractedNow: [`MEC P/N: ${mec.rawToken}`],
            candidateCount: recs.length,
            slots: session.slots,
            mecDecode: mec,
            recommendations: recs,
            quickReplies: qrs
          };
        }
      }
    }

    // Extract & merge slots
    const { slots, extractedNow } = extractSlotsFromText(userText, session.slots);
    slots._lang = lang;
    session.slots = slots;
    session.turnCount += 1;

    // Guard against impossible / out-of-range frequency inputs (<=0 or >10000 MHz)
    if (slots.freqMHz != null && (slots.freqMHz <= 0 || slots.freqMHz > 10000)) {
      const fallbackCands = scoreCatalog({ ...slots, freqMHz: null }, true).slice(0, 3);
      return {
        type: 'fallback',
        lang,
        message: T.noMatch(summarizeSlots(slots, lang)),
        extractedNow,
        candidateCount: 0,
        slots: session.slots,
        competitorCross: slots.competitorCross || null,
        recommendations: fallbackCands.map((c, idx) => {
          const built = buildOfficialMPN(c.item, { ...slots, freqMHz: null });
          return { rank: idx + 1, score: c.score, item: c.item, mpn: built.mpn, chosenVoltage: built.chosenV, stabLabel: built.stabLabel, reasons: c.reasons };
        }),
        quickReplies: [{ label: lang === 'en' ? 'Start New Search' : '開始新選型', text: 'reset' }]
      };
    }

    // Score catalog
    let candidates = scoreCatalog(slots, false);
    let relaxed = false;
    if (!candidates.length) {
      candidates = scoreCatalog(slots, true);
      relaxed = true;
    }

    const summary = summarizeSlots(slots, lang);

    // Decide: Clarify first vs. Deliver Final Recommendations
    let plan = null;
    if (!forceRecommend && candidates.length > 0 && !relaxed) {
      plan = planClarification(slots, candidates, lang);
    }

    if (plan && plan.questions.length > 0) {
      // Mark asked keys so we never ask the same thing twice
      if (plan.missingKeys) plan.missingKeys.forEach(k => addUnique(session.slots.askedKeys, k));
      else if (plan.askKey) addUnique(session.slots.askedKeys, plan.askKey);

      const previewTop = candidates.slice(0, 3).map(c => c.item.series);
      const intro = slots.competitorCross
        ? T.crossClarifyIntro(slots.competitorCross.vendorName, slots.competitorCross.matchedPN, candidates.length)
        : T.clarifyIntro(candidates.length, summary);
      const msg = intro + '\n\n' + plan.questions.map(q => '• ' + q).join('\n');
      return {
        type: 'clarify',
        lang,
        message: msg,
        extractedNow,
        candidateCount: candidates.length,
        previewSeries: previewTop,
        quickReplies: plan.quickReplies,
        showSkipButton: true,
        skipLabel: T.skipBtn,
        slots: session.slots,
        competitorCross: slots.competitorCross || null,
        recommendations: []
      };
    }

    // Build Top 1-3 Recommendations with exact constructed MPNs
    const topN = candidates.slice(0, 3).map((c, idx) => {
      const built = buildOfficialMPN(c.item, slots);
      return {
        rank: idx + 1,
        score: c.score,
        item: c.item,
        mpn: built.mpn,
        chosenVoltage: built.chosenV,
        stabLabel: built.stabLabel,
        reasons: c.reasons
      };
    });

    const unkNote = (!slots.competitorCross && slots.unknownCompetitor && T.unknownCompNote)
      ? '\n\n' + T.unknownCompNote(slots.unknownCompetitor)
      : '';
    const msg = (relaxed
      ? T.noMatch(summary)
      : (slots.competitorCross
        ? T.crossRecIntro(slots.competitorCross.vendorName, slots.competitorCross.matchedPN, candidates.length)
        : T.recIntro(candidates.length, summary))) + unkNote;

    return {
      type: relaxed ? 'fallback' : 'recommend',
      lang,
      message: msg,
      extractedNow,
      candidateCount: candidates.length,
      slots: session.slots,
      competitorCross: slots.competitorCross || null,
      recommendations: topN,
      quickReplies: buildPostRecQuickReplies(slots, lang)
    };
  }

  function buildPostRecQuickReplies(slots, lang) {
    const isZh = lang !== 'en';
    const out = [];
    if (slots.voltage !== '1.8' && slots.category !== 'Quartz Crystal') {
      out.push({ label: isZh ? '改看 1.8V 版本' : 'Switch to 1.8V', text: '1.8V' });
    }
    if (slots.maxTempC !== 125 && slots.category === 'Clock Oscillator') {
      out.push({ label: isZh ? '升級車規 -40~+125°C' : 'Upgrade to Automotive -40~+125°C', text: 'automotive -40 to +125C' });
    }
    if (!slots.priority.includes('emi-reduction') && slots.category === 'Clock Oscillator') {
      out.push({ label: isZh ? '改用降 EMI 展頻 (SSXO)' : 'Need EMI Reduction (SSXO)', text: 'EMI reduction SSXO' });
    }
    out.push({ label: isZh ? '開始新選型' : 'Start New Search', text: 'reset' });
    return out;
  }

  // ==================== OPTIONAL GROUNDED LLM ADAPTER (STAGE 1 & STAGE 2) ====================
  // Strictly grounded: LLM can extract subtle human intent OR rewrite conversational advice,
  // but NEVER invents Mercury part numbers (MPNs always come from buildOfficialMPN above).
  async function enhanceWithLLM(userText, deterministicResult, config) {
    if (!config || !config.enabled || !config.endpoint) return deterministicResult;
    try {
      const groundedContext = {
        userQuery: userText,
        detectedLanguage: deterministicResult.lang,
        capturedSpecs: deterministicResult.slots,
        mode: deterministicResult.type,
        verifiedRecommendations: (deterministicResult.recommendations || []).map(r => ({
          rank: r.rank,
          series: r.item.series,
          category: r.item.category,
          exactOrderableMPN: r.mpn,
          dimensions: r.item.dimensions,
          frequencyRange: r.item.frequency,
          output: r.item.output,
          voltages: r.item.voltage,
          features: r.item.features,
          pdfUrl: r.item.pdfUrl
        }))
      };

      const systemPrompt =
        'You are a senior Field Application Engineer (FAE) for Mercury Electronic Industrial Co., Ltd. (mercury-crystal.com). ' +
        'Reply concisely in the user language (' + deterministicResult.lang + '). ' +
        'CRITICAL GROUNDING RULE: You may ONLY reference the exact series names, specs, and exactOrderableMPN values provided in the JSON context below. ' +
        'NEVER invent or modify a Mercury part number. Explain practical engineering trade-offs (cost vs. lead time vs. jitter/temp) in 2-4 crisp bullet points.';

      let aiText = null;
      if (config.provider === 'gemini') {
        const url = config.apiKey
          ? `${config.endpoint}${config.endpoint.includes('?') ? '&' : '?'}key=${encodeURIComponent(config.apiKey)}`
          : config.endpoint;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: systemPrompt + '\n\nCONTEXT:\n' + JSON.stringify(groundedContext) }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 450 }
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          aiText = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0].text;
        }
      } else {
        // OpenAI-compatible / Stage 2 Backend Proxy
        const headers = { 'Content-Type': 'application/json' };
        if (config.apiKey) headers['Authorization'] = 'Bearer ' + config.apiKey;
        const resp = await fetch(config.endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: config.model || 'gpt-4o-mini',
            temperature: 0.2,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: JSON.stringify(groundedContext) }
            ]
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          aiText = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        }
      }

      if (aiText) {
        return { ...deterministicResult, message: aiText.trim(), llmEnhanced: true };
      }
    } catch (err) {
      // Graceful fallback to 100% deterministic FAE response
      return { ...deterministicResult, llmFallbackError: err.message };
    }
    return deterministicResult;
  }

  // ==================== PUBLIC API ====================
  return {
    CATALOG,
    COMP_DB,
    PN_DECODER,
    I18N,
    createSession,
    createEmptySlots,
    detectLanguage,
    extractSlotsFromText,
    scoreCatalog,
    buildOfficialMPN,
    processTurn,
    enhanceWithLLM,
    summarizeSlots
  };
}));
