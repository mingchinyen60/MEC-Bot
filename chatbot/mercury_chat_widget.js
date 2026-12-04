/* ============================================================================
 * Mercury Crystal — Portable Stage 2 Floating Chat Widget
 * Drop-in script for https://www.mercury-crystal.com/ (or any web page).
 *
 * Stage 2 Usage:
 *   <script src="/chatbot/mercury_catalog.js"></script>
 *   <script src="/chatbot/mercury_competitor_db.js"></script>
 *   <script src="/chatbot/mercury_competitor_cross.js"></script>
 *   <script src="/chatbot/mercury_pn_decoder.js"></script>
 *   <script src="/chatbot/mercury_fae_engine.js"></script>
 *   <script src="/chatbot/mercury_chat_widget.js"></script>
 *   <script>MercuryChatWidget.mount({ rfqEndpoint: '/api/rfq', lang: 'auto' });</script>
 * ============================================================================ */
(function (root) {
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function safePdfUrl(url) {
    const s = String(url || '').trim();
    return /^https:\/\//i.test(s) ? esc(s) : '#';
  }
  function mdLight(s) {
    return esc(s)
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code style="background:#e2e8f0;padding:1px 4px;border-radius:4px;font-family:monospace;">$1</code>')
      .replace(/\n/g, '<br>');
  }

  let mountedRoot = null;

  function unmount() {
    if (mountedRoot && mountedRoot.parentNode) {
      mountedRoot.parentNode.removeChild(mountedRoot);
    }
    mountedRoot = null;
  }

  function mount(options = {}) {
    unmount();
    if (!root.MercuryFAEEngine) {
      console.error('MercuryChatWidget requires MercuryFAEEngine.');
      return;
    }

    const Engine = root.MercuryFAEEngine;
    const session = Engine.createSession(options.lang || 'auto');
    const onRequestSample = typeof options.onRequestSample === 'function' ? options.onRequestSample : null;

    // Scoped styles (prefixed mcw- to avoid collisions with mercury-crystal.com CSS)
    if (!document.getElementById('mcw-styles')) {
      const st = document.createElement('style');
      st.id = 'mcw-styles';
      st.textContent = `
        .mcw-launcher {
          position: fixed; right: 24px; bottom: 24px; z-index: 99990;
          background: linear-gradient(135deg, #0c4a6e, #0284c7); color: #fff;
          border: none; border-radius: 999px; padding: 13px 20px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-size: 14px; font-weight: 700; cursor: pointer;
          box-shadow: 0 10px 28px rgba(2, 132, 199, 0.38);
          display: flex; align-items: center; gap: 9px;
        }
        .mcw-launcher:hover { filter: brightness(1.08); transform: translateY(-1px); }
        .mcw-panel {
          position: fixed; right: 24px; bottom: 84px; z-index: 99991;
          width: 400px; max-width: calc(100vw - 32px); height: 590px; max-height: calc(100vh - 110px);
          background: #fff; border: 1px solid #cbd5e1; border-radius: 16px;
          box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22);
          display: none; flex-direction: column; overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .mcw-panel.open { display: flex; }
        .mcw-head {
          background: linear-gradient(135deg, #0b192c, #0369a1); color: #fff;
          padding: 13px 16px; display: flex; justify-content: space-between; align-items: center;
        }
        .mcw-head-title { font-size: 14.5px; font-weight: 800; }
        .mcw-head-sub { font-size: 11.5px; color: #bae6fd; }
        .mcw-close {
          background: rgba(255,255,255,0.16); color: #fff; border: none;
          border-radius: 7px; padding: 4px 9px; font-weight: 700; cursor: pointer;
        }
        .mcw-msgs {
          flex: 1; overflow-y: auto; padding: 14px; background: #f8fafc;
          display: flex; flex-direction: column; gap: 10px; font-size: 13px;
        }
        .mcw-b { max-width: 90%; padding: 10px 12px; border-radius: 12px; line-height: 1.48; }
        .mcw-b.bot { align-self: flex-start; background: #fff; border: 1px solid #e2e8f0; color: #0f172a; }
        .mcw-b.user { align-self: flex-end; background: #0369a1; color: #fff; }
        .mcw-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .mcw-chip {
          background: #e0f2fe; color: #0c4a6e; border: 1px solid #7dd3fc;
          border-radius: 999px; padding: 4px 10px; font-size: 11.5px; font-weight: 700; cursor: pointer;
        }
        .mcw-chip:hover { background: #0284c7; color: #fff; }
        .mcw-rec {
          background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px;
          padding: 10px; margin-top: 8px;
        }
        .mcw-mpn {
          font-family: monospace; font-size: 13px; font-weight: 800; color: #0c4a6e;
          background: #fff; padding: 3px 7px; border-radius: 5px; border: 1px solid #7dd3fc; display: inline-block; margin: 4px 0;
        }
        .mcw-act { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
        .mcw-btn {
          background: #059669; color: #fff; border: none; border-radius: 6px;
          padding: 4px 9px; font-size: 11.5px; font-weight: 700; text-decoration: none; cursor: pointer;
        }
        .mcw-btn.sec { background: #0369a1; }
        .mcw-foot {
          padding: 10px; border-top: 1px solid #e2e8f0; background: #fff; display: flex; gap: 8px;
        }
        .mcw-input {
          flex: 1; padding: 9px 11px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13px;
        }
        .mcw-send {
          background: #0369a1; color: #fff; border: none; border-radius: 8px;
          padding: 0 14px; font-weight: 700; cursor: pointer; font-size: 13px;
        }
      `;
      document.head.appendChild(st);
    }

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="mcw-panel ${options.startOpen ? 'open' : ''}" id="mcwPanel">
        <div class="mcw-head">
          <div>
            <div class="mcw-head-title">Mercury Crystal AI FAE</div>
            <div class="mcw-head-sub">286 Series · Instant P/N &amp; Datasheet Finder</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="mcw-close" id="mcwReset" title="New Search">Reset</button>
            <button class="mcw-close" id="mcwClose">✕</button>
          </div>
        </div>
        <div class="mcw-msgs" id="mcwMsgs"></div>
        <div class="mcw-foot">
          <input class="mcw-input" id="mcwInput" placeholder="e.g. 48MHz XO 5.0x3.2mm low cost..." />
          <button class="mcw-send" id="mcwSend">Send</button>
        </div>
      </div>
      <button class="mcw-launcher" id="mcwLauncher">
        <span>💬</span><span>Ask Mercury AI FAE</span>
      </button>
    `;
    document.body.appendChild(wrap);
    mountedRoot = wrap;

    const panel = wrap.querySelector('#mcwPanel');
    const msgs = wrap.querySelector('#mcwMsgs');
    const inp = wrap.querySelector('#mcwInput');

    function appendBot(res) {
      const el = document.createElement('div');
      el.className = 'mcw-b bot';
      let html = `<div>${mdLight(res.message)}</div>`;

      if (res.mecDecode) {
        const md = res.mecDecode;
        const pills = (md.decodedTokens || []).map(t => `<span style="display:inline-block;background:#fff;border:1px solid #6ee7b7;border-radius:5px;padding:1px 6px;margin:2px 3px 0 0;font-size:10.5px;"><strong>${esc(t.field)}:</strong> ${esc(t.code)}</span>`).join('');
        const tip = (md.learningNotes && md.learningNotes[0]) ? `<div style="margin-top:4px;color:#0c4a6e;">💡 ${esc(md.learningNotes[0])}</div>` : '';
        html += `<div style="margin-top:7px;padding:8px;border-radius:8px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:11.5px;">
          <strong style="color:#065f46;">🔍 MEC P/N: ${esc(md.rawToken)} → ${esc(md.fields.series)}</strong>
          <div style="margin-top:3px;">${pills}</div>
          ${tip}
        </div>`;
      }

      if (res.competitorCross) {
        const cx = res.competitorCross;
        const firstCaveat = (cx.dropInCaveats && cx.dropInCaveats[0]) ? `<div style="margin-top:3px;color:#334155;">• ${esc(cx.dropInCaveats[0])}</div>` : '';
        const gapWarn = (cx.knownGapConditions && cx.knownGapConditions.length)
          ? `<div style="margin-top:4px;color:#991b1b;font-weight:700;">⚠ ${esc(cx.knownGapConditions[0])}</div>` : '';
        html += `<div style="margin-top:7px;padding:8px;border-radius:8px;background:#f5f3ff;border:1px solid #c4b5fd;font-size:11.5px;">
          <strong style="color:#4c1d95;">⇄ Cross: ${esc(cx.vendorName)} ${esc(cx.matchedPN)} (${esc(cx.technology)})</strong>
          ${firstCaveat}${gapWarn}
        </div>`;
      }

      if (res.recommendations && res.recommendations.length) {
        res.recommendations.forEach(r => {
          html += `
            <div class="mcw-rec">
              <div style="font-weight:800;color:#0f172a;">#${r.rank} ${esc(r.item.series)} <span style="font-weight:600;color:#475569;">(${esc(r.item.category)})</span></div>
              <div class="mcw-mpn">${esc(r.mpn)}</div>
              <div style="font-size:11.5px;color:#334155;">${esc(r.item.dimensions)} · ${esc(r.item.output || 'Passive')} · ${esc(r.stabLabel)}</div>
              <div class="mcw-act">
                <a class="mcw-btn" href="${safePdfUrl(r.item.pdfUrl)}" target="_blank" rel="noopener">PDF ↓</a>
                <button class="mcw-btn sec mcw-rfq-btn" data-mpn="${esc(r.mpn)}" data-series="${esc(r.item.series)}">Request Sample</button>
              </div>
            </div>`;
        });
      }

      if (res.quickReplies && res.quickReplies.length) {
        html += `<div class="mcw-chips">` +
          res.quickReplies.map(q => `<button class="mcw-chip" data-text="${esc(q.text)}">${esc(q.label)}</button>`).join('') +
          (res.showSkipButton ? `<button class="mcw-chip" data-skip="1">${esc(res.skipLabel)}</button>` : '') +
          `</div>`;
      }

      el.innerHTML = html;
      el.querySelectorAll('.mcw-chip').forEach(b => {
        b.addEventListener('click', () => {
          if (b.dataset.skip) send('', { forceRecommend: true });
          else send(b.dataset.text);
        });
      });
      el.querySelectorAll('.mcw-rfq-btn').forEach(b => {
        b.addEventListener('click', () => {
          if (onRequestSample) onRequestSample(b.dataset.mpn, b.dataset.series, session.slots);
          else window.open(`mailto:sales-tw@mercury-crystal.com?subject=${encodeURIComponent('Sample / RFQ: ' + b.dataset.mpn)}`, '_blank');
        });
      });
      msgs.appendChild(el);
      msgs.scrollTop = msgs.scrollHeight;
    }

    function send(text, opts = {}) {
      const clean = String(text || '').trim();
      if (!clean && !opts.forceRecommend) return;
      if (clean) {
        const u = document.createElement('div');
        u.className = 'mcw-b user';
        u.textContent = clean;
        msgs.appendChild(u);
      }
      inp.value = '';
      const res = Engine.processTurn(session, clean, opts);
      appendBot(res);
    }

    // Initial welcome
    const initLang = (options.lang === 'zh-TW' || options.lang === 'zh-CN') ? options.lang : 'en';
    appendBot({
      message: Engine.I18N[initLang].welcome,
      quickReplies: [
        { label: '48MHz 5032 Low-Cost XO', text: 'I am seeking solution for 48MHz XO, with 5.0x3.2mm size, ideally low cost' },
        { label: '156.25MHz <100fs LVDS', text: '156.25MHz LVDS <100fs jitter 3225' },
        { label: '車用 25MHz -40~125°C', text: '我需要車用 AEC-Q 25MHz 3225 -40~+125度 3.3V 振盪器' }
      ]
    });

    wrap.querySelector('#mcwLauncher').addEventListener('click', () => panel.classList.toggle('open'));
    wrap.querySelector('#mcwClose').addEventListener('click', () => panel.classList.remove('open'));
    wrap.querySelector('#mcwReset').addEventListener('click', () => send('reset'));
    wrap.querySelector('#mcwSend').addEventListener('click', () => send(inp.value));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(inp.value); });
  }

  root.MercuryChatWidget = { mount, unmount };
}(typeof self !== 'undefined' ? self : this));
