# Mercury Electronic (mercury-crystal.com) — Product Families & Part-Number Naming Rules

**Source Basis:** Full crawl of all 6 product categories on `https://www.mercury-crystal.com/?action=products-list` (286 catalog table entries) cross-verified against 23 downloaded PDF datasheets (3–8 representative PDFs per family).  
**Perspective:** Database Analyzer / Product Data Management (PDM) & Engineering Spec-In Schema Audit.

---

## 1. Portfolio Summary (6 Families, 286 Catalog Entries)

| Product Family | Category URL Param | Web Entries | Primary Prefix / Root Token | Frequency Span | Package Span (mm) | Primary Output Logic |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **1. Quartz Crystal** | `cid=RKTJM9R34E` | 21 | `X`, `MJ`, `MQ`, `M49`, `MP`, `H49`, `HUS`, `U`, `T` | 32.768 kHz; 1.8–200 MHz | 1.6×1.2 SMD to 12.9×4.5 / DIP / Cylinder | Passive Resonator (AT/BT/SL/XT-Cut) |
| **2. Clock Oscillator (XO)** | `cid=67W2N6NVCE` | 154 | `[V]H...`, `[V]SWO` | 27.3 kHz–2,100 MHz | 2.0×1.6 SMD to 20.2×12.8 DIP | CMOS, LVDS, LVPECL, HCSL, LPHCSL, CML, True Sine |
| **3. VCXO** | `cid=DHDEZSLW7W` | 43 | `[V]G...` | 1.25–2,100 MHz | 2.5×2.0 SMD to 20.2×12.8 DIP | CMOS, LVDS, LVPECL, HCSL, CML |
| **4. TCXO / VCTCXO** | `cid=W9RRDGLZ39` | 52 | `M...` (TCXO) / `VM...` (VCTCXO) | 32.768 kHz; 1.25–2,100 MHz | 2.05×1.65 SMD to 20.2×12.8 DIP | Clipped Sine, CMOS, LVDS, LVPECL, HCSL, CML |
| **5. OCXO** | `cid=DTLZ6EKKVT` | 12 | `OC...` | 5–40 MHz (spec examples up to 100 MHz) | 9.7×7.5 SMD to 36.3×27.2 DIP | Square Wave (`T`), True Sine (`E`), Clipped Sine (`S`) |
| **6. Crystal Filter (MCF)** | `cid=JDN3LF7S2J` | 4 | `[Freq]MQ...` (SMD), `[Freq]M...` (DIP) | 10.7 / 21.4 / 21.7 / 45.0 / 50.85 MHz | 7.0×5.0 SMD; 7.8×3.1 & 11.5×4.5 DIP | Monolithic 2/4/6/8-Pole Bandpass |

---

## 2. Universal Dimension, Pad-Count, Output-Logic & Feature Token Dictionary

From a database-normalization standpoint, Mercury encodes **dimensions**, **pad counts**, **output waveforms**, and **specialty architectures** using mostly consistent atomic tokens—with several legacy exceptions documented in Section 4.

### A. Package Dimension & Pad-Count Encoding
| Token | Dimensions (L × W, mm) | Mount Type | Pad/Pin Suffix Rule | Examples |
| :--- | :--- | :--- | :--- | :--- |
| `11` | 1.6 × 1.2 (1612) | SMD 4-pad | 2 digits = 4-pad | `X11` |
| `21` | 2.0 × 1.6 (2016) | SMD 4/6-pad | `+6` = 6-pad (`216`) | `X21`, `H21`, `HPWH216`, `(V)M21S` |
| `2012` / `3215` | 2.0 × 1.2 / 3.2 × 1.5 | SMD 2-pad (kHz) | Full 4-digit metric code | `X2012`, `X3215` |
| `22` | 2.5 × 2.0 (2520) | SMD 4/6-pad | `+6` = 6-pad (`226`) | `X22`, `H22`, `HY22`, `G226`, `(V)M22S` |
| `32` | 3.2 × 2.5 (3225) | SMD 4/6/8/10-pad | `+6` = 6-pad (`326`); `+8` = 8-pad (`328`) | `X32`, `H32`, `HDK326`, `HCJFN328`, `MER32T` |
| `53` / `MJ` | 5.0 × 3.2 (5032) | SMD 4/6/8-pad | `+6` = 6-pad (`536`); `+8` = 8-pad (`538`) | `MJ` (Xtal), `H53`, `G536`, `HPJFN538`, `(V)M53S` |
| `57` / `572` / `SWO` / `MQ` | 7.0 × 5.0 (7050) | SMD 4/6/8-pad | `572` = alternate/taller 7050; `+6`/`+8` pads | `MQ` (Xtal/MCF), `SWO`, `HY57`, `HM572`, `H_576`, `H_578` |
| `8` / `9` / `14` / `15` / `39` | 12.8×12.8 / 20.2×12.8 / 18.4×11.7 | Thru-Hole DIP | Legacy half-size (`8`/`9`) & full-size (`14`/`15`) | `H8`, `H14`, `G8`, `G14`, `(V)M8S`, `(V)M14T` |
| `T26` / `T38` | Ø2.0×6.0 / Ø3.0×8.0 | Thru-Hole Cylinder | Diameter (`2`/`3`) + Length (`6`/`8`) | `T26`, `T38` (32.768 kHz) |
| `OC12` / `OC13` / `OC14` / `OC18` / `OC19` / `OC32` / `OC41` / `OC51` | 25.4×22.1 down to 9.7×7.5 | SMD & DIP OCXO | Arbitrary 2-digit mechanical case code | `OC13T` (25.4² DIP), `OC51S` (9.7×7.5 SMD) |

### B. Output Waveform / Logic Codes
| Code | Output Waveform | Placement in Part Number | Families Used |
| :--- | :--- | :--- | :--- |
| `T` | CMOS / Square Wave | Infix `[3]` in `H_QN`/`H_JFN`/`G_JFN`; Suffix after pkg in `TCXO`/`OCXO` | Clock Osc, VCXO, TCXO (`(V)M32T`, `MER32T`), OCXO (`OC13T`) |
| `S` | Clipped Sine Wave | Suffix after package in `TCXO`/`OCXO` | TCXO (`(V)M21S`), OCXO (`OC51S`) |
| `E` | True Sine Wave | Suffix after package in `OCXO` (also `HS` for TH XO) | OCXO (`OC12E`, `OC13E`, `OC32E`) |
| `P` | LVPECL Differential | Infix `[2]`/`[3]` in XO/VCXO (`HP...`, `GP...`); Suffix in Diff TCXO (`(V)MJF...P`) | Clock Osc, VCXO, Diff TCXO |
| `D` | LVDS Differential | Infix `[2]`/`[3]` in XO/VCXO (`HD...`, `GD...`); Suffix in Diff TCXO (`(V)MJF...D`) | Clock Osc, VCXO, Diff TCXO |
| `C` | HCSL Differential | Infix `[2]`/`[3]` in XO/VCXO (`HC...`, `GC...`); Suffix in Diff TCXO (`(V)MJF...C`) | Clock Osc, VCXO, Diff TCXO |
| `CL` | LPHCSL (Low-Power HCSL) | Infix in `HCLK` | Clock Osc (`HCLK226`–`576`) |
| `Q` | CML Differential | Infix in `HQJFN`/`GQJFN`; Suffix in `(V)MJF...Q` | Clock Osc, VCXO, Diff TCXO |

### C. Oscillator Architecture / Feature Sub-Series Codes (Clock Osc, VCXO, TCXO)
| Token | Engineering Meaning / Key Differentiator | Representative Series | Key Spec Highlight (from PDFs) |
| :--- | :--- | :--- | :--- |
| *(none)* | Standard CMOS / Standard VCXO / Standard TCXO | `H21`–`SWO`, `G226`–`G576`, `(V)M21S`–`M572S` | Cost-effective mainstream line |
| `A` / `UA` | kHz / Ultra-Low Current (32.768 kHz) | `HA22`–`57`, `HUA22`–`57` | `HUA`: **6 µA typ @ 1.2V**, continuous `1.2V–3.3V` |
| `U` | Ultra-Low Supply Voltage | `HU22`–`57` | **1.0V / 1.2V** CMOS, 1.0–1.3 mA typ, 0.75 ps jitter |
| `Y` | Wide Temp / **AEC-Q Automotive Grade** | `HY22`–`57` | **-40°C to +125°C**, 150 fs typ jitter, -161 dBc/Hz @ 100kHz |
| `JN` | Ultra-Low Phase Noise CMOS | `HJN22`–`57` | Low phase-noise single-ended CMOS |
| `M` (`HM_B`/`C`/`D`) | EMI Reduction / **Spread Spectrum (SSXO)** | `HM22_D`–`HM572_D` | Up to **18 dB EMI reduction**, ±0.0625% to ±2.0%, -40 to +105°C |
| `K` | Fundamental / No-PLL Differential | `HPK`, `HDK`, `HCK`, `HCLK` | 200 fs typ (180 fs LPHCSL), 13.5–220 MHz |
| `EK` | **Superb Phase Noise Differential** (Noise-improved `K`) | `HPEK`, `HDEK`, `HCEK` | **98 fs typ jitter** @ 156.25 MHz, -157 dBc/Hz @ 10 MHz, up to +105°C |
| `JK` / `RK` / `WH` | High-Freq / Wide-Amplitude / 2016-Mini Differential | `HPJK`, `HCRK`, `HDWH216` | Up to 250–312 MHz; 2.0×1.6 mm differential (`WH216`) |
| `QN` | Low-Jitter PLL Differential / CMOS (`Q` family `N` series) | `HDQN`, `GPQN`, `(V)MQN` | 10–1,500 MHz, 0.6 ps typ jitter |
| `QF` / `C*QF` | Quick-Turn Programmable / Multi-Freq Switchable (`C`) | `HDQF`, `HCDQF`, `GDQF`, `(V)MQF` | 10–1,500 MHz; `C` prefix = frequency switchable |
| `TF` | Quick-Turn Programmable Low-Cost CMOS | `HTF21`–`57`, `(V)MTF326T` | 1–200 MHz (XO) / 1–125 MHz (TCXO) |
| `JFN` / `JF` | **Flagship Ultra-Low-Jitter Quick-Turn (Next-Day Samples)** | `H_JFN`, `G_JFN`, `(V)MJF` | **150 fs typ** (XO/VCXO) / **250 fs typ** (TCXO), **up to 2,100 MHz** |
| `E` / `ER` (in TCXO) | 32.768 kHz µA Digital-TCXO (D-TCXO) | `ME21T`, `ME32T`, `MER32T` | `MER32T`: **0.8 µA typ @ 1.8V**, ±5 ppm (-40 to +85°C), `1.8V–5.0V` |
| `-AB` | Adapter Board package variant (TCXO) | `(V)M53S-AB`, `(V)M57S-AB` | Thinner/footprint-compatible PCB interposer |

---

## 3. Exact Part-Number Grammars by Product Family (Verified via 23 PDFs)

### Family 1A: MHz Quartz Crystals (AT/BT/SL-Cut)
*Verified PDFs:* `X11`, `X32` (covers `X11`–`X32`, `MJ`, `MQ`, `M49`, `ML49`, `MP4/5/24/25`, `H49`, `HUS/L`, `U1/U5`)
```text
Format:  [1:Holder] - [2:Freq(MHz)+Cut] - [3:CL+Opt] - [4:Tol(ppm)] / [5:Stab(ppm)][6:TempCode] ( / [7:SpecialTemp or ESR] )
Example: X32-26.000-16-30/30X/20R
         H49-40.000A3-12-30/30X
```
- `[2]` Cut/Overtone suffix: blank = AT Fund; `A3` = AT 3rd OT; `A5` = AT 5th OT; `B` = BT Fund; `SL` = SL Fund.
- `[3]` Load Capacitance: `S` = Series, or integer `8`–`32` pF; mechanical options (`V`=vinyl sleeve, `K`/`G`=3rd lead, `I`=insulator, `R`=on reel).
- `[6]` Temp Code: `W`(0~50), `X`(-10~60), `Y`(-20~70), `F`(-30~70), `G`(-10~80), `H`(-30~85), `I`(-40~85), `J`(-40~90), `K`(-40~105), `L`(-40~125), `M`(-55~105), `N`(-55~125).
- `[7]` Optional custom temp (`-20+60`) or ESR cap (`20R` = 20 Ω max).

### Family 1B: 32.768 kHz Tuning-Fork Crystals
*Verified PDF:* `X3215` (covers `X2012`, `X3215`, `T26`, `T38`)
```text
Format:  [1:Holder] - [2:Freq("32.768K")] - [3:CL(7|9|12.5)] ( - [4:Tol(""|10|5)] )
Example: X3215-32.768K-12.5-5   (blank [4] = ±20 ppm)
```

### Family 2A: CMOS Clock Oscillators (`H`, `HU`, `HY`, `HA`, `HUA`)
*Verified PDFs:* `H32`, `HU22`, `HY32`, `HUA32`
```text
Format:  [1:Vdd][2:Holder] - [3:StabCode][4:OE("T"|"")] - [5:Freq] ( -S for 50±5% duty )
Example: 3SWO-DT-25.000
         3HY32-K50T-24.000
         10HU57-DT-25.000
         12V3HUA57-DT-32.768K
```
- `[1]` Voltage: `10`=1.0V, `12`=1.2V, `18`=1.8V, `25`=2.5V, `3`=3.3V, `5`=5.0V, `12V3`=1.2–3.3V.
- `[3]` Stability/Temp:
  - `-20~+70°C`: `A`(±25), `B`(±50), `C`(±100), or `C<n>` (e.g., `C15`).
  - `-40~+85°C`: `D`(±25), `E`(±50), `F`(±100), or `F<n>` (e.g., `F30`).
  - `-40~+105°C`: `G`(±25), `H`(±50), `J`(±100), or `J<n>` (e.g., `J80`).
  - `-40~+125°C` (Car Grade `HY`): `K50`(±50), `K100`(±100), or `K<n>` (e.g., `K40`).

### Family 2B: Spread Spectrum Clock Oscillators (SSXO — `HM_D`)
*Verified PDF:* `HM53_D`
```text
Format:  [1:Vdd][2:Holder] - [3:Stab(E|H)][4:OE("T")] - [5:Freq][6:Group("D")] - [7:SpreadCode]
Example: 18V3HM22-ET-20.000D-C1.0    (Center spread ±1.0%)
         18HM572-HT-125.000D-D0.25   (Down spread -0.25%, -40 to +105°C)
```

### Family 2C: Differential Clock Oscillators (`H_K`, `H_EK`, `H_JFN`)
*Verified PDFs:* `HDK326`, `HCEK326`, `HPJFN538`
```text
Format:  [1:Vdd][2:OscType("H")][3:OutLogic][4:Series][5:Pkg+Pads][6:OEPad(1|2)] - [7:StabCode] - [8:Freq]
Example: 25HCK5361-C15-125.000    (HCSL, 5032 6-pad, OE on Pad 1)
         3HCEK5361-H-156.250      (Superb Phase Noise 98 fs, -40~+105°C)
         3HPJFN3281-D-250.000     (LVPECL, JFN, 3225 8-pad, OE on Pad 1)
```

### Family 3: VCXO (`G`, `G_QN`, `G_JFN`)
*Verified PDFs:* `G326`, `GDQN536`, `GCJFN578`
```text
Format:  [1:Vdd][2:Holder/Series+Pkg] - [3:StabCode] - [4:PullRange][5:RangeQual(M|N|T)] - [6:Freq]
Example: 3G576-D-80T-27.000
         3GPQN576-E-100N-622.080
         3GPJFN578-E-150N-644.530
```
- `[5]` Pulling Range Qualifier: `M` = Maximum, `N` = Minimum, `T` = Typical (±20%).

### Family 4: TCXO / VCTCXO (`(V)M`, `MER32T`, `(V)MJF`)
*Verified PDFs:* `(V)M21S`, `MER32T`, `(V)MJF538D`
```text
Format:  [1:Holder("M"|"VM"+Pkg/Series)][2:Waveform(S|T|P|D|C|Q)][3:Vdd] - [4:Freq] - [5:Stab(ppm)] / [6:Temp(min+max)] ( - [7:AB] )
Example: VM21S3-10.000-1.5/-20+70
         VM57S33-10.000-1.0/-20+70-AB
         MER32T33-32.768K-5.0/-40+85
         MJF326D33-156.250-1.0/-20+70
```
- **Crucial Structural Shift:** Unlike XO/VCXO, TCXO puts **Voltage AFTER Holder+Waveform** (infix `[3]`), uses **explicit numeric stability** (`1.0`, `1.5`, `5.0` ppm) instead of letter codes (`A`–`K`), and uses **explicit temperature string** (`-40+85`)!

### Family 5: OCXO (`OC`)
*Verified PDFs:* `OC13T`, `OC12E`, `OC51S`
```text
Format:  [1:Holder("OC"+2-digit)][2:Waveform(T|E|S)][3:Vdd(3|5)] - [4:Freq] - [5:Stab(ppb)] / [6:Temp(min+max)]
Example: OC14T5-5.000-10/-40+85
         OC51S3-10.000-30/-20+70
         OC12E3-10.000-200/0+70
```
- Notice `[5]` is in **±ppb** (parts per billion), whereas TCXO `[5]` is in **±ppm**.

### Family 6: Monolithic Crystal Filter (MCF — `MQ`, `49T`, `U1`, `U5`)
*Verified PDFs:* `MQ`, `49T`, `U1`
```text
SMD Format:  [1:FreqCode][2:Pkg("MQ")][3:PassBW(kHz)][4:Poles(A=2|B=4)]
Example:     45MQ15B   (45.000 MHz, 7050 SMD, ±7.5 kHz, 4 poles)

DIP Format:  [1:FreqCode][2:"M"][3:PassBW(kHz)][4:Poles(A=2|B=4|C=6|D=8)][5:Holder(49T|U1|U5)] ( / [6:Temp] )
Example:     10M15A49T (10.700 MHz, ±7.5 kHz, 2 poles, 49T)
             21M15DU5  (21.400 MHz, ±7.5 kHz, 8 poles, U5)
```

---

## 4. Database Analyzer Findings: Schema Collisions, Anomalies & PDM Risks

A database/ERP engineer or distributor (DigiKey/Mouser/Octopart) ingesting Mercury's part numbers will hit **6 concrete schema hazards** discovered across the 23 datasheets:

1. **Critical Voltage Code Collision (`"3"` = 3.3V vs. 3.0V):**
   - In **Clock Oscillators**, **VCXOs**, and **OCXOs**, voltage code `"3"` means **+3.3V**.
   - In **TCXOs / VCTCXOs** (`(V)M21S`, `MER32T`), `"3"` means **+3.0V** and `"33"` means **+3.3V**!
   - *Internal contradiction inside a single PDF:* On `GTQN/GPQN/GDQN` VCXO (PDF `2025100813012290847TA3YNUST.pdf`), **Page 1** says `+3.3V ± 5% (voltage code "33")`, whereas **Page 2** Part Number Format says `"3" for 3.3V` and shows `3GPQN576`!
   - *Internal contradiction inside `MER32T` PDF:* **Page 1** lists `+5.0V` as code `"50"`, whereas **Page 2** Part Number Format lists `"5" stands for +5.0V`!
2. **Inconsistent Field Order (Prefix vs. Infix Voltage & Frequency):**
   - **XO & VCXO:** `[Voltage][Family]...[Freq]` (Voltage is prefix, Frequency is last).
   - **TCXO & OCXO:** `[Family][Waveform][Voltage]-[Freq]-[Stab]/[Temp]` (Voltage is infix, Frequency is middle).
   - **Quartz Crystal:** `[Holder]-[Freq]-[CL]-[Tol]/[Stab][Temp]` (No voltage, Frequency is 2nd).
   - **Crystal Filter:** `[Freq][Holder/M][BW][Poles]` (Frequency is prefix!).
   - *Impact:* No single regex or ERP parser works across families; buyers cannot intuitively construct part numbers without downloading PDFs.
3. **Temperature Code Overloading (`F`, `H`, `K`, `M`, `X`):**
   - In **Crystals**, `K` = `-40~+105°C` and `L` = `-40~+125°C`, `H` = `-30~+85°C`.
   - In **Clock Oscillators**, `H` = `±50 ppm @ -40~+105°C`, `K50` = `±50 ppm @ -40~+125°C`, `F` = `±100 ppm @ -40~+85°C` (whereas in Crystals `F` = `-30~+70°C`).
4. **Hidden `OC13E` & `HUA` Website Metadata Errors:**
   - Web table for `OC13E` lists `Square Wave`, while the image `alt` and PDF confirm `True Sine Wave`.
   - Web table for `HUA53`/`HUA57` carries copy-pasted `alt="3225"` attributes.
   - Automotive application page omits `HY` series entirely despite `HY` being the ONLY AEC-Q filter match on the website.
5. **Typos Inside Official Datasheets & Web Tables:**
   - Web tables: `Crystal Uint`, `Load Capaciator`, `Temp. Stabilit`, `Featues`.
   - Datasheets: `seires` (repeated across H32/HY32/HU22/HUA32), `COMS` instead of `CMOS` (`G_JFN` page 2), `Dimemsions`, `Cutting monthod`, `Comlipiant`, `Thru - Hole Tpye`, `Ultra Low Curren`, `Current with Output Disabie`.
6. **Zero Public HTML Part-Number Builder or Structured Parametric Database:**
   - Every ordering rule is trapped inside multi-page PDFs (under `/upload/`, which `robots.txt` blocks Googlebot from crawling!), preventing engineers and AI tools from constructing valid Mercury orderable part numbers.
