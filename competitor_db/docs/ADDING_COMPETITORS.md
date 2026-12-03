# Playbook: Adding New Competitors to the Mercury Cross-Reference Database

This database was designed so Mercury Engineering & Business Development can add **Epson**, **Abracon**, **Kyocera AVX**, **Taitien**, **ECS Inc.**, **IQD**, **Jauch**, or **Murata** in **under 15 minutes** without rewriting the chatbot UI or core scoring engine.

---

## Step 1 — Create a New Vendor JSON File

Create `competitor_db/vendors/<vendor_id>.json` (e.g., `competitor_db/vendors/epson.json`) following [`competitor_db/schema/competitor_product.schema.json`](../schema/competitor_product.schema.json):

```json
{
  "schemaVersion": "1.0.0",
  "vendor": {
    "id": "epson",
    "name": "Epson",
    "fullName": "Seiko Epson Corporation",
    "aliases": ["Epson", "Seiko Epson", "Toyocom", "愛普生"],
    "technology": "Quartz",
    "website": "https://device.epson.com",
    "headquarters": "Suwa, Nagano, Japan",
    "positioning": "Tier-1 global quartz leader with strong 32.768 kHz RTC, automotive AEC-Q200 crystals, and programmable SG-8018 oscillators.",
    "generalCrossNotes": [
      "Quartz-to-Quartz drop-in across standard 1612/2016/2520/3225/5032/7050 ceramic packages.",
      "Verify Epson SG-8018 programmable output frequency & jitter vs. Mercury H (volume) or HTF (quick-turn programmable)."
    ],
    "decoderType": "generic"
  },
  "series": [
    {
      "id": "epson-sg-8018ca",
      "series": "SG-8018CA",
      "aliases": ["SG-8018CB", "SG-8018CE", "SG-8018CG", "SG8018"],
      "technology": "Quartz",
      "category": "Clock Oscillator",
      "subCategory": "Programmable CMOS XO",
      "status": "Active",
      "frequency": "0.67 ~ 170 MHz",
      "freqRangesMHz": [{ "min": 0.67, "max": 170 }],
      "packages": [
        { "dimCode": "7050", "dimensions": "7.0 x 5.0 (H: 1.30 mm)", "lengthMm": 7.0, "widthMm": 5.0, "heightMm": 1.30, "pins": 4, "mountType": "SMD", "vendorCode": "CA" },
        { "dimCode": "5032", "dimensions": "5.0 x 3.2 (H: 1.10 mm)", "lengthMm": 5.0, "widthMm": 3.2, "heightMm": 1.10, "pins": 4, "mountType": "SMD", "vendorCode": "CB" },
        { "dimCode": "3225", "dimensions": "3.2 x 2.5 (H: 1.00 mm)", "lengthMm": 3.2, "widthMm": 2.5, "heightMm": 1.00, "pins": 4, "mountType": "SMD", "vendorCode": "CE" },
        { "dimCode": "2520", "dimensions": "2.5 x 2.0 (H: 0.70 mm)", "lengthMm": 2.5, "widthMm": 2.0, "heightMm": 0.70, "pins": 4, "mountType": "SMD", "vendorCode": "CG" }
      ],
      "voltages": ["1.8", "2.5", "3.3"],
      "outputs": ["CMOS"],
      "stabilityPpmOptions": [50],
      "stabilityPpbOptions": [],
      "minTempC": -40,
      "maxTempC": 105,
      "jitterFsTyp": null,
      "powerTyp": "4.5 mA typ",
      "loadCapPfOptions": [],
      "pullRangePpm": null,
      "aecQ": null,
      "pinout": "4-pad std: Pin1=OE/ST, Pin2=GND, Pin3=OUT, Pin4=VDD",
      "keyFeatures": "Programmable quartz CMOS oscillator across 2520/3225/5032/7050",
      "tags": ["quartz", "smd", "cmos", "programmable", "quick-turn", "105c"],
      "applications": {
        "verticals": ["industrial", "consumer", "medical"],
        "subApplications": ["Industrial Controllers & Prototyping", "Embedded MCU/FPGA Reference Clocks"],
        "targetInterfaces": ["MCU Main Clock", "Ethernet PHY"],
        "designWinDrivers": "Fast programmable frequency turnaround without custom quartz blank lead time."
      },
      "crossGuidance": {
        "preferredMercurySeries": ["HTF22", "HTF32", "HTF53", "HTF57", "H22", "H32", "H53", "SWO"],
        "defaultPriority": ["quick-turn"],
        "dropInCaveats": ["Direct 4-pad drop-in: SG-8018CG->HTF22/H22, CE->HTF32/H32, CB->HTF53/H53, CA->HTF57/SWO."],
        "mercuryAdvantageInternal": "Use HTF programmable series to match Epson SG-8018 fast delivery, or migrate to Mercury H-series at volume to cut unit cost.",
        "knownGapConditions": []
      },
      "sourceRef": {
        "datasheetUrl": "https://device.epson.com/",
        "localPdf": "sources/epson/epson_SG-8018.pdf",
        "verifiedDate": "2026-12-03"
      }
    }
  ]
}
```

---

## Step 2 — (Optional) Save Local Audit PDFs

Place verified vendor PDFs under `competitor_db/sources/<vendor_id>/` and point `sourceRef.localPdf` to `"sources/<vendor_id>/<filename>.pdf"`.  
*Never upload `competitor_db/sources/` to the public website.*

---

## Step 3 — (Optional) Register a Custom MPN Decoder

Out of the box, any vendor series with `length >= 3` characters (e.g., `SG-8018CA`, `FA-238`, `ABM8`, `ASE`, `CX3225GB`, `OZ`, `OX`) is **automatically matched** by the generic schema-driven lookup in `mercury_competitor_cross.js`!

If you also want deep full-MPN suffix decoding (e.g., extracting exact load capacitance, voltage, or temp code from Epson `FA-238 24.0000MB-C3` or Abracon `ABM8-24.000MHZ-B2-T`), simply register a plugin decoder without touching core code:

```javascript
MercuryCompetitorCross.registerVendorDecoder('epson', function (raw, ctx) {
  const m = raw.match(/\b(SG-8018(?:CA|CB|CE|CG)|FA-238A?|FC-135)\b/i);
  if (!m) return null;
  const hit = ctx.findSeriesByName(m[1]);
  if (!hit) return null;
  // Parse vendor-specific suffixes into `extracted` and return ctx.buildCrossResult(...)
});
```

---

## Step 4 — Validate, Recompile & Sync to Chatbot

Run one PowerShell command from the workspace root:

```powershell
powershell -ExecutionPolicy Bypass -File chatbot\sync_competitor_db.ps1
```

This automatically:
1. Validates your new JSON against required schema fields.
2. Verifies **every single `preferredMercurySeries`** exists in `chatbot/mercury_catalog.js` (catches typos immediately!).
3. Verifies `localPdf` paths on disk.
4. Recompiles `competitor_db/mercury_competitor_db.js`, `chatbot/mercury_competitor_db.js`, and `competitor_db/competitor_db_compiled.json`.

---

## Recommended Next Vendors Roadmap

*(Completed: **SiTime**, **TXC**, **NDK**, **Abracon**, **Taitien**, **Kyocera AVX** — 6 vendors, 109 series.)*

| Priority | Competitor | High-Value Series to Add Next |
| :---: | :--- | :--- |
| **P1** | **Epson (Seiko Epson)** | `FA-128`, `FA-20H`, `FA-238`/`FA-238A`, `FC-135`/`FC-12M`, `SG-210STF`, `SG-8018`, `SG-8101`, `SG-310SCF`, `TG-5035`, `TG2016SBN` |
| **P1** | **ECS Inc. International** | `ECS-1612MV`, `ECS-2016MV`, `ECS-2520MV`, `ECS-3225MV`, `ECS-2520S33`, `ECS-327MV`, `ECS-TXO-2016/2520/3225` |
| **P2** | **IQD Frequency Products** | `IQXC-24/25/42`, `IQXO-540/542/690`, `IQXV` VCXOs, `IQXT-200/300` TCXOs, `IQOV` OCXOs |
| **P2** | **Jauch Quartz** | `JXS21/22/32/53` Crystals, `JO22/32/53/75` Oscillators, `JT21/22/32/53` TCXOs |
| **P3** | **Murata / KDS (Daishinku)** | KDS `DSX1612/211G/321G`, `DSO211/221/321`, `DSB211/221/321` TCXOs; Murata `XRCGB`/`XRCHA` resonators |
