# Mercury Crystal AI FAE Chatbot — Adversarial QA & Timing-FAE Audit Findings

- **Audit Date:** 2026-12-03
- **Audited Bundle (`c:\Users\MEC-User\Documents\Data\Analysis\chatbot\`):**
  - `mercury_catalog.js` (286 official series, verified UTF-8, 0 bad PDF URLs, 8 duplicate series names)
  - `mercury_competitor_db.js` (3 vendors: NDK, SiTime, TXC — 51 verified series, clean UTF-8, 100% of `preferredMercurySeries` exist in `mercury_catalog.js`)
  - `mercury_competitor_cross.js` (533 lines)
  - `mercury_fae_engine.js` (1,151 lines)
  - `mercury_chatbot.html` (1,202 lines)
  - `mercury_chat_widget.js` (236 lines)
- **Test Suite Audited:** `QA_Test/qa_test_cases.json` (20 cases: `TC01`–`TC20`) + 25 extra adversarial/extreme stress cases (`ADV01`–`ADV25`) + full 51-series competitor sweep + full 286-series catalog audit.

---

## Executive Summary

| Audit Dimension | Result | Critical Highlights |
| :--- | :---: | :--- |
| **20-Case QA Suite (`TC01`–`TC20`)** | **17 / 20 PASS (3 FAIL)** | **FAILS:** `TC08` (MPN mismatch `3H53-BT-48.000` vs `ET`), `TC10` (mid-chat language amnesia flips `zh-TW` → `en`), `TC12` (MPN mismatch `3HDEK5761-E` vs `D`). Also `TC18` technically passes assertions but recommends a **12.8×12.8 mm DIP-8 Thru-Hole can (`H8`)** for *"IoT board, cheap and small"*! |
| **Catalog ↔ Competitor DB Integrity** | **51 / 51 Series Exist** | 100% of `preferredMercurySeries` in `mercury_competitor_db.js` exist in `mercury_catalog.js`; 0 broken PDF URLs; **8 duplicate series names** (`HCRK226/326/536/576` ×3, `(V)M572T` ×2, `MQ/U1/U5` ×2) break `rebuildCardMPN`. |
| **Competitor Cross-Reference Accuracy** | **4 Real Bugs Found** | `NDK NZ2016SH` generates **hallucinated invalid MPN `3H21-K50T-25.000`** (+125°C code on +85°C `H21`!); `SiT8008` wide-voltage `XX`/`YY` fails exact match → `fallback`; `SiT8924AE` decodes `E` as `105°C` instead of `125°C`; `SiT9501AI-2E3` decodes `7050` (invalid for SiT9501). |
| **Adversarial & Extreme Stress Cases** | **6+ Breakages Found** | `null <= 70` Quartz Crystal MPN bug (`Y` instead of `I`), negative freq `-25MHz` bypasses `<=0` guard, scientific notation `1.5625e2 MHz` parses as `2 MHz`, full-width Unicode `４８MHz ５０３２` completely ignored, dual voltage `1.8V or 3.3V` silently drops `1.8V`, internal Mercury ERP P/Ns unrecognized. |
| **UI & Security Audit** | **4 UI/Sec Issues** | `mercury_chat_widget.js` `esc()` omits `'`; `rebuildCardMPN` corrupts `1.8V HCRK326` → `3.3V`; `tw-s` dropdown lacks `selected` on 105°C/125°C options & shows forbidden `G` for JFN; Widget RFQ reads Studio `session.slots`; inline `onclick`/`onchange` & unvalidated `pdfUrl` `href`. |

---

## 1. 20-Case QA Suite (`TC01`–`TC20`) Verification Matrix

Every turn was faithfully traced against the **current** `mercury_fae_engine.js` (1,151 lines) and `mercury_competitor_cross.js` (533 lines) using PowerShell verification scripts (`scratch/audit_current.ps1`).

| ID | Category | T1 Type | Final Type | Lang | Top #1 Series | Top #1 MPN | Top 3 Series | Status | Notes / Root Cause |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :---: | :--- |
| **TC01** | Frequent | `clarify` | `recommend` | `en` | `H53` | `3H53-ET-48.000` | `H53, HTF53, HM53_D` | **PASS** | Exact volume match |
| **TC02** | Frequent | `clarify` | `recommend` | `en` | `HTF53` | `3HTF53-ET-48.000` | `HTF53, H53, HCTQF536` | **PASS** | Exact quick-turn match |
| **TC03** | Frequent | `recommend` | `recommend` | `zh-TW` | `H53` | `3H53-ET-48.000` | `H53, HTF53, HM53_D` | **PASS** | 1-turn Traditional Chinese complete |
| **TC04** | Frequent | `recommend` | `recommend` | `en` | `HDEK326` | `3HDEK3261-H-156.250` | `HDEK326, HDJFN328` | **PASS** | Flagship 98 fs LVDS +105°C |
| **TC05** | Frequent | `recommend` | `recommend` | `en` | `HY32` | `3HY32-K50T-25.000` | `HY32` | **PASS** | Car-Grade AEC-Q +125°C |
| **TC06** | Frequent | `recommend` | `recommend` | `en` | `MER32T` | `MER32T33-32.768K-5.0/-40+85` | `MER32T, ME32T` | **PASS** | 0.8 µA D-TCXO |
| **TC07** | Frequent | `recommend` | `recommend` | `en` | `X32` | `X32-26.000-16-20/20I` | `X32` | **PASS** | Passive 3225 crystal |
| **TC08** | Cross | `recommend` | `recommend` | `en` | `H53` | **`3H53-BT-48.000`** | `H53, HTF53, HJN53` | **FAIL** | Expected `3H53-ET-48.000`. Upgraded `mercury_competitor_cross.js:256` accurately decodes TXC `BB` = `-10~+70°C ±50ppm` (`B`), whereas `BE` = `-40~+85°C ±50ppm` (`E`). Sync `TC08` (and `mercury_chatbot.html:414` demo button) to `7C-48.000MBE-T` OR update `TC08` expected MPN to `3H53-BT-48.000`. |
| **TC09** | Cross | `recommend` | `recommend` | `en` | `H21` | `3H21-ET-48.000` | `H21, HTF21` | **PASS** | SiT8008 2016 MEMS → Quartz + caveats |
| **TC10** | Cross | `clarify` | `recommend` | **`en`** | `X32` | `X32-25.000-18-20/20I` | `X32` | **FAIL** | **REAL ENGINE BUG (`P0-2`)!** Expected `zh-TW`, got `en`. Turn 2 (`"18pF, ±20ppm, -40 to +85C"` — the exact quick-reply text!) has no CJK chars, so `processTurn` resets fallback to `'en'` instead of preserving `session.lastLang`. |
| **TC11** | Cross | `recommend` | `recommend` | `en` | `HDEK326` | `3HDEK3261-H-156.250` | `HDEK326, HDJFN328` | **PASS** | NDK NP3225SB LVDS +105°C |
| **TC12** | Cross | `recommend` | `recommend` | `en` | `HDEK576` | **`3HDEK5761-E-156.250`** | `HDEK576, HDJFN578, HDK576` | **FAIL** | Expected `3HDEK5761-D-156.250`. Upgraded `mercury_competitor_cross.js:257` accurately decodes TXC `BE` = `3.3V ±50ppm -40~+85°C` (`E`; TXC `BD` is ±25ppm `D`). Update `TC12` expected MPN to `3HDEK5761-E-156.250` (or input to `BF-156.250MBD-T`). |
| **TC13** | Extreme | `clarify` | `clarify` | `en` | *(none)* | *(none)* | *(none)* | **PASS** | Rejects punctuation noise cleanly |
| **TC14** | Security | `recommend` | `recommend` | `en` | `H53` | `3H53-ET-48.000` | `H53, HTF53, HM53_D` | **PASS** | Strips `<script>` & `<img>` before NLU |
| **TC15** | Extreme | `fallback` | `fallback` | `en` | `HTF32` | `3HTF32-ET-1.000` | `HTF32, HTF22, HTF21` | **PASS** | Catches `999999 MHz > 10000` (minor P2: `HTF21` 2016 should outrank `HTF32` 3225 for `1612` fallback) |
| **TC16** | Stateful | `clarify` | `recommend` | `en` | `HY53` | `18HY53-K50T-48.000` | `HY53` | **PASS** | 5-turn pivot Volume → SSXO → Auto +125°C → 1.8V |
| **TC17** | Regex | `clarify` | `recommend` | `en` | `SWO` | `3SWO-ET-125.000` | `SWO, HTF57, HM572_D` | **PASS** | Neither `125MHz` nor `7050` false-triggers temp; confirms official 7050 CMOS series is **`SWO`** (NOT `H57`) |
| **TC18** | Vague | `clarify` | `recommend` | `en` | **`H8`** | **`3H8-ET-24.000`** | **`H8, SWO, H21`** | **PASS\*** | **\*WARNING (FAE Credibility Bug `P1-2`):** Assertions pass only because `topSeries` wasn't asserted, but `#1` is **`H8` (12.8×12.8 mm DIP-8 Thru-Hole metal can!)** and `#2` is `SWO` (7050) for *"IoT board, cheap and small"*! |
| **TC19** | Bilingual | `recommend` | `recommend` | `zh-TW` | `HM53_D` | `18HM53-HT-24.000D-C1.0` | `HM53_D` | **PASS** | Messy CJK+EN + `5x3.2` + `C1.0` |
| **TC20** | Gap | `recommend` | `recommend` | `en` | `MER32T` | `MER32T33-32.768K-5.0/-40+85` | `MER32T, ME21T, ME32T` | **PASS** | SiT1552 CSP1508 gap flagged honestly |

---

## 2. Prioritized Bug List (Verified Against Exact Source Lines)

### P0 — Critical Bugs (Must Fix Before Demo or Deployment)

#### P0-1: Hallucinated / Non-Existent Mercury MPN (`3H21-K50T-25.000`) on `+125°C` Fallback + Missing `2016 + 125°C` / `>50MHz + 125°C` Gap Triggers
- **Files & Lines:**
  - `chatbot/mercury_fae_engine.js:625-629` (`pickOscStabCode`)
  - `chatbot/mercury_competitor_cross.js:445-480` (`buildCrossResult`)
- **Root Cause:**
  1. In `pickOscStabCode`, line 625 writes:
     ```js
     if (item.series.startsWith('HY') || maxT >= 125) {
       if (ppm === 50) return 'K50';
     ```
     Unlike line 633 (`if (maxT >= 105 && item.maxTempC >= 105)`), line 625 **fails to check `item.maxTempC >= 125`**. Whenever `scoreCatalog` falls back in `relaxMode = true` to an `+85°C`-max series (`H21`, `HTF32`, `SWO`) while `slots.maxTempC === 125`, the MPN builder stamps Car-Grade `K50` onto a non-automotive part!
  2. In `mercury_competitor_cross.js:445-480`, there is no gap trigger for `dimCode === '2016' && maxTempC >= 125` (e.g., `NDK NZ2016SH`, `SiT8924` pkg `7`) or `maxTempC >= 125 && freqMHz > 50` (Mercury `HY` maxes at 50 MHz).
- **Verified Reproduction:**
  - Input: `Cross NDK NZ2016SH-25.000M 3.3V`
  - Actual: `type: 'fallback'`, `gapTriggered: false`, Top #1 = `H21`, MPN = **`3H21-K50T-25.000`** (INVALID MPN — `H21` is max +85°C!).
- **Recommended Fix:**
  - In `mercury_fae_engine.js:625`: change to `if (item.series.startsWith('HY') || (maxT >= 125 && item.maxTempC >= 125))`!
  - In `mercury_competitor_cross.js:445-480`: add explicit gap triggers for:
    - `record.category === 'Clock Oscillator' && !asArray(record.tags).includes('differential') && origDimCode === '2016' && (extracted.maxTempC >= 125 || record.maxTempC >= 125)` → set `gapTriggered = true`, push gap reason (`Mercury HY Car-Grade +125°C starts at 2520 (HY22)`), and relax `out.extractedSpecs.dimCode = null` so `HY22` surfaces cleanly instead of `H21`!
    - `record.category === 'Clock Oscillator' && extracted.maxTempC >= 125 && freqMHz > 50` → set `gapTriggered = true` (`Mercury standard HY catalog covers 1.25–50 MHz; >50 MHz @ +125°C requires factory engineering review`).

---

#### P0-2: Mid-Conversation Language Amnesia in `auto` Mode (Fails `TC10`)
- **File & Lines:** `chatbot/mercury_fae_engine.js:907-911`, `942`
- **Root Cause:**
  ```js
  const detected = detectLanguage(userText, session.lang === 'auto' ? 'en' : session.lang);
  const lang = session.lang === 'auto' ? detected : session.lang;
  ```
  When `session.lang === 'auto'`, `processTurn` always passes `'en'` as fallback instead of remembering the session's previous language (`session.lastLang || session.slots._lang`). Therefore, any Chinese user (`zh-TW` / `zh-CN`) who replies with numeric specs or clicks a quick-reply chip (`"18pF, ±20ppm, -40 to +85C"`, `"3.3V, -40 to +85C, ±25ppm"`, `"24MHz"`, `"1.8V"`) gets abruptly switched into English!
- **Verified Reproduction:** `TC10` Turn 1 (`"幫我找 NDK NX3225GA-25.000M-STD-CRG-2 替代料"` → `zh-TW`) → Turn 2 (`"18pF, ±20ppm, -40 to +85C"` → **`en`**). **TC10 FAILS.**
- **Recommended Fix:**
  ```js
  const fallbackLang = session.lang === 'auto' ? (session.lastLang || session.slots._lang || 'en') : session.lang;
  const detected = detectLanguage(userText, fallbackLang);
  const lang = session.lang === 'auto' ? detected : session.lang;
  session.lastLang = lang;
  ```
  (And clear `session.lastLang = null` on `reset` if desired, or keep user's language on reset.)

---

#### P0-3: JavaScript `null <= 70 === true` Corrupts Quartz Crystal MPNs to Commercial Grade `Y`
- **File & Line:** `chatbot/mercury_fae_engine.js:666` (`buildOfficialMPN` — Quartz Crystal)
- **Root Cause:**
  ```js
  const tCode = slots.maxTempC >= 125 ? 'L' : (slots.maxTempC >= 105 ? 'K' : (slots.maxTempC <= 70 ? 'Y' : 'I'));
  ```
  Lines 711 (TCXO) and 724 (OCXO) were already patched to `(slots.maxTempC && slots.maxTempC <= 70)`, **but line 666 was missed!** In JavaScript, `null <= 70` coerces `null` to `0`, evaluating to `true`.
- **Verified Reproduction (`ADV18`):**
  - Input: `"Need 26MHz quartz crystal 3225 16pF ±20ppm"` (no temperature specified → `slots.maxTempC === null`)
  - Actual: **`X32-26.000-16-20/20Y`** (Commercial -20~+70°C) instead of default Industrial **`X32-26.000-16-20/20I`** (-40~+85°C)!
- **Recommended Fix:**
  ```js
  const tCode = (slots.maxTempC != null && slots.maxTempC >= 125) ? 'L'
    : ((slots.maxTempC != null && slots.maxTempC >= 105) ? 'K'
    : ((slots.maxTempC != null && slots.maxTempC <= 70) ? 'Y' : 'I'));
  ```

---

#### P0-4: Wide-Voltage Codes (`XX` = `2.5~3.3V`, `YY` = `1.8~3.3V`) Break `voltageMatchesItem` → False `fallback`
- **Files & Lines:**
  - `chatbot/mercury_fae_engine.js:425-439` (`voltageMatchesItem`)
  - `chatbot/mercury_competitor_cross.js:182`
- **Root Cause:** `SiT8008BI-73-XXE-48.000000` (`XX` → `'2.5~3.3'`) and `SiT8008BI-73-YYE-48.000000` (`YY` → `'1.8~3.3'`) pass a range string to `voltageMatchesItem`. Standard Mercury XOs (`H21`, `H22`, `H32`, `H53`, `HTF21`–`57`) list individual fixed rails `['1.8', '2.5', '3.3']`, NOT `'1.8~3.3'` or `'2.5~3.3'`. Neither `item.voltages.includes('2.5~3.3')` nor the band regex matches, returning **0 exact candidates** and forcing `fallback` ("I didn't find an exact catalog match...") on SiTime's #1 most common ordering code!
- **Verified Reproduction (`ADV16`):**
  - Input: `Cross SiT8008BI-73-XXE-48.000000` → **`fallback`** (`Cands = 0` strict → 154 relaxed).
  - Input: `Cross SiT8008BI-73-YYE-48.000000` → **`fallback`** (`Cands = 0` strict → 154 relaxed).
- **Recommended Fix:**
  1. In `voltageMatchesItem(voltage, item)`: if `voltage` matches `/^([0-9.]+)~([0-9.]+)$/` (`lo~hi`), return `true` if `item.voltages` includes an encompassing band OR contains at least one rail in `[lo, hi]` (e.g., `'3.3'` or `'2.5'` or `'1.8'`).
  2. In `buildOfficialMPN` (`mercury_fae_engine.js:653-655`): only pass a range string like `'1.8~3.3'` into `voltageToCode` if `item.voltages.includes(slots.voltage)` directly (true for `HM53_D`, `MER32T`); otherwise pick a valid discrete rail from `item.voltages` (prefer `'3.3'` if within `[lo, hi]`) so it never emits invalid `18V3H21-...`!

---

#### P0-5: `QA_Test/qa_test_cases.json` (`TC08`, `TC12`) & Studio Demo Button Out of Sync With Upgraded TXC Decoder
- **Files & Lines:**
  - `QA_Test/qa_test_cases.json:143, 151` (`TC08`) & `224, 232` (`TC12`)
  - `chatbot/mercury_chatbot.html:414` (demo button still uses `7C-48.000MBB-T`, whereas line 1125 automated test was updated to `7C-48.000MBE-T`)
  - `chatbot/mercury_competitor_cross.js:253-268`
- **Root Cause:** The upgraded TXC XO decoder (`mercury_competitor_cross.js:255-258`) is now **datasheet-accurate**: `BB` = `3.3V ±50ppm -10~+70°C` (Commercial → Mercury code `B`), `BE` = `3.3V ±50ppm -40~+85°C` (Industrial → Mercury code `E`), `BD` = `3.3V ±25ppm -40~+85°C` (Mercury code `D`). As a result:
  - `TC08` (`Cross TXC 7C-48.000MBB-T`) now outputs `3H53-BT-48.000` (fails `expected: 3H53-ET-48.000`).
  - `TC12` (`Please cross TXC BF-156.250MBE-T`) now outputs `3HDEK5761-E-156.250` (fails `expected: 3HDEK5761-D-156.250`).
- **Recommended Fix:** Keep the accurate TXC decoder in `mercury_competitor_cross.js` and update `TC08` (use `7C-48.000MBE-T` → `3H53-ET-48.000`, or expect `3H53-BT-48.000`), `TC12` (expect `3HDEK5761-E-156.250` or use `BF-156.250MBD-T` → `3HDEK5761-D-156.250`), and `mercury_chatbot.html:414` demo button (`7C-48.000MBE-T`).

---

### P1 — High Priority Bugs

#### P1-1: Duplicate Catalog Series Names Break Live MPN Builder (`1.8V HCRK326` Silently Mutates to `3.3V`)
- **Files & Lines:** `chatbot/mercury_chatbot.html:702-705, 746-754` & `chatbot/mercury_catalog.js` (8 duplicate series names)
- **Root Cause:** `mercury_catalog.js` contains 8 series names with multiple rows (`HCRK226`, `HCRK326`, `HCRK536`, `HCRK576` ×3 each for 20–50MHz 2.5/3.3V, 100–200MHz 2.5/3.3V, 100–160MHz 1.8V; `(V)M572T` ×2 for 32.768kHz vs MHz; `MQ`, `U1`, `U5` ×2 for Quartz Crystal vs Crystal Filter).
  `rebuildCardMPN` (`mercury_chatbot.html:704`) executes:
  ```js
  const item = Engine.CATALOG.find(c => c.series === seriesName);
  ```
  It ALWAYS grabs the **first** duplicate row (`HCRK326` 2.5/3.3V). When a user gets a `1.8V HCRK326` (`18HCRK3261-E-100.000`) and tweaks any dropdown, `voltageMatchesItem('1.8', item1)` returns `false`, silently overwriting the MPN to **`3HCRK3261-E-100.000`** (wrong 3.3V supply!).
- **Recommended Fix:** Store the exact catalog index (`catalogIdx` or match by `series + category + frequency + voltage`) on the card element (`data-cat-idx`), or store a `cardItemMap[cid] = item` reference in `appendBotMessage` and look up `cardItemMap[cardId]` in `rebuildCardMPN`!

#### P1-2: `TC18` ("IoT board, cheap and small") Recommends Huge DIP-8 Thru-Hole Metal Can `H8` (`12.8×12.8 mm`) as #1!
- **File & Lines:** `chatbot/mercury_fae_engine.js:393`, `553-555`, `580`
- **Root Cause:**
  1. Line 393 regex `/miniature|tiny|smallest|compact|超小|微型/` omits **`\bsmall\b|小尺寸|小型|iot`**.
  2. Even when `mountType` is unspecified, `scoreCatalog` gives zero SMD preference over legacy Thru-Hole DIP cans (`H8`, `H14`), and `H8` appears before `H21`/`H22`/`H32` in `mercury_catalog.js`, winning ties by array position!
- **Verified Reproduction (`TC18`):** `"I need a clock chip for my IoT board, cheap and small"` → Top 3 = **`H8` (12.8×12.8 mm DIP-8!), `SWO` (7.0×5.0 mm!), `H21` (2.0×1.6 mm)**.
- **Recommended Fix:**
  1. Update line 393 to `/miniature|tiny|small(?:est|er)?|compact|超小|微型|小尺寸|小型/`.
  2. In `scoreCatalog`, apply a mild default SMD preference (`+4` for `item.mountType === 'SMD'` when `!slots.mountType`) unless user explicitly requests `DIP` / `thru-hole`, so modern SMD packages (`H21`/`H22`/`H32`) always outrank legacy DIP cans on unspecified IoT/board queries.

#### P1-3: Frequency Regex Flaws — Negative Bypass (`-25MHz`), Scientific Notation (`1.5625e2 MHz`), and Full-Width Unicode (`４８MHz`)
- **Files & Lines:** `chatbot/mercury_fae_engine.js:175, 228-244` & `chatbot/mercury_competitor_cross.js:106`
- **Root Cause & Verified Reproductions:**
  1. **Negative frequency (`ADV02`):** `"I need a -25MHz XO 3225 3.3V -40 to +85C ±50ppm"` matches `25` (ignoring `-`) and recommends `3HTF32-ET-25.000`, completely bypassing the `slots.freqMHz <= 0` guard on line 947!
  2. **Scientific notation (`ADV11`):** `"1.5625e2 MHz LVDS 3225..."` matches `2 MHz` (grabbing the exponent `2`!) → `fallback` with `3HTF32-ET-2.000` instead of `156.25 MHz` LVDS!
  3. **Full-width Unicode IME digits (`ADV03`):** `"我需要 ４８MHz 振盪器 ５０３２ ３.３V..."` extracts `freq=null, dim=null, v=null` because JS `\d` only matches ASCII `0-9`. (Extremely common for Taiwan/China/Japan users!)
- **Recommended Fix:**
  1. Normalize full-width ASCII at the start of `extractSlotsFromText` and `decodeCompetitorPN`:
     `raw.replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ')`
  2. Catch negative frequencies preceded by start-of-string or whitespace/punctuation (`/(?:^|[\s,(])(-\d+(?:\.\d+)?)\s*(ghz|mhz|khz)\b/` → set `slots.freqMHz = -Math.abs(...)` to trigger the `<= 0` guard without breaking hyphenated P/Ns like `7C-48.000M`).
  3. Support scientific notation in frequency regexes: `/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*mhz\b/`.

#### P1-4: Live MPN Builder (`tw-s` Dropdown) Initial Selection & Invalid Option Bugs
- **File & Lines:** `chatbot/mercury_chatbot.html:747-754`
- **Root Cause:**
  1. Options `125|50`, `125|100`, `105|50`, `105|25` have **no `selected` attribute logic**. If a user gets `HY32` at `±100ppm (K100)` or `HDEK326` at `105°C ±25ppm (G)` and tweaks Voltage (`tw-v`), `rebuildCardMPN` reads the unselected first option and silently overwrites `K100`→`K50` or `G`→`H`!
  2. Dropdown shows `Ext Ind -40~+105°C ±25ppm (G)` for `JFN` series (even though `pickOscStabCode:634` explicitly forbids `G` for `JFN`), and shows `Commercial (B)` / `Industrial (E)` for `HY` series (which `pickOscStabCode:625` ignores and still emits `K50`).
- **Recommended Fix:** Compute `curT` and `curPpm` from `session.slots` / `r.stabLabel` to mark the exact active `<option selected>`; restrict `HY` series dropdown to `125|50` (`K50`) and `125|100` (`K100`); omit `105|25 (G)` when `item.series.includes('JFN')`.

#### P1-5: Stage 2 Floating Widget RFQ Callback Reads Studio's `session.slots` Instead of Widget's Session
- **Files & Lines:** `chatbot/mercury_chatbot.html:952, 960-968` & `chatbot/mercury_chat_widget.js:40, 195`
- **Root Cause:** `MercuryChatWidget.mount` creates its own isolated `session` (line 40), and calls `onRequestSample(b.dataset.mpn, b.dataset.series)` without passing widget slots. In `mercury_chatbot.html:952`, `openRFQModal(mpn, series)` populates `#rfqNotes` from Studio's global `session.slots` (which is empty or holds a completely different Studio consultation!).
- **Recommended Fix:** Pass `session.slots` as a 3rd argument: `onRequestSample(b.dataset.mpn, b.dataset.series, session.slots)`, and have `openRFQModal(mpn, series, customSlots)` use `customSlots || session.slots`.

#### P1-6: SiTime `SiT8924AE` Temp Code (`E` = `+125°C` vs `+105°C`) & `SiT9501` Package Validation
- **File & Lines:** `chatbot/mercury_competitor_cross.js:132, 146`
- **Root Cause:**
  1. On line 132, SiTime temp letter `'E'` always maps to `105°C`. However, on AEC-Q100 automotive `SiT8924` (e.g., `SiT8924AE-23-33E-25.000000`), `'E'` is SiTime's `-40°C to +125°C` Extended Automotive grade (`maxTempC: 125`), NOT `+105°C`.
  2. On line 146, `SiT9501AI-2E3-33N156.250000` maps `pkgSeg[1] = 'E'` to `'7050'` (`HDEK576`), even though `SiT9501` only exists in `2016 (P)`, `2520 (A)`, `3225 (B)`!
- **Recommended Fix:**
  1. If `hit.record.maxTempC >= 125 && tc === 'E'`, decode `maxTempC = 125` (Grade 1 AEC-Q).
  2. Validate decoded `dimCode` against `asArray(hit.record.packages)` first (using `findPkgInfo`) before falling back to generic `pkgMap`.

#### P1-7: Security & Defense-in-Depth XSS Hardening (`mercury_chat_widget.js` & `mercury_chatbot.html`)
- **Files & Lines:**
  - `chatbot/mercury_chat_widget.js:12-14` (`esc()` missing `.replace(/'/g, '&#39;')`)
  - `chatbot/mercury_chatbot.html:624` (`onclick="clearSlot('${key}')"` unescaped interpolation)
  - `chatbot/mercury_chatbot.html:746, 747, 754` (`onchange="rebuildCardMPN('${cid}','${esc(item.series)}')"`: HTML entity `&#39;` inside a single-quoted JS string inside a double-quoted HTML attribute is decoded by the HTML parser *before* JS execution!)
  - `chatbot/mercury_chatbot.html:787, 1186` & `chatbot/mercury_chat_widget.js:172` (`href="${item.pdfUrl}"` without `esc()` or `https://` protocol allowlist)
- **Note:** Currently no direct user-controlled string reaches these sinks (`key` is internal, `item.series` and `item.pdfUrl` come from static `mercury_catalog.js`), so there is no immediate live DOM-XSS exploit via chat input — **TC14 & ADV23 user inputs are properly escaped**. However, these patterns are fragile for Stage 2 production deployment.
- **Recommended Fix:** Add `.replace(/'/g, '&#39;')` to `mercury_chat_widget.js:13`; replace inline `onclick`/`onchange` with `data-*` attributes + `addEventListener` (matching `.qr-btn`); wrap all `href` values in `esc(safeHttpsUrl(url))`.

---

### P2 — Medium Priority & Polish Bugs

1. **P2-1 — Stage 2 Embed Docs Missing Competitor Scripts (`mercury_chat_widget.js:5-9`, `mercury_chatbot.html:468`, `STAGE2_INTEGRATION_GUIDE.md:23`):**
   - `mercury_chat_widget.js:5-9` lists only 3 scripts (`mercury_catalog.js`, `mercury_fae_engine.js`, `mercury_chat_widget.js`) — omitting `mercury_competitor_db.js` and `mercury_competitor_cross.js` silently disables Competitor Cross-Reference in Stage 2!
   - `mercury_chatbot.html:468` still says `"3-Line Stage 2 Embed Code"` above 5 `<script>` tags; `STAGE2_INTEGRATION_GUIDE.md:23` says `"3 JS files"` above 5 `<script>` tags.
2. **P2-2 — Conflicting/Dual Voltages Silently Drop One Rail (`mercury_fae_engine.js:273-286`, `ADV10`):**
   - `"Need 25MHz XO 3225 1.8V or 3.3V"` silently locks onto `'3.3'` because `3.3V` precedes `1.8V` in the `else if` chain. Detect when 2+ distinct voltages appear and either set wide-supply `'1.8~3.3'` or ask user to confirm rail.
3. **P2-3 — Stale Slot Carry-Over When Switching to a Competitor Cross Mid-Session (`mercury_fae_engine.js:181-207`, `mercury_chatbot.html:646-660`, `ADV22`):**
   - Running `Cross NDK NX3225GA-25.000M` after an earlier `48MHz 5032 3.3V low-cost XO` search keeps stale `voltage: '3.3'` and `priority: ['low-cost']` on a passive crystal! When a new `competitorCross` is detected on a different `category` or new `matchedPN`, reset incompatible prior slots (e.g., clear `voltage`/`output` when switching to passive crystal; clear stale `dimCode`/`priority` from previous unrelated search). Similarly, `clearSlot('cross')` should offer or clear the cross-extracted specs cleanly.
4. **P2-4 — Internal Mercury ERP / Official P/Ns Unrecognized (`mercury_fae_engine.js`, `ADV09`):**
   - Queries like `"Do you have 3H53-ET-48.000 or FH3H53-DT-100.000?"` extract zero slots (`Cands=286` generic clarify). Adding a lightweight Mercury P/N detector (`^(?:FH)?(10|12|18|25|28|3|5)?(H53|H32|H22|H21|HTF\d+|HY\d+|HM\d+|SWO|HDEK\d+|...)-`) would let returning customers look up Mercury datasheets and specs directly!
5. **P2-5 — `renderMarkdown` Italic Collision & Blob URL Leak (`mercury_chatbot.html:612-618, 1016-1022`):**
   - `renderMarkdown` turns `5.0 * 3.2 * 0.9` into `5.0 <em> 3.2 </em> 0.9`; restrict italic regex to non-space boundaries `/(?<!\w)\*([^*\s][^*]*?[^*\s]?)\*(?!\w)/g`.
   - `downloadJSON` never calls `setTimeout(() => URL.revokeObjectURL(a.href), 1000)`.
6. **P2-6 — `TXC 7P-25.000MBE-T` Clarifies Unnecessarily (`mercury_competitor_cross.js:269-275`):**
   - For `TXC 7P` (Stratum-3 TCXO), `code[0]` (`B` = `3.3V`) is decoded, and `gapTriggered` is `true`, yet `code[1]` (`E` = `-40~+85°C`) isn't decoded for TCXOs, causing an extra `tempStab` clarify turn instead of immediate recommendation with the Stratum-3 gap notice.

---

## 3. Extra Adversarial & Extreme Stress Test Results (`ADV01`–`ADV25` + Key Crosses)

| Case | Adversarial Input | Actual Engine Behavior | Verdict & Finding |
| :--- | :--- | :--- | :--- |
| **ADV01** | `I need a 0MHz XO 3225 3.3V` | `fallback` (`Cands=0`, `3HTF32-ET-1.000`) | **PASS** — `freqMHz <= 0` guard triggers cleanly. |
| **ADV02** | `I need a -25MHz XO 3225 3.3V -40 to +85C ±50ppm` | `recommend` (`f=25`, `3HTF32-ET-25.000`) | **FAIL (`P1-3`)** — `-` sign ignored; bypasses `<=0` guard! |
| **ADV03** | `我需要 ４８MHz 振盪器 ５０３２ ３.３V -40~+85度 ±50ppm 低成本量產` | `clarify` (`f=null, dim=null, v=null`) | **FAIL (`P1-3`)** — Full-width Unicode digits completely ignored! |
| **ADV04** | `Cross SiT9999AI-23-33E-100.000000` | `clarify` (`NO_CROSS`, `Cands=286`) | **PASS** — Does not hallucinate non-existent SiT9999; asks specs cleanly (could also inform user `SiT9999` wasn't found in DB). |
| **ADV05** | `Cross SiT8924AE-23-33E-25.000000 150C Grade 0` | `recommend` (`HY32`, `3HY32-K50T-25.000`, `gap=True`, `T=125`) | **PASS** on Grade 0 (`150C` overrides `T=125` + `gap=True`); **FAIL (`P1-6`)** when `150C` omitted (`SiT8924AE` decodes `T=105` instead of `125`). |
| **ADV06** | `Cross TXC 7W-48.000MBB-T` | `recommend` (`SWO`, `3SWO-BT-48.000`, `T=70`) | **PASS** — Correctly selects `SWO` (7050 CMOS) & Commercial `B` for TXC `BB`. |
| **ADV07** | `Cross SiT9501AI-2E3-33N156.250000` vs `SiT9501AI-2B3-33N156.250000` | `2E3` → `dim=7050` (`HDEK576`); `2B3` → `dim=3225` (`HDEK326`) | **PARTIAL (`P1-6`)** — `2B3` works cleanly, but `2E3` decodes invalid `7050` for `SiT9501` (max 3225). |
| **ADV08** | `Cross NDK NZ2520SH-25.000M 3.3V` | `recommend` (`HY22`, `3HY22-K50T-25.000`) | **PASS** — Exact 2520 +125°C Car-Grade cross. |
| **ADV09** | `Need quote for FH3H53-DT-100.000` | `clarify` (`Cands=286`, 0 slots) | **GAP (`P2-4`)** — Internal Mercury ERP P/Ns unrecognized. |
| **ADV10** | `Need 25MHz XO 3225 1.8V or 3.3V -40 to +85C ±50ppm` | `recommend` (`v=3.3`, `3HTF32-ET-25.000`) | **WARN (`P2-2`)** — Silently drops `1.8V`. |
| **ADV11** | `1.5625e2 MHz LVDS 3225 3.3V -40 to +85C ±50ppm` | `fallback` (`f=2`, `3HTF32-ET-2.000`) | **FAIL (`P1-3`)** — Parses exponent `2` as `2 MHz`! |
| **ADV12** | 2,500-char noisy BOM paste + `48MHz XO 5032...` | `recommend` (`H53`, `3H53-ET-48.000`) | **PASS** — Fast, zero ReDoS, extracts buried spec cleanly. |
| **ADV13** | `Cross SiT8008AI-73-33E-48.000000' onclick=alert(1)` | `recommend` (`H21`, `3H21-ET-48.000`, token stops before `'`) | **PASS** — Regex stops at `'`; HTML `esc()` encodes quotes (still patch `widget` `esc()` per `P1-7`). |
| **ADV14** | `Cross NDK NT1612AA-26.000M 1.8V ±1ppm` | `recommend` (`(V)M21S`, `M21S18-26.000-1.0/-40+85`, `gap=True`) | **PASS** — Fixed in latest `mercury_competitor_cross.js:305`! |
| **ADV15** | `Cross NDK NZ2016SH-25.000M 3.3V` | `fallback` (`H21`, **`3H21-K50T-25.000`**, `gap=False`) | **CRITICAL FAIL (`P0-1`)** — **Hallucinated invalid MPN `3H21-K50T-25.000`**! |
| **ADV16** | `Cross SiT8008BI-73-XXE-48.000000` & `...YYE...` | **`fallback`** (`Cands=0` strict → 154 relaxed) | **CRITICAL FAIL (`P0-4`)** — Wide-voltage `XX`/`YY` fails `voltageMatchesItem`! |
| **ADV17** | `Need 26MHz quartz crystal 3225 16pF ±20ppm` (no temp) | `recommend` (`X32`, **`X32-26.000-16-20/20Y`**) | **CRITICAL FAIL (`P0-3`)** — JS `null <= 70` produces Commercial `Y` instead of Industrial `I`! |
| **ADV18** | `100MHz HCSL 3225 1.8V` → tweak dropdown in UI | Initial `18HCRK3261-E-100.000` → Rebuilt **`3HCRK3261-E-100.000`** | **HIGH FAIL (`P1-1`)** — Duplicate `HCRK326` breaks `CATALOG.find`! |
| **ADV19** | `Cross SiT5356AI-FQ-33E0-10.000000` | `recommend` (`(V)M53S`, `M53S33-10.000-1.0/-40+85`, `gap=True`) | **PASS** — Honestly flags Stratum-3 gap & grounds MPN at `±1.0 ppm`. |
| **ADV20** | `Cross TXC 7M-24.000MAAJ-T` | `recommend` (`X32`, `X32-24.000-18-30/30Y`) | **PASS** — Decodes 3225, 24MHz, 18pF, ±30ppm, +70°C cleanly. |

---

## 4. Competitor DB 51-Series Sweep Summary

- **Vendor/Series Count:** 3 vendors (`NDK`: 16 series, `SiTime`: 16 series, `TXC`: 19 series) = **51 series total**.
- **Catalog Referential Integrity:** **100% PASS** — every single `preferredMercurySeries` entry across all 51 competitor records exists in `mercury_catalog.js`.
- **Series Lookup & Ranking Sweep (`"Cross <Vendor> <Series> 25MHz/32.768kHz 3.3V -40 to +85C"`):** **51 / 51 PASS** — 0 decode failures, 51/51 rank a `preferredMercurySeries` at #1.
- **Remaining Cross-Reference Fixes Needed:** `P0-1` (`NZ2016SH` / `2016 + 125°C` / `>50MHz + 125°C`), `P0-4` (`SiT8008 XX`/`YY`), `P0-5` (`TC08`/`TC12` sync), `P1-6` (`SiT8924AE` `E`=`125°C` & `SiT9501` pkg validation), and `P2-6` (`TXC 7P` temp suffix).
