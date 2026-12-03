# Mercury Crystal — Competitor Product Database & Cross-Reference Architecture

**Version:** 1.1.0  
**Vendors Covered (6 Vendors · 109 Series):** SiTime (MEMS), TXC Corporation (Quartz), NDK / Nihon Dempa Kogyo (Quartz), Abracon (Quartz & MEMS), Taitien Electronics (Quartz), Kyocera AVX (Quartz)  
**Product Lines Covered:** Quartz Crystal (MHz & 32.768 kHz), Clock Oscillator (CMOS, Differential LVPECL/LVDS/HCSL/LPHCSL, SSXO, 32.768 kHz), VCXO, TCXO / VCTCXO / Super-TCXO, and Automotive AEC-Q100/Q200 variants.

---

## 1. System Architecture & Folder Structure

To guarantee **zero part-number hallucination**, **offline/Stage-2 portability** (`file:///` and `mercury-crystal.com`), and **effortless onboarding of future competitors** (Epson, Abracon, Kyocera AVX, Taitien, ECS, IQD, Jauch), the competitor database follows a strict **Data / Decoder / Engine** separation of concerns:

```
c:\Users\MEC-User\Documents\Data\Analysis\
├── competitor_db/
│   ├── schema/
│   │   └── competitor_product.schema.json    # JSON Schema (Draft 2020-12) contract
│   ├── vendors/                              # Modular pure-data source files (1 file = 1 vendor, 109 series total)
│   │   ├── sitime.json                       # 17 series (MEMS XO, Diff, SSXO, 32kHz, VCXO, Super-TCXO, Auto)
│   │   ├── txc.json                          # 18 series (MHz/kHz Crystals, CMOS/Diff XO, VCXO, TCXO, Auto)
│   │   ├── ndk.json                          # 16 series (MHz/kHz Crystals, CMOS/Diff SPXO, VCXO, TCXO, Auto)
│   │   ├── abracon.json                      # 21 series (ABM/ABS Crystals, AS* CMOS/MEMS/1.0V, ClearClock AX/AK, ASTX/AST3TQ/ASGTX)
│   │   ├── taitien.json                      # 18 series (X3~XV/XD Crystals, OZ~OV/OA-U/OB-U/OW XOs, VA/VW/VT VCXOs, TY/TX/TW TCXOs)
│   │   └── kyocera_avx.json                  # 19 series (CX/ST/DT Crystals, KC/MC XOs, KV EOL VCXOs, KT TCXOs)
│   ├── sources/                              # LOCAL-ONLY official reference PDFs (44 verified PDFs; NEVER deployed publicly)
│   │   ├── sitime/
│   │   ├── txc/                              # 23 verified official TXC datasheets
│   │   ├── ndk/                              # 8 verified official NDK datasheets + master catalog
│   │   ├── abracon/                          # 13 verified official Abracon datasheets
│   │   ├── taitien/
│   │   └── kyocera_avx/
│   ├── scripts/
│   │   ├── fetch_reference_pdfs.ps1          # Downloads & verifies %PDF- headers (Phase 1: SiTime, TXC, NDK)
│   │   ├── fetch_phase2_pdfs.ps1             # Downloads & verifies %PDF- headers (Phase 2: Abracon, Taitien, Kyocera AVX)
│   │   └── build_competitor_db.ps1           # Validates schema + Mercury catalog integrity -> compiles UMD bundle
│   ├── docs/
│   │   ├── ARCHITECTURE.md                   # This document (structure, MPN rules, algorithm, gaps, security)
│   │   ├── ADDING_COMPETITORS.md             # Step-by-step playbook for adding new competitor vendors
│   │   └── competitor_db_explorer.html       # Interactive offline HTML database browser & live cross simulator
│   ├── competitor_db_compiled.json           # Unified JSON export for backend/PHP/Python analytics
│   ├── mercury_competitor_db.js              # Compiled UMD data bundle (window.MercuryCompetitorDB)
│   └── mercury_competitor_cross.js           # Canonical UMD MPN decoder & hybrid cross-reference adapter
└── chatbot/
    ├── mercury_catalog.js                    # Mercury 286-series official catalog (UMD)
    ├── mercury_competitor_db.js              # Synced UMD competitor data bundle
    ├── mercury_competitor_cross.js           # Synced UMD competitor decoder + comparison engine
    ├── mercury_fae_engine.js                 # Core bilingual NLU, parametric scorer & MPN builder
    ├── mercury_chatbot.html                  # Stage 1 Full-Page Studio + Dual-Safe Public/Internal FAE toggle
    ├── mercury_chat_widget.js                # Stage 2 portable floating widget (always Public-safe)
    └── sync_competitor_db.ps1                # One-command wrapper to recompile & sync competitor DB
```

---

## 2. Data Model & Application Information Schema

Every vendor file in `competitor_db/vendors/<vendor>.json` conforms to [`competitor_product.schema.json`](../schema/competitor_product.schema.json) and is validated by `build_competitor_db.ps1` against **Mercury's live 286-series catalog** (ensuring zero typos in `preferredMercurySeries`).

### Key Schema Sections per Competitor Series

| Section | Fields | Purpose in Chatbot & FAE Workflows |
| :--- | :--- | :--- |
| **Identity** | `id`, `series`, `aliases`, `technology`, `category`, `subCategory`, `status` | Exact prefix & alias lookup (`SiT8008`, `7M`, `NX3225GA`) plus MEMS vs. Quartz transition flagging. |
| **Electrical & Mechanical** | `frequency`, `freqRangesMHz`, `packages[]`, `voltages`, `outputs`, `stabilityPpmOptions`, `stabilityPpbOptions`, `minTempC`, `maxTempC`, `jitterFsTyp`, `powerTyp`, `loadCapPfOptions`, `pullRangePpm`, `aecQ`, `pinout` | Feeds deterministic parametric slot mapping and generates the side-by-side Competitor vs. Mercury spec diff table. |
| **Applications Served** | `applications.verticals`, `applications.subApplications`, `applications.targetInterfaces`, `applications.designWinDrivers` | Captures **which markets, end-equipment, protocols/ICs, and design reasons** each competitor solution serves—surfaced directly inside the chatbot cross card and HTML explorer so FAEs & BD immediately see the customer's application context. |
| **Hybrid Cross Guidance** | `crossGuidance.preferredMercurySeries`, `defaultPriority`, `dropInCaveats`, `mercuryAdvantageInternal`, `knownGapConditions` | Curated engineering rules that complement parametric scoring, highlight mechanical/pinout caveats, isolate internal BD talking points, and flag honest portfolio gaps. |
| **Audit Provenance** | `sourceRef.datasheetUrl`, `localPdf`, `localPdfVerified`, `verifiedDate` | Local audit trail verified against disk on every build. |

---

## 3. Deterministic MPN Decoding Algorithm

Customers paste either a **series name** (`SiT8008`, `TXC 7C`, `NDK NX3225GA`) or a **full orderable competitor MPN**. The decoder (`MercuryCompetitorCross.decodeCompetitorPN`) runs a prioritized, false-positive-safe pipeline:

1. **Custom Vendor Decoders (`registerVendorDecoder`)**: Hook for future vendor-specific parsers.
2. **SiTime MPN Parser (`\bSiT\d{4,5}...`)**:
   - **Revision + Temp Grade** (`SiT8008B`**`I`**): `C` = -20~+70°C, `I` = -40~+85°C, `E` = -40~+105°C, `A`/`M` = -40~+125°C (AEC-Q Grade 1), `G`/`H` = -40~+150°C (Grade 0).
   - **Block 2 — Single-Ended** (e.g., `-73-`): Digit 1 = Package (`7`=2016, `1`=2520, `2`=3225, `3`/`5`=5032, `8`/`4`=7050), Digit 2 = Stability (`1`=±20, `2`=±25, `3`=±50, `8`=±30 ppm).
   - **Block 2 — Differential** (e.g., `SiT9501AI-2B3-33N156.250000`): Char 1 = Output (`1`=LVPECL, `2`=LVDS, `3`=HCSL, `4`=LPHCSL), Char 2 = Package (`P`=2016, `A`=2520, `B`=3225, `C`=5032, `E`=7050), Char 3 = Stability.
   - **Block 2 — Super-TCXO / CSP** (e.g., `FQ`, `FK`, `JE`/`J4`): Maps 10-pad 5032 Stratum-3 stability (`±100 ppb`) or `1.5×0.8 mm CSP`.
   - **Block 3 — Supply & Pin 1** (e.g., `-33E-`, `-18S-`, `-YYN-`): `18`=1.8V, `25`=2.5V, `28`=2.8V, `30`=3.0V, `33`=3.3V, `XX`=2.5~3.3V, `YY`=1.8~3.3V; `E`=OE, `S`=Standby, `N`=NC.
   - **Frequency**: Parses up to 6 decimal places (e.g., `48.000000` -> `48 MHz`, `32.768` on `SiT15xx` -> `32.768 kHz`).
3. **TXC MPN Parser**:
   - **Full MPN** (`7M-24.000MAAJ-T`, `7C-48.000MBE-T`, `7L-26.000MB-T`, `9HT10-32.768KDZF-T`): Unambiguous hyphenated frequency match.
   - **Crystal Suffix `[Tol][Stab+Temp][CL]`**: Decodes tolerance (`A`=±30, `D`=±20, `E`=±10 ppm), stability/temp (`A/B/D`=-20~70°C, `F/G/H`=-40~85°C, `J/K`=-40~125°C), and Load Capacitance (`B`=6pF, `Y`=7pF, `V`=8pF, `Q`=10pF, `E`=12pF, `I`=16pF, `J`=18pF, `K`=20pF, `D`=12.5pF).
   - **Oscillator Suffix `[VDD][Stab+Temp]`**: Decodes supply (`A`=5.0V, `B`=3.3V, `C`=2.5V, `D`=1.8V, `E`=2.8V) and stability/temp (`A/B/C`=-10~70°C, `D/E/F`=-40~85°C, `G`=+105°C, `H`=+125°C).
   - **Bare 2-Char Series Protection**: Short TXC codes (`AM`, `AV`, `BB`, `7M`, `7C`) NEVER trigger on ordinary English text (e.g., *"I am seeking..."*). Bare series codes only match when TXC/TCX/台灣晶技 or explicit cross-reference intent is present.
4. **NDK MPN Parser (`\b(NX|NZ|NT|NP|NV)(\d{4})([A-Z]{0,3})...`)**:
   - Extracts exact 4-digit metric footprint (`1612`, `2016`, `2520`, `3215`, `3225`, `5032`, `7050`) directly from the series prefix.
   - Maps Differential Output suffixes (`NP...SA`=LVPECL, `SB`=LVDS, `SC`=HCSL) and Automotive AEC-Q suffixes (`SH`/`SHA`/`GD`=+125°C, `NT2016SE`=+105°C).
5. **Abracon MPN Parser (`ABM*`/`ABS*`, `AX*`/`AK*`, `AS*`, `ASTX*`/`ASVTX*`/`AST3TQ*`/`ASGTX`)**:
   - Decodes `ABM12/11/10/8/3B` & `ABS07/06/05` frequency, load cap (`4..30 pF`), temp (`B/D/J/K/V` incl. Grade 0 +150°C), tolerance, and `-AIG` AEC-Q200.
   - Decodes **ClearClock** (`AX3/5/7`, `AK2A/3A/5A/7A`, `AX5V/7V`) output (`P`=LVPECL, `D`=LVDS, `H`=HCSL, `C`=CML), voltage (`A`=3.3V, `B`=2.5V, `C`=1.8V), stability/temp, and frequency.
   - Maps series-encoded voltages (`ASD6`=1.0V -> `HU22`, `ASD3`/`ASE3`=1.8V, `ASD2`/`ASE2`=2.5V), `ASCO` (1612 XO gap), MEMS (`ASDM`/`ASEMB`), Stratum-3 `AST3TQ`/`AST3TQ53`, and `ASGTX` (9070 gap).
6. **Kyocera AVX MPN Parser (`CX*`/`ST*`/`DT*`, `KC*`/`MC*`/`KV*`, `KT*`)**:
   - Extracts exact 4-digit metric footprint directly from prefix (`1210`..`7050`), 5-digit kHz crystal/TCXO frequency (`24000` -> 24 MHz, `32768` -> 32.768 kHz), CL code (`D0`=8pF, `F0`=10pF, `H0`=12pF, `P0`=18pF), AEC-Q (`SA`/`GA`/`MC`=+125°C), and oscillator `[Out][VDD][StabTemp]` codes.
   - Explicitly flags EOL Kyocera families (`KV3225L/5032L/7050L` VCXO, `CX2520DB`/`CX5032GB`, `KC2520B`/`KC3225A`, `KC-L/P`, `ST3215SB`) as high-priority Mercury drop-in rescue opportunities.
7. **Taitien MPN Parser (10-Char Prefix + `-XX.XXXXXX` + Tier Names)**:
   - Decodes Taitien's **reverse-alphabetical** package code (`3`=1612, `Z`=2016, `Y`/`B`=2520, `X`/`A`=3225, `V`/`W`=5032, `T`/`D`=7050), byte-offset CL/VDD, stability (including Stratum-3 `TW`/`TL`/`TT`), temp (`C`=70, `L`=85, `J`=105, `H`/`F`=125°C), and output (`J`/`K`=CMOS, `L`=LVPECL, `V`=LVDS, `H`=HCSL, `S`=Clipped Sine).
   - Matches hyphenated tier names (`OA-U`, `OB-U`, `OW-U`, `VA-M`, `VT-M`, `TY-J`, `TX-J`) unconditionally; protects bare 2-char codes (`XY`, `OY`, `TW`, etc.) behind `Taitien` / `泰藝` context to prevent false positives.

---

## 4. Hybrid Cross-Reference Matching & Honest Verdict Grading

Once decoded, the engine bridges directly into `MercuryFAEEngine`:

```
Customer Input (MPN / Series / Natural Language)
       │
       ▼
[1] MercuryCompetitorCross.decodeCompetitorPN(text)
       │  • Extracts category, freqMHz, dimCode, voltage, output, maxTempC, stability, CL
       │  • Attaches applications, dropInCaveats, knownGapConditions, preferredMercurySeries
       ▼
[2] MercuryFAEEngine.extractSlotsFromText() + scoreCatalog()
       │  • Merges decoded competitor specs with any extra user overrides (e.g. "switch to 1.8V")
       │  • Filters & scores all 286 official Mercury series (boosts vetted preferredMercurySeries)
       │  • Clarifies ONLY truly missing parameters (e.g. volume vs. quick-turn, or missing CL/VDD)
       ▼
[3] MercuryFAEEngine.buildOfficialMPN()
       │  • Constructs exact, verified orderable Mercury P/N (zero hallucination)
       ▼
[4] MercuryCompetitorCross.buildComparison(cross, topRecommendation)
       │  • Generates Side-by-Side Spec Diff Table (Match / ★ Better / ⚠ Check / ⚑ Gap)
       │  • Assigns honest engineering verdict:
       │      ✓ DROP_IN    — Same footprint, temp, output, tech; zero hard caveats
       │      ⚠ NEAR_CROSS — Compatible electrical/footprint fit; check MEMS-vs-Quartz, Z-height, or 2-pad vs 4-pad
       │      ⚑ SPEC_GAP   — Hard gap detected (footprint, Grade 0 +150°C, Stratum-3 ±100ppb, +125°C Diff XO)
       ▼
[5] Dual-Safe UI Rendering (Public Mode vs. Internal FAE Mode)
```

### Documented Honest Portfolio Gaps (Auto-Flagged as `SPEC_GAP`)

| Competitor Feature | Example Series | Mercury Reality & Chatbot Behavior |
| :--- | :--- | :--- |
| **1.5×0.8 mm CSP / SOT23-5 Packages** | SiT1532, SiT1552, SiT2018 | Flags footprint gap; relaxes package to recommend Mercury ceramic SMD (`ME21T` 2012, `MER32T` 3225, `HY22` 2520) for PCB spin. |
| **1612 MHz TCXO / Active XO** | NDK NT1612AA, Kyocera KT1612A / KC1612A, Abracon ASCO, Taitien O3 | Flags 1612 footprint gap; recommends closest 2016 `(V)M21S` TCXO or `H21`/`HTF21` XO with layout-change notice. |
| **1210 MHz / 1610 kHz Crystal** | Kyocera CX1210DB / DT1610SB, Abracon ABS05, Taitien XD (1610) | Flags ultra-miniature crystal footprint gap; surfaces smallest Mercury `X11` (1612 MHz) or `X2012` (2012 32.768 kHz). |
| **9070 Differential TCXO** | Abracon ASGTX (9.0×7.0 mm) | Flags 9070 package gap; suggests Mercury `OC51T`/`OC51S` Mini SMD OCXO (9.7×7.5 mm) or `H_EK` differential XO. |
| **Stratum-3 ±50–280 ppb TCXO** | SiT5356, TXC 7P/7N, Abracon AST3TQ/53, Taitien TW/TL/TT, Kyocera KT5032F | Flags stability gap; highlights Mercury standard `(V)M53S` (±1.0 ppm) vs. `OC51T`/`OC51S` Mini SMD OCXO (±20 ppb, 9.7×7.5 mm, 0.4W) or custom factory RFQ. |
| **Automotive Grade 0 (+150°C)** | SiT8924 (G/H), NDK NX3225GD | Flags +150°C gap; surfaces Mercury +125°C Grade 1 (`HY` / Crystal Temp Code `L`) + Factory Engineering review CTA. |
| **+125°C Differential AEC-Q100** | SiT9396 / SiT9397 | Flags +125°C differential gap; recommends `H_EK` (98 fs, -40~+105°C) where cabin ambient ≤+105°C. |
| **+105°C Automotive TCXO** | NDK NT2016SE, SiT5156 (+105°C) | Flags +105°C TCXO gap; recommends `(V)M21S` / `(V)M53S` (-40~+85°C) + Factory qualification notice. |

---

## 5. Dual-Safe Deployment Security Model (Stage 1 Local vs. Stage 2 Public Website)

1. **Competitor Source PDFs (`competitor_db/sources/`) are LOCAL-ONLY:**
   - Never upload `competitor_db/sources/` to `mercury-crystal.com`. They serve strictly as an internal FAE audit & verification library.
   - Public chatbot UI links **ONLY Mercury Crystal's official datasheets** (`https://www.mercury-crystal.com/upload/...`).
2. **Public Mode vs. Internal FAE Mode:**
   - **Public Website Mode (Default in `mercury_chatbot.html` and hardcoded in `mercury_chat_widget.js`):** Displays neutral technical decoding, applications served, side-by-side spec comparison, and honest caveats/gaps.
   - **Internal FAE Mode (Toggleable in Stage 1 Studio):** Unlocks `internalOnly.mercuryAdvantage` (Quartz-vs-MEMS selling points, competitive battlecard positioning) and local reference PDF audit paths for Mercury Sales & FAE teams.
