# Website Technical, SEO, Generative AI (GEO), Security & BD Funnel Audit — mercury-crystal.com

**Target URL:** `https://www.mercury-crystal.com/`  
**Audit Method:** Live browser DOM inspection across Homepage, Product Categories (all 6, 286 rows), Applications, About/Quality, Resources, Distributors, Contact, `robots.txt`, `sitemap.xml`, `llms.txt`, plus 23 PDF datasheets.

---

## 1. Executive Scorecard

| Audit Dimension | Score (/100) | Rating | Primary Bottleneck |
| :--- | :---: | :---: | :--- |
| **Technical & On-Page SEO** | **26 / 100** | Critical | `robots.txt` blocks Googlebot from `/upload/` (all PDFs); identical `<title>`/`<meta>` across entire site; zero `<h1>`, zero canonicals, session-based i18n. |
| **Generative AI Search Readiness (GEO / AEO)** | **18 / 100** | Critical | No `llms.txt`, zero JSON-LD/Schema.org, no individual HTML spec pages, all detailed specs trapped in blocked PDFs, empty Application Notes. |
| **Security & Technical Hygiene** | **48 / 100** | Needs Work | HTTPS active (good) with no mixed active assets, BUT legacy **jQuery 1.11.3** (known XSS CVEs), legacy `html5shiv`, custom CAPTCHA, unverified HTTP security headers, `http://` outbound links, and compliance-sensitive distributor listing. |
| **Business Development & Conversion UX** | **30 / 100** | Poor | Zero Sample/RFQ/Stock/Cross-Ref/Part-Builder CTAs on product rows; zero analytics/attribution (no GA4/GTM/CRM); missing Medical vertical; Automotive page omits `HY` series; empty resource tabs. |
| **Overall Website BD Readiness** | **31 / 100** | **High-ROI Turnaround** | **Strong underlying products trapped inside a 2015-era digital brochure.** |

---

## 2. Technical & On-Page SEO Findings (Score: 26/100)

### Critical Defects (Immediate Fix Required)
1. **`robots.txt` Actively Blocks Google from Indexing All Datasheets & Flyers:**
   - Exact observed content (`https://www.mercury-crystal.com/robots.txt`, HTTP 200):
     ```text
     User-agent: Googlebot
     Disallow: /upload/
     ```
   - Every single product datasheet PDF (286+ series) and all 8 Product Flyers live under `/upload/`. Blocking Googlebot wipes Mercury's richest technical keywords (`98 fs`, `AEC-Q200`, `32.768kHz TCXO`, `0.8 uA`, `OC51`, `HDEK326`, `MER32T`) out of Google Search!
   - **Self-Contradiction:** `sitemap.xml` explicitly submits `/upload/*.pdf` URLs to Google while `robots.txt` forbids Googlebot from crawling them—triggering Google Search Console "Indexed, though blocked by robots.txt" / crawl waste errors.
2. **Identical Site-Wide `<title>`, `<meta description>`, and `<meta keywords>`:**
   - Every audited page (Home, Clock Oscillator, Automotive, About Us) outputs the exact same metadata:
     - `<title>Mercury Electronic Ind Co.,Ltd</title>`
     - `<meta name="description" content="LVPECL TCXO, LVDS TCXO, CML TCXO, HCSL TCXO, Quartz Crystal, Clock Oscillator, TCXO , VCXO, OCXO">`
   - Result: Massive keyword cannibalization, poor CTR in SERPs, and zero ranking ability for long-tail engineering queries like `"156.25 MHz 98fs LVDS oscillator"` or `"32.768 kHz 0.8uA TCXO"`.
3. **Zero `<h1>` Tags Across Audited Pages:**
   - Homepage, Clock Oscillator, Automotive, and About Us all returned **`h1Count: 0`**, depriving search engines of primary topical signals.
4. **Broken Multilingual SEO (Session-State i18n + Hardcoded `zh-Hant-TW`):**
   - Default landing language is Traditional Chinese; switching to English sets a PHP session cookie instead of a crawlable URL prefix (`/en/`, `/zh-tw/`, `/zh-cn/`).
   - Appending `&language=en_US` to a subpage redirects back to the homepage—making it **impossible to share an English deep link** to a specific product or application page with a customer!
   - Even in English session mode, `<html lang="zh-Hant-TW">` remains hardcoded, and **zero `hreflang` tags** exist.
5. **Missing Canonical Tags & Duplicate Query-String URLs:**
   - `<link rel="canonical">` is `null` on all pages. `sitemap.xml` (428 URLs, manually generated `2026-05-19` via `xml-sitemaps.com`) lists duplicate pairs (`/?action=...` AND `/index.php?action=...`) and misses newer Jun/Oct 2026 datasheets and Clock Oscillator `p=11`.
6. **Zero Open Graph (`og:*`) / Twitter Card Tags & Missing Image `alt` Text:**
   - Sharing any Mercury page on LinkedIn (the #1 B2B engineering/BD channel) yields no structured title, description, or preview card.
   - Nearly all images have missing or empty `alt=""` (e.g., 14/15 on Homepage, 20/35 on Clock Oscillator, 5/5 on Automotive, 14/14 on About Us); the logo still carries Chinese `alt="瑪居禮半導體"` ("Mercury Semiconductor") even on English pages!

---

## 3. Generative AI Search Readiness — GEO / AEO / LLMO Audit (Score: 18/100)

When an engineer asks ChatGPT, Gemini, Perplexity, or Claude: *"Recommend a Taiwan-made 3225 LVDS oscillator with <100 fs jitter for 156.25 MHz industrial Ethernet"* or *"Find a drop-in replacement for Epson SG-3030LC 32.768 kHz oscillator"*, AI answer engines rely on **crawlable structured specs, entity clarity, schema markup, and authoritative technical text**.

| GEO / AEO Signal | Current Mercury Status | Impact on AI Search Citations |
| :--- | :--- | :--- |
| **`/llms.txt` & `/llms-full.txt`** | **HTTP 404 (Missing)** | AI crawlers have no curated machine-readable index of Mercury's 6 families, part-number rules, or flagship specs. |
| **JSON-LD / Schema.org (`Organization`, `Product`, `FAQPage`, `TechArticle`)** | **0 scripts / No microdata** | LLMs & Google AI Overviews cannot verify structured attributes (frequency, jitter, voltage, AEC-Q, dimensions, MPN). |
| **Individual HTML Product Series Pages** | **None** (only summary rows + PDFs) | Critical specs (`98 fs`, `0.8 µA`, `18 dB EMI`, `-40~+125°C`, `±5 ppb`, pinouts, ordering rules) are invisible to HTML-first LLM crawlers and blocked in `/upload/`. |
| **Entity Disambiguation ("Mercury")** | **Fragmented** across 4 domains/names | LLMs confuse *Mercury* with *Mercury Systems* (US defense) or *Mercury Marine*. Needs unified `Organization` schema with `sameAs` (LinkedIn, DigiKey, Wikipedia/Wikidata, EU/US offices). |
| **Question-Answer / Comparison Content** | **Empty** (`Application Notes` = 0 items) | Zero citable engineering guides ("How to choose an SSXO for IEC 60601-1-2 medical EMI", "Quartz vs. MEMS jitter comparison"). |
| **Machine-Readable Part-Number Grammar** | **PDF-only** (with schema collisions) | AI assistants cannot reliably generate valid orderable Mercury MPNs for engineers. |

---

## 4. Security, Performance & Compliance Audit (Score: 48/100)

### Observed Facts (Browser-Verified)
- **HTTPS / Mixed Content (Positive):** `https://www.mercury-crystal.com/` serves HTTP 200 over HTTPS with **zero active mixed-content (`http://`) scripts/images** and **zero failed (`>=400`) network requests** on audited pages.
- **Zero Third-Party Tracker Bloat (Mixed Blessing):** No external tracking scripts (7 self-hosted JS files only) — low third-party supply-chain risk, **but** total blindness on BD marketing analytics.
- **Vulnerable Legacy Frontend Dependencies (High Priority):**
  - Loads self-hosted **jQuery `1.11.3`** (released April 2015 — end-of-life, affected by multiple documented DOM XSS vulnerabilities such as CVE-2015-9251, CVE-2019-11358, CVE-2020-11022/11023) and legacy IE8 polyfill `html5shiv.js`.
- **Accessibility & Mobile Viewport Bug:** `<meta name="viewport" content="...maximum-scale=1,user-scalable=no">` blocks pinch-to-zoom (fails WCAG 2.1 AA / Lighthouse accessibility audits).
- **Outbound Unencrypted Links:** Footer (`http://www.iware.com.tw/`) and several distributor links use `http://`.
- **Legacy Image CAPTCHA:** Contact form uses a custom PHP image CAPTCHA (`Identify*`), creating conversion friction (and often weak bot resistance compared to Cloudflare Turnstile / honeypot + rate limiting).
- **Commercial/Export Compliance Flag (BD Risk):** `?action=agent` publicly lists an Iranian distributor (`MICRO MODERN`, Tehran). For Western Automotive, Medical, Industrial, and Aerospace/PNT buyers running automated OFAC/export-control supplier screenings, this can disqualify Mercury silently before a sales conversation even begins—**flag immediately for Executive & Legal review**.
- **Server-Side Headers to Verify with IT (`iware.com.tw`):** Because browser-side inspection does not expose full TLS cipher/response-header posture, Mercury's IT/web vendor should run **Mozilla Observatory**, **SecurityHeaders.com**, and **Qualys SSL Labs** to verify and enforce:
  1. HTTP -> HTTPS 301 redirect + `Strict-Transport-Security` (HSTS).
  2. `Content-Security-Policy` (CSP), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
  3. `PHPSESSID` cookie flags (`HttpOnly; Secure; SameSite=Lax`) and suppression of `Server` / `X-Powered-By` PHP version banners.
  4. CSRF token validation on `?action=contact` and upgrade to supported PHP 8.x + jQuery 3.7+ (or vanilla JS).

---

## 5. Business Development & Marketing Funnel Review (Score: 30/100)

**Core Diagnosis:** Today, `mercury-crystal.com` behaves like a **passive 2015 PDF file cabinet**, not a B2B lead-generation engine. An engineer who finds `HDEK326` (98 fs) or `MER32T` (0.8 µA) hits a dead end:
- No **"Request Free Sample (Next-Day US/TW)"** button pre-populated with the series name.
- No **"Get Quote / RFQ"** or **"Check Distributor Stock (DigiKey / CDI / Farnell)"** link.
- No **Cross-Reference Search** ("Enter Epson / NDK / TXC / Abracon / SiTime part number").
- No **Interactive Part-Number Builder** to generate an error-free orderable MPN.
- No **3D STEP / PCB Footprint / IBIS** download (forces engineers to redraw footprints manually—a known reason engineers default to Abracon/ECS/SiTime!).
- **Zero Analytics / Lead Attribution:** Without GA4, Google Search Console, LinkedIn Insight, or UTM/CRM form capture, BD cannot see which datasheets engineers download, which countries/companies are visiting, or which campaigns drive RFQs.
- **Credibility-Hurting QA Bugs:** Homepage says "40-year history" vs. About Us "50-year history"; Environmental page repeats Quality Policy text; `Application Notes` & `New Products` say "No resources found"; `HY` AEC-Q series is missing from the Automotive page; typos (`Crystal Uint`, `Load Capaciator`, `Temp. Stabilit`, `Featues`); Chinese pagination (`第1頁`) on English pages.

---

## 6. Prioritized 30 / 60 / 90-Day Website Transformation Roadmap (BD-First)

### Phase 1: Days 1–30 — "Stop the Bleeding & Quick BD Wins" (Zero Redesign Needed)
1. **Fix `robots.txt` immediately:** Remove `Disallow: /upload/` (so Google & AI crawlers can index all 286+ datasheets & flyers) and regenerate a clean, canonical `sitemap.xml`.
2. **Install Analytics & Attribution:** Deploy GA4 + Google Tag Manager (track PDF datasheet downloads as key conversion events!) + Google Search Console + Microsoft Clarity/Hotjar + CRM-connected RFQ/Sample tracking.
3. **Fix High-Visibility Credibility Bugs:**
   - Add `HY22/HY32/HY53/HY57` to the Automotive Application page + upload IATF 16949 / ISO 9001 / ISO 14001 / RoHS / REACH certificate PDFs.
   - Fix UI typos (`Crystal Unit`, `Load Capacitor`, `Temp. Stability`, `Features`), English pagination, homepage "50+ years" consistency, and `quality2` copy.
   - Hide or populate the empty `Application Notes` and `New Products` tabs (repurpose the 8 flyers + Jan 2026 Medical EMI article immediately!).
   - Escalate distributor list compliance review (`?action=agent`) and unify brand links (`mercury-crystal.com` as canonical global hub).
4. **Add "Request Sample / RFQ" CTA Button to Every Product Table Row:** Pass `?action=contact&series=HDEK326` to auto-populate the inquiry form, and link available SKUs to DigiKey/CDI/Farnell.

### Phase 2: Days 31–60 — "SEO, GEO & Vertical Positioning Engine"
1. **Deploy Crawl-Friendly Localized URLs (`/en/`, `/zh-tw/`, `/zh-cn/`) + `hreflang` + Canonical Tags:** Ensure English deep links work cleanly for global BD emails and LinkedIn campaigns.
2. **Launch Dedicated High-Margin Vertical Hubs (with System Block Diagrams & Hero SKUs):**
   - **Industrial** (TSN/EtherCAT 98 fs `H_EK`, 2.1 GHz `H_JFN`, `OC51` SMD OCXO, `MER32T` Smart Meter D-TCXO).
   - **Medical** (NEW hub! Wearable `HU`/`HUA`/`MER32T`, IEC 60601 EMI `HM_D` SSXO, Imaging `H_EK`/`HJN`, Longevity/PCN commitment).
   - **Automotive** (IATF 16949 + `HY` Grade 1 + AEC-Q200 crystals + PPAP Level 3 workflow).
3. **Create Individual HTML Product Series Pages + `Schema.org` JSON-LD + `/llms.txt`:**
   - Unique `<title>`, `<meta description>`, `<h1>`, Open Graph tags, HTML spec tables (extracted from the PDFs!), and `Product` + `Organization` JSON-LD so Google and ChatGPT/Gemini/Perplexity cite Mercury specs directly.
4. **Upgrade Security & Frontend:** Replace jQuery `1.11.3` -> `3.7.x` (or vanilla JS), fix `user-scalable=no`, audit HTTP security headers (`HSTS`, `CSP`, `HttpOnly` cookies), and replace the legacy image CAPTCHA with Cloudflare Turnstile.

### Phase 3: Days 61–90 — "Engineering Spec-In & Distribution Flywheel"
1. **Launch Interactive Cross-Category Parametric Search + Part-Number Builder:** Encode the validated naming grammars (and standardize `"3"` vs `"33"` voltage documentation) so engineers can filter across all 286 series, build valid MPNs, and click **"Order Next-Day Sample"**.
2. **Launch Competitor Cross-Reference Tool:** Map top 500 high-volume Epson, NDK, TXC, Kyocera, Abracon, and ECS footprints/series to drop-in Mercury equivalents—one of the highest-converting B2B SEO/BD magnets in timing!
3. **Publish ECAD / Simulation Assets:** Partner with **SnapMagic (SnapEDA) / Ultra Librarian / SamacSys** for free PCB symbols/footprints/3D STEP models on top 50 hero series, plus IBIS models for `H_EK` / `H_JFN`.
4. **Stock Top 50 Hero SKUs on Broadline Distribution:** Convert DigiKey Marketplace into stocked inventory on flagship standard frequencies (24/25/26/32.768k/50/100/125/156.25 MHz) and pursue Mouser/Octopart live inventory API integration directly on `mercury-crystal.com`.
