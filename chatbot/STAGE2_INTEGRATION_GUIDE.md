# Stage 2 Integration Guide — Porting the Mercury AI FAE Chatbot to `mercury-crystal.com`

This guide explains how to deploy the Stage 1 local prototype (`chatbot/`) directly onto Mercury Electronic's official PHP website (`https://www.mercury-crystal.com/`) with minimal engineering effort, zero part-number hallucination risk, and full Business Development lead attribution.

---

## 1. Portable Bundle Architecture (Zero Rewrite Needed)

| File | Role | Stage 1 (Local) | Stage 2 (`mercury-crystal.com`) |
| :--- | :--- | :---: | :---: |
| `mercury_catalog.js` | Enriched 286-series catalog + verified PDF URLs + cost/jitter/vertical tags (UMD) | Loaded locally | Upload to `/chatbot/mercury_catalog.js` |
| `mercury_competitor_db.js` | Auto-compiled Competitor DB (51 verified series across NDK, SiTime, TXC; 24 local PDFs) | Loaded locally | Upload to `/chatbot/mercury_competitor_db.js` |
| `mercury_competitor_cross.js` | Deterministic Competitor P/N Decoder & Cross-Reference adapter (UMD) | Loaded locally | Upload to `/chatbot/mercury_competitor_cross.js` |
| `mercury_pn_decoder.js` | Mercury (MEC) Official & Internal ERP P/N Decoder + Spec & BD Learning Advisor (UMD) | Loaded locally | Upload to `/chatbot/mercury_pn_decoder.js` |
| `mercury_fae_engine.js` | Bilingual NLU (EN / 繁中 / 简中), clarification planner, scorer, exact MPN builder & optional LLM adapter | Loaded locally | Upload to `/chatbot/mercury_fae_engine.js` |
| `mercury_chat_widget.js` | Self-contained, CSS-scoped (`mcw-*`) floating bottom-right widget | Preview tab | Embed in global footer template |
| `mercury_chatbot.html` | Full-page FAE Product Selector Studio | Double-click locally | Optional standalone page (`/ai-selector/`) |

---

## 2. Phase 2A — 10-Minute Zero-Backend Drop-In (Offline Deterministic Engine)

Because `mercury_fae_engine.js` runs **100% client-side with zero API cost and zero hallucinated part numbers**, Mercury's web vendor (`iware.com.tw`) can go live on `mercury-crystal.com` immediately by uploading the 5 JS files to `/chatbot/` and adding these lines before `</body>` in the shared footer template:

```html
<!-- Mercury Crystal AI FAE Floating Widget (Stage 2) -->
<script src="/chatbot/mercury_catalog.js" defer></script>
<script src="/chatbot/mercury_competitor_db.js" defer></script>
<script src="/chatbot/mercury_competitor_cross.js" defer></script>
<script src="/chatbot/mercury_pn_decoder.js" defer></script>
<script src="/chatbot/mercury_fae_engine.js" defer></script>
<script src="/chatbot/mercury_chat_widget.js" defer></script>
<script>
  window.addEventListener('DOMContentLoaded', function () {
    if (window.MercuryChatWidget) {
      MercuryChatWidget.mount({
        lang: 'auto', // Auto-detects EN / 繁體中文 / 简体中文 from user input
        onRequestSample: function (mpn, series) {
          // Route directly to Mercury's contact/RFQ page with pre-filled MPN
          window.location.href = '/?action=contact&mpn=' + encodeURIComponent(mpn) + '&series=' + encodeURIComponent(series);
        }
      });
    }
  });
</script>
```

> **Quick Contact Form Enhancement:** In `mercury-crystal.com`'s existing `?action=contact` PHP template, pre-populate the `Content` textarea when `$_GET['mpn']` is present (sanitized with `htmlspecialchars()`):
> ```php
> $prefill = isset($_GET['mpn']) ? "Sample / RFQ Request for P/N: " . htmlspecialchars($_GET['mpn'], ENT_QUOTES, 'UTF-8') : "";
> ```

---

## 3. Phase 2B — Optional Grounded Hybrid LLM Proxy (PHP)

To enable richer conversational Q&A (e.g., complex design-in questions or competitor comparisons) **without ever exposing API keys in browser JavaScript**, deploy a thin server-side proxy at `/api/fae-llm-proxy.php`:

1. Store `GEMINI_API_KEY` (or `OPENAI_API_KEY`) in a server environment variable—**never** in client-side JS.
2. Restrict CORS to `https://www.mercury-crystal.com` and add IP rate limiting (e.g., 20 req/min/IP).
3. Pass `endpoint: '/api/fae-llm-proxy.php'` and `apiKey: ''` into `MercuryFAEEngine.enhanceWithLLM(...)`.
4. **Strict Anti-Hallucination Guarantee:** The deterministic engine ALWAYS filters `CATALOG` and builds `exactOrderableMPN` first; the LLM only receives the verified top-3 JSON objects to explain engineering trade-offs in natural prose.

---

## 4. Phase 2C — Business Development CRM / RFQ Webhook & GA4 Tracking

### A. Webhook Payload Schema (`POST /api/rfq-webhook.php`)
The Stage 1 RFQ modal already exports this exact JSON contract ready for HubSpot, Salesforce, Zoho, or email routing (`sales-tw@` / `sales-cn@` / `info@mecxtal-europe.com`):

```json
{
  "source": "mercury-ai-fae-chatbot",
  "timestamp": "2026-12-03T09:15:00.000Z",
  "recommendedMPN": "3H53-ET-48.000",
  "series": "H53",
  "vertical": "Industrial",
  "contact": {
    "name": "Alex Chen",
    "company": "Acme Robotics Inc.",
    "email": "alex@company.com"
  },
  "quantityOrEAU": "20 pcs samples / 50k EAU",
  "notes": "48 MHz · Clock Oscillator · 5.0 x 3.2 mm · +3.3V · low-cost",
  "capturedSlots": { "category": "Clock Oscillator", "freqMHz": 48, "dimCode": "5032", "voltage": "3.3" },
  "transcript": [ ... ]
}
```

### B. GA4 / GTM Marketing Attribution Events
Hook these 4 events into `dataLayer.push(...)` so BD & Marketing can track ROI from every chatbot conversation:
- `fae_chat_started` — tracks initial user vertical & language (`en` / `zh-TW` / `zh-CN`)
- `fae_recommendation_shown` — logs `series`, `mpn`, `category`, `freq_mhz`
- `fae_pdf_downloaded` — tracks which datasheets engineers actually download from chat
- `fae_rfq_submitted` — high-intent lead conversion tied to exact MPN and vertical

---

## 5. Security & Maintenance Checklist Before Go-Live
- **Fix `robots.txt` first:** Remove `Disallow: /upload/` so PDF links shared by the chatbot are also indexed by Google & AI search engines.
- **Upgrade jQuery `1.11.3` on `mercury-crystal.com`** (note: the chatbot bundle uses 100% vanilla JS with zero jQuery dependency).
- **Catalog Refresh Cadence:** Whenever Engineering adds new series or updates datasheet PDFs, regenerate `mercury_catalog.js` from the product database (automated nightly PHP/JSON export recommended in Stage 2).
