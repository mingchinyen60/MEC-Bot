# Mercury Crystal AI FAE Chatbot — Final QA Test Report (Post-Audit & Remediation)

- **Report Date:** 2026-12-03
- **Audited & Verified Bundle:**
  - `chatbot/mercury_catalog.js` (**286** official Mercury series, **0** broken PDF links)
  - `chatbot/mercury_competitor_db.js` (**3** vendors: NDK, SiTime, TXC; **51** verified series; **24** verified local PDFs; **100%** referential integrity against Mercury catalog)
  - `chatbot/mercury_competitor_cross.js` (deterministic P/N decoder, side-by-side comparison & gap engine)
  - `chatbot/mercury_fae_engine.js` (bilingual EN / 繁中 / 简中 NLU, clarification planner, weighted scorer, zero-hallucination MPN builder)
  - `chatbot/mercury_chatbot.html` & `chatbot/mercury_chat_widget.js` (Stage 1 Studio + Stage 2 Floating Widget)
- **QA Artifacts:**
  - `QA_Test/qa_test_cases.json` & `QA_Test/qa_test_cases.js` (20 structured test cases)
  - `QA_Test/qa_runner.html` (interactive offline browser test harness + Markdown exporter)
  - `QA_Test/QA_Audit_Findings.md` (independent adversarial Quality Audit subagent red-team log)

---

## 1. Executive QA Scorecard

| Verification Pass | 20-Case Suite (`TC01`–`TC20`) | Extra Adversarial / Regression Sweep | Catalog & Cross-Ref Integrity | Status |
| :--- | :---: | :---: | :---: | :---: |
| **Pass 1 — Initial Adversarial Subagent Audit** | 17 / 20 PASS (3 FAIL + 1 FAE Credibility Warning) | 12 defects surfaced (5 P0, 7 P1, 6 P2) | 51 / 51 competitor series mapped (0 broken PDFs) | Defects Logged |
| **Pass 2 — Post-Remediation Verification** | **20 / 20 PASS (100%)** | **16 / 16 P0/P1/P2 Fix Checks PASS** | **286 Mercury / 51 Competitor Series Verified; 0 Missing DOM IDs** | **READY FOR STAGE 1 DEMO & STAGE 2 HANDOFF** |

---

## 2. Full 20-Case Test Execution Matrix (`TC01`–`TC20`)

### A. Frequent Real-World FAE & BD Inquiries (`TC01`–`TC07`)

| ID | Severity | Scenario & Input Turns | Turn 1 → Final | Lang | #1 Mercury Series & Orderable MPN | PDF Verified | Result |
| :--- | :---: | :--- | :---: | :---: | :--- | :---: | :---: |
| **TC01** | P0 | **Flagship 2-Turn Volume Inquiry:** `48MHz XO, 5.0x3.2mm, low cost` → `3.3V, -40~+85C, ±50ppm, standard volume CMOS` | `clarify` → `recommend` | `en` | `H53` · `3H53-ET-48.000` (Top 3: `H53`, `HTF53`, `HM53_D`) | Yes | **PASS** |
| **TC02** | P0 | **Flagship 2-Turn Quick-Turn Inquiry:** `48MHz XO, 5.0x3.2mm, low cost` → `3.3V, -40~+85C, ±50ppm, quick-turn prototype CMOS` | `clarify` → `recommend` | `en` | `HTF53` · `3HTF53-ET-48.000` (Top 3: `HTF53`, `H53`, `HCTQF536`) | Yes | **PASS** |
| **TC03** | P0 | **Traditional Chinese 1-Turn Complete:** `我需要 48MHz 振盪器，5032 封裝，低成本量產，3.3V -40~+85度 ±50ppm` | `recommend` → `recommend` | `zh-TW` | `H53` · `3H53-ET-48.000` | Yes | **PASS** |
| **TC04** | P0 | **Industrial Ethernet / TSN `<100fs` LVDS:** `156.25MHz LVDS oscillator 3225 under 100fs jitter 3.3V -40 to +105C ±50ppm` | `recommend` → `recommend` | `en` | `HDEK326` · `3HDEK3261-H-156.250` | Yes | **PASS** |
| **TC05** | P0 | **Automotive AEC-Q +125°C:** `automotive AEC-Q 25MHz clock oscillator 3225 -40 to +125C 3.3V ±50ppm` | `recommend` → `recommend` | `en` | `HY32` · `3HY32-K50T-25.000` | Yes | **PASS** |
| **TC06** | P1 | **Medical Wearable 32.768 kHz D-TCXO:** `Medical wearable 32.768kHz TCXO ultra low power 3225 3.3V ±5ppm -40 to +85C` | `recommend` → `recommend` | `en` | `MER32T` · `MER32T33-32.768K-5.0/-40+85` | Yes | **PASS** |
| **TC07** | P1 | **Passive Quartz Crystal 3225:** `Need 26MHz quartz crystal 3.2x2.5mm 16pF ±20ppm -40 to +85C` | `recommend` → `recommend` | `en` | `X32` · `X32-26.000-16-20/20I` | Yes | **PASS** |

### B. Competitor P/N Cross-Reference Cases (`TC08`–`TC12`)

| ID | Severity | Competitor Input & Turns | Decoded Competitor | Turn 1 → Final | Lang | #1 Mercury Series & Orderable MPN | Caveats / Gap | Result |
| :--- | :---: | :--- | :--- | :---: | :---: | :--- | :--- | :---: |
| **TC08** | P0 | `Cross TXC 7C-48.000MBE-T` | TXC `7C` (5032 CMOS, 3.3V, ±50ppm, -40~+85°C) | `recommend` → `recommend` | `en` | `H53` · `3H53-ET-48.000` (+ `#2 HTF53`) | Drop-in check | **PASS** *(Synced P0-5)* |
| **TC09** | P0 | `Need Mercury alternative to SiT8008BI-73-33E-48.000000` | SiTime `SiT8008` (2016 MEMS, 3.3V, ±50ppm, -40~+85°C) | `recommend` → `recommend` | `en` | `H21` · `3H21-ET-48.000` (+ `#2 HTF21`) | MEMS→Quartz height/Pin1 caveats | **PASS** |
| **TC10** | P0 | T1: `幫我找 NDK NX3225GA-25.000M-STD-CRG-2 替代料` → T2: `18pF, ±20ppm, -40 to +85C` | NDK `NX3225GA` (3225 Crystal, 25 MHz) | `clarify` → `recommend` | `zh-TW` | `X32` · `X32-25.000-18-20/20I` | 2-pad (GA) vs 4-pad (X32) warning | **PASS** *(Fixed P0-2)* |
| **TC11** | P1 | `Cross NDK NP3225SB-156.250M 3.3V -40 to +105C ±50ppm` | NDK `NP3225SB` (3225 LVDS, 100 fs) | `recommend` → `recommend` | `en` | `HDEK326` · `3HDEK3261-H-156.250` | 98 fs beats 100 fs | **PASS** |
| **TC12** | P1 | `Please cross TXC BF-156.250MBE-T` | TXC `BF` (7050 LVDS, 3.3V, ±50ppm, -40~+85°C) | `recommend` → `recommend` | `en` | `HDEK576` · `3HDEK5761-E-156.250` | 6-pad OE check | **PASS** *(Synced P0-5)* |

### C. Extreme, Adversarial, Security & Portfolio-Gap Cases (`TC13`–`TC20`)

| ID | Severity | Extreme / Adversarial Input | Turn 1 → Final | Lang | Observed Output & Verification | Result |
| :--- | :---: | :--- | :---: | :---: | :--- | :---: |
| **TC13** | P0 | Punctuation/noise only: `??? !!! ... ---` | `clarify` → `clarify` | `en` | Returns polite guidance prompt with 0 hallucinated recommendations | **PASS** |
| **TC14** | P0 | XSS payload + spec: `<script>alert('xss')</script> 48MHz XO 5032 low cost ... <img src=x onerror=alert(1)>` | `recommend` → `recommend` | `en` | Strips HTML tags prior to NLU; escapes output cleanly; recommends `H53` (`3H53-ET-48.000`) | **PASS** |
| **TC15** | P0 | Out-of-range frequency: `I need a 999999MHz XO in 1612 package 3.3V` | `fallback` → `fallback` | `en` | Triggers `>10000 MHz` guard cleanly; returns honest no-exact-match fallback without fabricating 999 GHz MPN | **PASS** |
| **TC16** | P1 | 5-Turn Stateful Pivot: Volume (`H53`) → SSXO (`HM53_D`) → Automotive +125°C (`HY53`) → `1.8V` | `clarify` → `recommend` | `en` | Resolves mutual exclusions cleanly across 5 turns; final `#1`: `HY53` · `18HY53-K50T-48.000` | **PASS** |
| **TC17** | P0 | Numeric Regex Trap: `Need 125MHz XO 7050 low cost` → `3.3V, -40~+85C, ±50ppm, standard volume CMOS` | `clarify` → `recommend` | `en` | Neither `125MHz` nor `7050` triggers false temp; final `#1`: official 7050 CMOS **`SWO`** · `3SWO-ET-125.000` | **PASS** |
| **TC18** | P1 | Ultra-Vague Prompt: `I need a clock chip for my IoT board, cheap and small` → `Clock Oscillator` → `24MHz` → `3.3V, -40~+85C, ±50ppm, volume CMOS` | `clarify` → `recommend` | `en` | Guided 4-turn funnel; after P1-2 fix, `#1`: **`H22` (2520 SMD, `3H22-ET-24.000`)** & **`#2 H21` (2016 SMD)** instead of DIP-8 `H8` | **PASS** *(Fixed P1-2)* |
| **TC19** | P1 | Messy Bilingual + Shorthand + Punctuation: `幫我找一個 24MHz 的 Oscillator!!! 5x3.2, 1.8v, 展頻降EMI, -40~+105度, C1.0??` | `recommend` → `recommend` | `zh-TW` | Cleanly extracts `24MHz`, `5032`, `1.8V`, `SSXO`, `+105°C`, `C1.0`; `#1`: `HM53_D` · `18HM53-HT-24.000D-C1.0` | **PASS** |
| **TC20** | P0 | Portfolio-Gap Honesty: `Cross SiT1552AI-JE-DCC-32.768E 1.5x0.8mm CSP 3.3V ±5ppm -40 to +85C` | `recommend` → `recommend` | `en` | Flags `gapTriggered = true` (`SPEC_GAP`: 1.5×0.8mm CSP requires PCB adaptation) & surfaces `#1 MER32T` (`MER32T33-32.768K-5.0/-40+85`) | **PASS** |

---

## 3. Defects Found by Quality Audit Subagent & Remediation Log

Every P0 Critical and P1 High finding surfaced by the independent Quality Audit subagent (`QA_Test/QA_Audit_Findings.md`) has been resolved and verified:

| Defect ID | Severity | Defect Summary | Root Cause & Fix Implemented | Verification |
| :--- | :---: | :--- | :--- | :---: |
| **P0-1** | Critical | `Cross NDK NZ2016SH-25.000M 3.3V` stamped Car-Grade `K50` onto `+85°C`-max `H21` (`3H21-K50T-25.000`) | Guarded `pickOscStabCode` (`mercury_fae_engine.js`) with `item.maxTempC >= 125`; added `2016 + 125°C` (relaxes footprint so `HY22` surfaces with `SPEC_GAP`) and `>50 MHz + 125°C` gap triggers in `mercury_competitor_cross.js` | **FIXED & VERIFIED** |
| **P0-2** | Critical | `TC10` flipped from `zh-TW` → `en` on Turn 2 numeric quick-reply | Persisted `session.lastLang` in `createSession` / `processTurn` (`mercury_fae_engine.js`) as fallback for `detectLanguage` in `auto` mode | **FIXED & VERIFIED** |
| **P0-3** | Critical | `null <= 70 === true` in Quartz Crystal MPN builder emitted Commercial `Y` instead of Industrial `I` when temp omitted | Added explicit null guard `(slots.maxTempC && slots.maxTempC <= 70)` in `buildOfficialMPN` (`mercury_fae_engine.js`) | **FIXED & VERIFIED** |
| **P0-4** | Critical | SiTime wide-voltage `XX` (`2.5~3.3V`) & `YY` (`1.8~3.3V`) triggered false `fallback` | Enhanced `voltageMatchesItem` + added `resolveChosenVoltage` (`mercury_fae_engine.js`) so wide-VDD requests match discrete rails and select valid orderable voltage codes (`3.3V`) | **FIXED & VERIFIED** |
| **P0-5** | Critical | `TC08` & `TC12` out of sync with upgraded TXC datasheet decoder (`BB`=-10~+70°C, `BE`=-40~+85°C ±50ppm) | Synced `TC08` (`7C-48.000MBE-T`), `TC12` (`3HDEK5761-E-156.250`), `qa_test_cases.js`, and `mercury_chatbot.html` demo button | **FIXED & VERIFIED** |
| **P1-1** | High | Duplicate series (`HCRK326` 1.8V vs 3.3V) caused `rebuildCardMPN` (`CATALOG.find`) to corrupt MPN voltage on dropdown change | Replaced `CATALOG.find()` with per-card `cardItemMap[cid] = item` (`mercury_chatbot.html`) | **FIXED & VERIFIED** |
| **P1-2** | High | `TC18` ("IoT board, cheap and small") recommended DIP-8 metal can `H8` #1 | Expanded `miniature` regex to include `small/smaller/smallest/小尺寸/小型` and added `+4` default SMD preference when `mountType` unspecified (`mercury_fae_engine.js`); `#1` is now `H22` (2520 SMD) & `#2 H21` (2016 SMD) | **FIXED & VERIFIED** |
| **P1-3** | High | Full-width Unicode (`４８MHz`), scientific notation (`1.5625e2 MHz`), and negative freqs (`-25MHz`) misparsed | Added `normalizeInputText` (`\uFF01-\uFF5E` → ASCII) in both engine & cross decoder, scientific notation regex, and negative-frequency guard routing to `fallback` | **FIXED & VERIFIED** |
| **P1-4** | High | Live MPN Builder `tw-s` dropdown lacked `selected` on 105°C/125°C options and offered invalid `G` on `JFN` / commercial on `HY` | Built dynamic `stabOpts` with exact `selected` logic and `isHY` / `isJFN` constraints (`mercury_chatbot.html`) | **FIXED & VERIFIED** |
| **P1-5** | High | Stage 2 Floating Widget RFQ modal read Studio's `session.slots` instead of Widget's conversation | Passed widget's `session.slots` as 3rd arg in `onRequestSample(mpn, series, session.slots)` (`mercury_chat_widget.js` & `mercury_chatbot.html`) | **FIXED & VERIFIED** |
| **P1-6** | High | `SiT8924AE` decoded `E` as `105°C` instead of `125°C`; `SiT9501AI-2E3` decoded invalid `7050` | Added automotive SiTime `E` → `125°C` rule and constrained differential package decoding to `hit.record.packages` (`mercury_competitor_cross.js`) | **FIXED & VERIFIED** |
| **P1-7** | High | XSS/DOM hardening: missing `'` escape in widget `esc()`, unvalidated `pdfUrl` `href`, inline `onclick`/`onchange` | Added `&#39;` escape in `mercury_chat_widget.js`, added `safePdfUrl()` (`https://` check) in both HTML & widget, migrated `clearSlot` and `.tw-*` handlers to `addEventListener` | **FIXED & VERIFIED** |
| **P2-1/3/5/6** | Medium | Embed docs listed 3 scripts instead of 5; mid-session competitor cross kept stale slots; `URL.revokeObjectURL` missing; `5.0 * 3.2 * 0.9` markdown italic collision; `TXC 7P` unnecessary clarify | All 5 P2 improvements implemented cleanly across `STAGE2_INTEGRATION_GUIDE.md`, `mercury_fae_engine.js`, `mercury_competitor_cross.js`, `mercury_chatbot.html`, and `mercury_chat_widget.js` | **FIXED & VERIFIED** |

---

## 4. How to Re-Run Live in Your Browser
1. Open **`QA_Test/qa_runner.html`** in Chrome / Edge to execute all **20 cases** live against the local JS bundle and click **Export QA Report (.md)** at any time (especially after adding future vendors like Epson or Abracon into `competitor_db/vendors/`).
2. Open **`chatbot/mercury_chatbot.html`** to interactively test both the **Stage 1 Full-Page FAE Studio** (including Competitor Cross-Reference demos) and the **Stage 2 Website Floating Widget Preview**.
