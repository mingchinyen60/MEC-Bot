---
name: b2b-component-product-marketing-strategy
description: >-
  End-to-end 6-phase B2B electronic component and semiconductor product-to-market strategy playbook.
  Covers product baseline & technical physics, adjacent technology benchmarking, competitor & datasheet forensics,
  sweet-spot application targeting & OEM battlecards, asset-light ecosystem partner GTM ("Qualify Once, Dual Benefit"),
  and Make-vs-Buy (Private Label vs. Lean In-House R&D) executive decision modeling with mandatory /grill-me Go/No-Go gates.
---

# B2B Electronic Component Product & Marketing Strategy Playbook
# B2B 電子元件產品升級、市場攻防與貼牌自研策略標準作業手冊（可重複使用框架）

> **Dual-Use Format（雙用標準格式）：**
> 1. **Manual Prompt Playbook（通用於任何 AI）：** Copy and paste each phase's Prompt Template into Gemini, ChatGPT, or Claude by filling in the `{VARIABLES}` block below.
> 2. **Native Antigravity Skill（可直接掛載為系統技能）：** To let Antigravity auto-discover and execute this workflow on future product lines (e.g., TCXO, OCXO, SAW, Quartz Crystals, Inductors, Sensors), copy this file to `.agents/skills/b2b-component-product-marketing-strategy/SKILL.md` at your repository root.

---

## 0. End-to-End Methodology Overview（六階段策略全景總覽）

This playbook transforms a raw product catalog page into a **boardroom-ready technical, commercial, ecosystem GTM, and Make-vs-Buy investment plan**—specifically engineered for lean hardware/component teams with constrained R&D and sales headcount.

```mermaid
flowchart LR
    P1["Phase 1<br/>Product Baseline &<br/>Core Physics"] --> G1{{"Gate 1<br/>/grill-me<br/>Audience & Scope"}}
    G1 --> P2["Phase 2<br/>Adjacent Tech<br/>Benchmarking"]
    P2 --> P3["Phase 3<br/>Competitors &<br/>Datasheet Forensics"]
    P3 --> G2{{"Gate 2<br/>Go / No-Go<br/>Upgrade Thesis"}}
    G2 --> P4["Phase 4<br/>Where to Fight &<br/>Named OEM Battlecards"]
    P4 --> G3{{"Gate 3<br/>/grill-me<br/>GTM Partner Scope"}}
    G3 --> P5["Phase 5<br/>System Circuit Scan &<br/>Win-Win Partner GTM"]
    P5 --> G4{{"Gate 4<br/>/grill-me<br/>Make vs. Buy Rules"}}
    G4 --> P6["Phase 6<br/>Private Label vs.<br/>Lean R&D Roadmap"]
```

### Summary of the 6 Phases & Role Personas（六階段角色與核心產出）

| Phase | Chinese Title（繁中階段名） | AI Role Persona（指定專家角色） | Core Strategic Question Answered | Key Output Artifact |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | 產品現況盤點與核心技術原理 | Principal Component Physicist & Product Engineer | What do we actually sell today, and what physical moat protects this technology? | Verbatim Catalog Spec Table + Core Physics Visual |
| **Phase 2** | 鄰近技術對標與物理獨佔區定位 | Senior RF / Hardware Technology Benchmarking Architect | Why does this technology survive against adjacent substitutes (e.g., SAW, Ceramic, SDR)? | Multi-Tech Benchmark Matrix + Log–Log Positioning Map |
| **Phase 3** | 全球競爭格局與規格書鑑識溯源 | Competitive Intelligence Analyst & Reverse-Engineering Detective | Who is exiting, who is leading, and who is actually private-labeling whom? | Tiered Competitor Matrix + Datasheet Forensics Report |
| **Phase 4** | 戰場選擇、標竿客戶與說服話術 | B2B Semiconductor Product Marketing Director (15+ yrs) | Where to fight vs. avoid, which named OEMs to target, and how to beat what they use today? | 2×2 Battlefield Matrix + Named OEM List + Sales Battlecards |
| **Phase 5** | 系統電路掃描與輕資產夥伴聯盟 | 20+ Year System Architect & Ecosystem BD Strategist | With limited headcount, which circuit-neighbor & channel partners enable "Qualify Once, Dual Benefit"? | Interactive Circuit Scanner + 3-Layer Win-Win Partner Table + 90-Day MVP |
| **Phase 6** | 貼牌補缺 vs. 精準自研高層決策包 | VP of Product Management & Strategy Finance Lead | What should we permanently private-label vs. build in-house under strict R&D headcount limits? | Buy-vs-Build Gap Matrix + P0/P1/P2 R&D Roadmap + Financial ROI Model + Risk Governance |

---

## 1. Master Project Input Brief Template（新產品線變數輸入表）

Fill out this block once at the start of any new product-line study (e.g., `OCXO`, `TCXO`, `SAW`, `Power Inductors`, `MEMS Timing`) and reuse the variables across Phases 1–6:

```text
{COMPANY_NAME}             = e.g., Mercury Electronic Ind. Co., Ltd. (MEC)
{PRODUCT_LINE}             = e.g., Monolithic Crystal Filter (MCF) / Ultra-Low-Phase-Noise OCXO
{OWN_CATALOG_URL}          = e.g., https://www.mercury-crystal.com/?action=products&cid=...
{ADJACENT_TECHNOLOGIES}    = e.g., SAW, Piezo-Ceramic, Dielectric Ceramic, BAW/FBAR, Air Cavity, LC, Discrete Crystal
{UPGRADE_HYPOTHESIS}       = e.g., Expand to 3rd Overtone (60–150 MHz) + Wide Temp (-40°C to +85°C / +105°C)
{SUSPECT_COMPETITOR_PDF}   = e.g., https://www.euroquartz.co.uk/media/1318/filters-96smf.pdf (optional for Phase 3B)
{PRIVATE_LABEL_SOURCE_URL} = e.g., https://www.smi-xtal.com/mcf.html (optional for Phase 6)
{RD_CAPACITY_CONSTRAINT}   = e.g., Lean R&D team — max 1–2 concurrent flagship projects
{ORIGIN_COMPLIANCE_RULE}   = e.g., Non-China / NDAA compliant ("Made in Taiwan" or verified "Made in Japan")
{OUTPUT_LANGUAGE}          = e.g., English for technical baseline; zh-Hant (Traditional Chinese) for executive strategy
{DELIVERABLE_FORMAT}       = e.g., Self-contained interactive HTML report with inline SVG infographics & ROI calculator
```

---

## Phase 1: Product Baseline & Core Physics Extraction
## 第一階段：自有產品盤點與核心物理護城河拆解

### Role Persona & Mindset（角色設定）
> **Principal Component Physicist & Applications Engineer** with deep hands-on knowledge of manufacturing limits, datasheet parameters, and real-world circuit integration. Never summarize from marketing fluff—extract exact models, tolerances, impedance/loading conditions, and hidden engineering clues directly from official PDFs.

### Repeatable Prompt Template（可複製提示詞）
```text
Act as a Principal {PRODUCT_LINE} Physicist and Senior Applications Engineer.
Read our product catalog page and all directly linked official PDF datasheets at: {OWN_CATALOG_URL}.

Before executing the full report, run /grill-me to clarify my target audience, comparison breadth, visual style, and output language.

Once aligned, deliver:
1. Complete Verbatim Product Baseline: Extract every series, package dimension, key electrical spec, temperature range, and part numbering rule from the official PDFs (flag any discrepancies between the web table and PDF datasheets).
2. Hidden Engineering Clues: Identify what the specs reveal about intended system architectures (e.g., special test offsets, termination impedances, coupling rules).
3. Core Technology Concept: Explain the physical operating principle clearly for both executives (intuition) and engineers (physics, key trade-offs, and physical scaling ceilings).
```

### Mandatory `/grill-me` Gate 1（第一關卡：對齊目標與格式）
Before running at full speed, confirm these 4 items:
1. **Primary Audience:** Technical deep dive vs. Commercial/Sales enablement vs. Combined technical + commercial brief?
2. **Comparison Scope:** Narrow comparison (2–3 substitutes) vs. Full technology landscape + own-catalog benchmarking?
3. **Output Format:** Self-contained offline HTML report (interactive) vs. Print-friendly whitepaper vs. Slide deck?
4. **Language & Visual Depth:** English / Traditional Chinese / Bilingual + custom diagrams & simulators?

### MCF Worked Example（本次 MCF 實戰成果對照）
- Extracted all **4 series (`MQ`, `49T`, `U1`, `U5`) and 48 official models** from Mercury's 4 PDF datasheets (`10.7–50.85 MHz` fundamental, `-20°C ~ +70°C`).
- Spotted hidden clues directly in the datasheets: guaranteed attenuation at **`-910 kHz`** (`2 × 455 kHz` 2nd-IF image rejection for dual-conversion radios), non-50 Ω `R // C` terminations, and an apparent typo (`2.0 dB` IL on 8-pole `10M12D`).
- Modeled AT-cut trapped-energy physics ($\omega_e < \omega_u$), symmetric/antisymmetric mode splitting ($\Delta f \propto k$), and the mechanical wafer-thinness ceiling (`~50–90 MHz` fundamental → 3rd overtone).

---

## Phase 2: Adjacent Technology Benchmarking（鄰近技術對標與物理獨佔區定位）

### Role Persona & Mindset（角色設定）
> **Senior RF / Hardware Architecture Benchmarking Specialist** who maps where physics gives a technology an **unchallenged monopoly island**—and equally honestly, where adjacent technologies crush it.

### Repeatable Prompt Template（可複製提示詞）
```text
Act as a Senior Hardware Systems Benchmarking Architect.
Benchmark {PRODUCT_LINE} against all relevant adjacent technologies: {ADJACENT_TECHNOLOGIES}.

Deliver:
1. Complete Comparative Matrix: Compare physical mechanism, operating frequency/parameter range, key figure-of-merit (e.g., Unloaded Q, Phase Noise, Drift), fractional bandwidth/accuracy, insertion loss/power handling, temperature stability, footprint, cost tier, and primary system role.
2. Sub-Category Disambiguation: Explicitly split any overloaded industry term that actually covers two distinct technologies (e.g., Piezo-Ceramic IF vs. RF Dielectric Ceramic).
3. Visual Positioning Map (SVG): Plot the two primary physical axes (e.g., Log Frequency vs. Log Fractional Bandwidth) showing each technology's operating island and highlighting {COMPANY_NAME}'s exact current catalog window.
4. Honest Trade-Off Summary & Interactive Selection Advisor: State clearly "Where {PRODUCT_LINE} Wins Decisively" vs. "Where {PRODUCT_LINE} Loses" (including modern digital/IC substitution like Zero-IF / SDR or MEMS).
```

### MCF Worked Example（本次 MCF 實戰成果對照）
- Benchmarked **8 distinct filter technologies** (explicitly separating **Piezo-Ceramic IF** at `455 kHz / 10.7 MHz` from **RF Dielectric Ceramic** at `300 MHz–6 GHz`).
- Mapped the Log–Log **Frequency vs. Fractional Bandwidth Positioning Map**, proving MCF holds an unchallenged physical island at `5–150 MHz` × `0.005%–0.2% FBW` ($Q_u = 10^4\text{–}10^5+$)—and highlighted Mercury's narrower `10.7–50.85 MHz` box inside it, visually exposing the `>51 MHz` expansion gap!

---

## Phase 3: Competitor Landscape & Datasheet Forensics
## 第三階段：全球競爭格局與規格書鑑識溯源

### Role Persona & Mindset（角色設定）
> **Competitive Intelligence Detective & Reverse-Engineering Analyst** who not only lists competitors by tier, but performs **forensic datasheet teardowns** to expose private-label chains, supply-chain exits (EOL waves), pinout traps, and hidden OEM factories.

### Repeatable Prompt Template — Part 3A: Global Tiered Competitor Benchmark
```text
Act as a Competitive Intelligence Analyst for the global {PRODUCT_LINE} industry.
Map the active global supply base into clear strategic tiers (e.g., Tier-1 Japanese/Global Leaders, Western Hi-Rel/Defense Specialists, Regional Taiwan/China Peers, and Exiting/Legacy Pioneers).

For each competitor, document:
- HQ / Manufacturing posture, flagship series names, package footprints, performance ceiling, and target verticals.
- Direct SWOT & Portfolio Gap Analysis benchmarked against {COMPANY_NAME}'s catalog from Phase 1.
- Supply-side consolidation dynamics: Who exited or EOL'd legacy lines, and what pricing/lead-time whitespace did that leave behind?
```

### Repeatable Prompt Template — Part 3B: Forensic Datasheet Teardown（規格書鑑識指令）
```text
I suspect competitor/brand "{SUSPECT_BRAND}" is sourcing or rebranding from another OEM factory.
Read their official PDF datasheet verbatim at: {SUSPECT_COMPETITOR_PDF}.

Perform a forensic teardown:
1. Extract exact package dimensions (L × W × H), pad geometry/pitch, pinout assignment, sealing materials, and every electrical table row verbatim.
2. Hunt for smoking-gun fingerprints: rare/non-standard frequencies or spec values, identical model-naming conventions, negative/unusual matching parameters, missing specs, or copy-paste typos (e.g., wrong header units, repeated test offsets).
3. Cross-match those exact fingerprints against Japanese/Asian/Western OEM catalogs to identify the likely original manufacturer.
4. Translate your forensic findings into 4–5 concrete engineering, product-compatibility (pinout traps!), and commercial lessons for {COMPANY_NAME}.
```

### Mandatory Go / No-Go Gate 2（第二關卡：確認產品升級假設是否成立）
Before investing in marketing strategy (Phase 4), verify:
- [ ] Is supply shrinking faster than core mission-critical demand ("Last Man Standing" thesis)?
- [ ] Do our proposed upgrades (`{UPGRADE_HYPOTHESIS}`) directly unlock verified competitor/market gaps rather than fighting a price-war red ocean?
- [ ] Have we verified mechanical/pinout compatibility for EOL drop-in claims?

### MCF Worked Example（本次 MCF 實戰成果對照）
- Uncovered Murata / Toyocom (Epson) / Kyocera exits and verified Taiwan peer TST's success taking over `73.35 / 109.65 MHz` EOL sockets.
- Forensically tore down **Euroquartz `filters-96smf.pdf`** → discovered verbatim identity with **ECS `ECS-96SMF`** and traced the exact original catalog to **SMI INC. (Saitama, Japan)**!
- Caught two massive engineering lessons: (1) negative terminating capacitance (`-1.0 / -1.2 pF`) at `77–130 MHz` proves external high-Q matching inductors are physically mandatory, and (2) `96SMF 2-Pole` (`#1/#4` IN/OUT) vs. `96SMF 4-Pole / MEC MQ` (`#3/#6` IN/OUT) pad-layout differences must be guarded against!

---

## Phase 4: "Where to Fight", Named OEM Targeting & Sales Battlecards
## 第四階段：戰場選擇、標竿客戶點名與業務攻防話術

### Role Persona & Mindset（角色設定）
> **B2B Semiconductor Product Marketing Director (15+ years)** specializing in industrial, telecom, aerospace, and defense design-in sales. Never deliver vague "Target Telecom & Industrial" slogans—name real global OEMs, diagnose *what technology they use today*, and arm sales reps with quantifiable switching arguments.

### Repeatable Prompt Template（可複製提示詞）
```text
Act as a B2B Semiconductor Product Marketing Director with 15+ years of experience in global design-in marketing.
Assuming {COMPANY_NAME} expands {PRODUCT_LINE} with {UPGRADE_HYPOTHESIS} under a shrinking global supplier base:

Draft an executive marketing strategy in {OUTPUT_LANGUAGE} ({DELIVERABLE_FORMAT}) covering:
1. Structural Market Thesis ("Last Man Standing"): Visualize supply consolidation vs. sticky mission-critical demand.
2. Engineering-to-Commercial Value Bridge: Create clear technical infographics proving WHY {UPGRADE_HYPOTHESIS} unlocks new high-margin sockets (e.g., thermal drift curves, system-level blocking/margin gains).
3. Where to Fight vs. Where NOT to Fight (Interactive 2×2 Matrix): Rank segments by margin/moat vs. win probability, and explicitly define Red Ocean markets to AVOID.
4. Top 5 Target Applications & Named Key OEM Players: For each vertical, list 5–9 real named OEM companies, exact target specs/frequencies, WHAT solution they use today, their concrete pain points, and WHY our upgraded {PRODUCT_LINE} is a better choice.
5. Sales Battlecard (Current Solution vs. Our Upgraded Solution): Provide 1-on-1 objection-handling scripts against the 4 most common incumbent solutions (e.g., Legacy Tier-1 EOL, Adjacent Tech Substitute, Single-Chip Digital/SDR, High-Cost Custom Modules).
6. 18-Month GTM Execution Roadmap: Prioritize flagship hero SKUs, Cross-Reference EOL tools, FAE design-in support (EVBs/S-params), and longevity/supply-chain positioning ({ORIGIN_COMPLIANCE_RULE}).
```

### MCF Worked Example（本次 MCF 實戰成果對照）
- Named **30+ real OEM targets** across 5 verticals: **Public Safety LMR** (Motorola, L3Harris, JVCKENWOOD, Tait, Sepura, Airbus), **SCADA / Railway PTC 220 MHz** (GE Vernova MDS, Schneider Trio, Racom, Wabtec/Meteorcomm), **Aviation ATC 8.33 kHz / Maritime** (Rohde & Schwarz, Jotron, Park Air, Garmin, Collins, Furuno), **Defense / RF Instruments** (Thales, Keysight, Anritsu), and **High-End Ham / Hybrid SDR** (Yaesu, Icom, Elecraft).
- Built bespoke visual illustrations (`mcf_strategy_hero.jpg`, `mcf_extreme_temp.jpg`) + SVG thermal drift & image-rejection infographics + 4-scenario Sales Battlecards.

---

## Phase 5: System Circuit Scan & Asset-Light Ecosystem Partner GTM
## 第五階段：20年系統架構師電路掃描與「一次認證・雙重獲益」夥伴聯盟

### Role Persona & Mindset（角色設定）
> **20+ Year System Architect & Ecosystem Business Development Strategist**. Recognizes the hard commercial truth: **OEMs rarely spend $200K+ re-qualifying a board for one passive/component alone.** The winning lean-team hack is to scan the target application circuit, avoid architectural enemies, and bundle with **active redesign triggers, zero-conflict physical neighbors, and FAE-heavy specialty distributors** so the customer qualifies ONCE and wins TWICE.

### Repeatable Prompt Template（可複製提示詞）
```text
Act as a 20+ year Hardware System Architect and B2B Ecosystem BD Strategist.
Our go-to-market resources are limited, so direct cold-calling alone is too slow. We want to find strategic partners for redesign or EOL replacement so the OEM customer can "qualify once and get dual (or triple) benefits."

Before running at full speed, run /grill-me to clarify:
- Which partner layers we are open to (Active ICs, Complementary Passives, Specialty Distributors/Design Houses),
- Whether to bundle only {PRODUCT_LINE} or also our adjacent internal product lines,
- Preferred partnership business model (EVB/App-Note Co-Marketing vs. Distributor Kitting),
- Where to integrate the output.

Once aligned, deliver:
1. Common System Circuit Scan across all 5 target applications from Phase 4 (Interactive SVG schematic showing exact circuit blocks, typical part numbers, and the real Redesign / EOL Trigger for each vertical).
2. Architectural Conflict Filter: Explicitly warn against partnering with competing architectures (e.g., chips whose core pitch is eliminating our component).
3. Three-Layer Partner Ecosystem Map:
   - Layer 1: Active IC / Chip Vendors driving Redesigns (Reference Design / EVB placement)
   - Layer 2: Zero-Conflict "Physical Neighbors" directly adjacent on the PCB (e.g., matching passives, front-end components)
   - Layer 3: Specialty Distributors / FAE Channel Partners (instant global sales force via EOL Kitting)
4. Comprehensive Win-Win Strategy Matrix Table: Columns = Partner & Layer | Common Circuit Node & Apps | Customer "Qualify Once, Dual Benefit" | Why {COMPANY_NAME} Wins | Why Partner Says YES | Conflict Check | Asset-Light First Step.
5. 90-Day Lean MVP Partnership Playbook (Day 1–30, 31–60, 61–90).
```

### Mandatory `/grill-me` Gate 3（第三關卡：界定聯盟邊界與自身產品範圍）
Confirm before designing the partner plan:
1. **Partner Archetypes:** Active IC reference designs only, complementary passives only, specialty distributors only, or all 3 layers?
2. **Own-Portfolio Scope:** Focus strictly on `{PRODUCT_LINE} + Partner Component` (Dual Benefit), or bundle our other internal lines too (Triple Benefit)?
3. **Commercial Model:** Asset-light technical co-marketing (EVB/App Note) + Distributor Kitting vs. Formal Joint Venture?

### MCF Worked Example（本次 MCF 實戰成果對照）
- Scanned the superheterodyne / hybrid IF-sampling signal chain across all 5 applications and flagged Zero-IF chips as architectural competitors rather than partners.
- Identified **10 concrete Win-Win partners** across 3 layers: **Coilcraft & Würth Elektronik** (zero-conflict matching inductor neighbors needed on BOTH sides of every 3rd-OT MCF!), **Mini-Circuits** (makes mixers/LNAs/transformers, zero quartz MCF conflict!), **ADI** (`LTC5510`/`AD9649` high-IP3 mixer & IF-sampling ADC team), **Johanson/Knowles DLI**, **Temwell (Taiwan helical partner)**, and **RFMW / Richardson RFPD / CODICO / Macnica**!
- Designed a **90-Day MVP** starting with the easiest zero-conflict win (`Coilcraft/Würth 50 Ω Matching EVB` → `RFMW/CODICO EOL Kitting` → `Mini-Circuits/ADI App Notes`).

---

## Phase 6: Private-Label (Buy) vs. Lean In-House R&D (Build) Executive Decision Package
## 第六階段：貼牌補缺（Buy）vs. 精準自研（Build）高層最終審核決策包

### Role Persona & Mindset（角色設定）
> **VP of Product Management & Corporate Strategy Finance Lead** preparing a final-review investment memo for the CEO/Board. Ruthlessly protects scarce R&D engineering capacity (`{RD_CAPACITY_CONSTRAINT}`), prevents reinventing low-volume long-tail SKUs, models realistic blended gross margins & NRE payback, and locks down commercial/supply-chain governance risks.

### Repeatable Prompt Template（可複製提示詞）
```text
Act as a VP of Product Management and Strategy Finance Lead preparing a Final-Review Executive Decision Package.
Read our candidate private-label partner's catalog and linked PDF datasheets verbatim at: {PRIVATE_LABEL_SOURCE_URL}.

Before building the roadmap, run /grill-me to align on:
- Strategic role of private labeling (Permanent Long-Tail Division of Labor vs. Temporary Bridge vs. Hybrid),
- Origin/Compliance assumption ({ORIGIN_COMPLIANCE_RULE}),
- Exact internal R&D bottleneck & parallel project cap ({RD_CAPACITY_CONSTRAINT}),
- Financial modeling depth required for executive sign-off.

Once aligned, deliver:
1. Full Portfolio Gap-Fill Matrix: Compare {COMPANY_NAME} Today vs. Immediate Private-Label Expansion (verbatim SKU counts, frequencies, packages, temp limits) vs. Remaining Unfilled Gaps (= Must-Do In-House R&D).
2. Strict P0 / P1 / P2 Internal R&D Prioritization: Sequence internal projects respecting our parallel-project cap, focusing strictly on high-margin flagship gaps the private-label partner CANNOT fill.
3. 24-Month Dual-Track Product Roadmap (SVG Swimlane Gantt): Track A (Private-Label Fast Gap Fill) running in parallel with Track B (Sequenced Lean In-House R&D with clear milestones).
4. Buy-vs-Build Financial Model & Interactive ROI Simulator: Compare NRE, Time-to-Market, Gross Margin, Avoided Long-Tail NRE Capital, Blended Margin, and Payback Months.
5. Executive Risk Governance Checklist: Explicitly address Country-of-Origin (CoO) & anti-relocation clauses, Anti-Bypass / Value-Add Differentiation (why customers buy from us instead of going direct to the OEM), EOL/LTB protection, and Mechanical/Pinout Compatibility Traps.
```

### Mandatory `/grill-me` Gate 4（第四關卡：高層投資與風險假設鎖定）
Confirm before finalizing the financial & R&D roadmap:
1. **Private-Label Horizon:** Permanent long-tail outsourcing vs. 12–18 month bridge to full in-house manufacturing?
2. **Origin / Geopolitical Assumption:** Verified Made-in-Japan/Non-China across all SKUs vs. bifurcated market routing?
3. **R&D Bottleneck:** Headcount cap (max 1–2 concurrent projects), specific process yield bottleneck, or CapEx/tooling bottleneck?
4. **Financial Review Depth:** Full Margin/NRE/Payback model + Risk Governance vs. lightweight product roadmap?

### MCF Worked Example（本次 MCF 實戰成果對照）
- Extracted SMI's 3 PDFs (`96smf2pole.pdf`, `96smf4pole.pdf`, `38smf.pdf` — **100+ SMD models**) and proved SMI is the literal master factory behind Euroquartz/ECS `96SMF`.
- **Long-Tail Buy (SMI):** Instantly filled `14.575–150 MHz` 2-Pole (66 SKUs), `21.4–90 MHz` 4-Pole (34 SKUs, pin-compatible with Mercury `MQ`), and `38SMF` (`3.8×3.8 mm`), saving `~$900K+` in avoided long-tail R&D NRE.
- **Must-Do Build (Mercury, max 1–2 concurrent projects):**
  - **P0 (M1–M9):** `-40°C ~ +85°C` wide-temp platform (SMI caps at `-30/+80°C`) + **`73.35 MHz 4-Pole 7050`** (missing from SMI's 4-pole catalog!).
  - **P1 (M9–M16):** **`109.65 MHz 4-Pole 7050`** wide-temp + existing `49T/U1/U5` **6–8 Pole** wide-temp upgrade (SMI has zero 6–8 pole / zero thru-hole).
  - **P2 (M16–M24):** `-40/+105°C` DO-160/MIL screening + `5032` 4-Pole high-IF miniaturization.
- Built an interactive **Buy-vs-Build Financial ROI Simulator** + **4 Risk Governance Clauses** (Japan CoO & anti-`SMI-CHINA` transfer clause, EVB/S2P anti-bypass moat, 18–24 month LTB clause, and `96SMF` 2P vs. 4P pinout guardrails).

---

## Cross-Cutting Execution Standards（跨階段高品質防呆標準）

Apply these non-negotiable guardrails every time you run this playbook on a new product line:

1. **Datasheet-First Anti-Hallucination Rule（強制讀原廠 PDF 原文）：**
   - Always browse and read actual vendor PDFs rather than relying on search snippets alone.
   - Verify exact dimensions, pad numbering/pinouts, operating temp limits, and impedance/loading specs—and flag vendor typos or web-vs-PDF mismatches explicitly.
2. **Never Skip `/grill-me` Before Strategic Pivots（關鍵轉折必做需求校準）：**
   - Always pause at Gates 1, 3, and 4 to verify audience, product-bundle scope, origin assumptions, and R&D headcount caps. One 60-second clarification prevents hours of off-target strategy.
3. **Visual & Interactive Executive Output Standard（高層簡報級視覺標準）：**
   - When generating HTML reports, build **single-file or clean local-asset interactive HTML** (Light/Dark toggle, Print/PDF CSS, interactive filter tables, inline SVG technical charts, and live ROI/parameter simulators).
   - If generating bespoke editorial illustrations (hero ecosystem or environmental endurance visuals), enforce **strictly zero text inside generated images** and place crisp HTML/SVG labels over them so typography is always razor-sharp in both English and Traditional Chinese.
4. **Boardroom Final-Review Readiness Checklist（高層審核十項檢核表）：**
   - [ ] Own baseline catalog extracted verbatim (model count, exact ceilings, hidden clues).
   - [ ] Physical moat vs. adjacent/digital substitutes proven quantitatively (not opinion).
   - [ ] Supply-side exits/EOL opportunities verified with named competitors.
   - [ ] "Where NOT to Fight" explicitly defined to protect margin and headcount.
   - [ ] Named real OEM targets + what they use *today* + tailored objection battlecards.
   - [ ] Ecosystem partners checked for **zero architectural conflict** + clear "Why Partner Says YES".
   - [ ] Buy (Private Label) vs. Build (In-House) strictly separated by real catalog gaps.
   - [ ] Internal R&D sequenced (P0 → P1 → P2) within actual team capacity limits.
   - [ ] Financial economics modeled (NRE, Time-to-Market, Blended Margin, Payback).
   - [ ] Commercial governance risks covered (Country of Origin, Anti-Bypass, LTB/EOL, Pinout Compatibility).
