/* Net AI - client chat widget for the Netpaq portal.
   Self-contained: renders inside a Shadow DOM, so it cannot affect (or be affected by) the page's own styles or scripts.
   It talks only to /api/public/netai/*. No API keys or secrets exist in this file. */
(function () {
  'use strict';
  if (window.__netaiLoaded) return; window.__netaiLoaded = true;

  var API = '/api/public/netai', TOKEN_KEY = 'netai_token';
  var WELCOME = 'Welcome to Netpaq AI!\n\nHow can I help you today? If you are facing a technical issue or need assistance, feel free to ask your question here.';
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return mem[k] || null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    del: function (k) { try { sessionStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  }, mem = {};

  var CSS = '\
:host{all:initial}\
*{box-sizing:border-box}\
.w{font:15px/1.5 "Segoe UI",system-ui,-apple-system,"Noto Sans","Noto Nastaliq Urdu",sans-serif;color:var(--ink,#12232e)}\
button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;padding:0}\
button:focus-visible,textarea:focus-visible,a:focus-visible{outline:2px solid var(--accent,#0b7a86);outline-offset:2px}\
.fab{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;align-items:center;gap:10px;height:54px;padding:0 20px 0 16px;border-radius:27px;\
background:linear-gradient(135deg,#12232e 0%,#0b7a86 100%);color:#fff;font-weight:700;letter-spacing:.02em;box-shadow:0 8px 24px rgba(11,122,134,.38),0 2px 6px rgba(0,0,0,.25);\
transition:transform .18s ease,box-shadow .18s ease,opacity .2s ease}\
.fab:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(11,122,134,.5),0 2px 8px rgba(0,0,0,.25)}\
.fab svg{width:24px;height:24px;flex:none}\
.fab .dot{position:absolute;top:9px;left:34px;width:10px;height:10px;border-radius:50%;background:#3ddc84;border:2px solid #12232e}\
.fab.hide{opacity:0;pointer-events:none;transform:scale(.8)}\
.panel{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483001;width:390px;height:600px;max-height:calc(100dvh - 40px);display:flex;flex-direction:column;\
background:var(--card,#fff);border:1px solid var(--line,#d5dde1);border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(8,20,28,.35),0 4px 14px rgba(8,20,28,.2);\
transform-origin:bottom right;opacity:0;transform:translateY(18px) scale(.94);visibility:hidden;pointer-events:none;\
transition:opacity .22s ease,transform .24s cubic-bezier(.2,.8,.2,1),visibility 0s linear .24s,height .22s ease,width .22s ease}\
.panel.open{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition:opacity .22s ease,transform .24s cubic-bezier(.2,.8,.2,1),visibility 0s,height .22s ease,width .22s ease}\
.panel.max{width:min(920px,calc(100vw - 40px));height:calc(100dvh - 40px)}\
.panel.min{height:62px}\
.panel.min .body,.panel.min .foot,.panel.min .ask{display:none}\
.hd{display:flex;align-items:center;gap:12px;padding:12px 12px 12px 16px;color:#fff;flex:none;background:linear-gradient(135deg,#12232e 0%,#173a47 60%,#0b7a86 130%);border-bottom:3px solid var(--accent,#0b7a86)}\
.av{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(111,211,222,.16);border:1px solid rgba(111,211,222,.4);flex:none}\
.av svg{width:22px;height:22px;color:#6fd3de}\
.ti{flex:1;min-width:0;cursor:default}.ti b{display:block;font-size:16px;letter-spacing:.02em}\
.ti small{display:flex;align-items:center;gap:6px;color:#b7ccd4;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
.ti small i{width:7px;height:7px;border-radius:50%;background:#3ddc84;flex:none}\
.hb{display:flex;gap:2px}.hb button{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:#d3e3e8;transition:background .15s}\
.hb button:hover{background:rgba(255,255,255,.14);color:#fff}.hb svg{width:17px;height:17px}\
.body{flex:1;overflow-y:auto;padding:16px 14px 6px;display:flex;flex-direction:column;gap:12px;background:var(--bg,#f2f5f6);scroll-behavior:smooth;overscroll-behavior:contain}\
.row{display:flex;flex-direction:column;max-width:88%}.row.u{align-self:flex-end;align-items:flex-end}.row.a{align-self:flex-start;align-items:flex-start}\
.b{padding:10px 13px;border-radius:14px;word-wrap:break-word;overflow-wrap:anywhere;max-width:100%}\
.u .b{background:var(--accent,#0b7a86);color:#fff;border-bottom-right-radius:4px;white-space:pre-wrap}\
.a .b{background:var(--card,#fff);border:1px solid var(--line,#d5dde1);border-bottom-left-radius:4px}\
.b.err{border-color:var(--bad,#b3261e);background:color-mix(in srgb,var(--bad,#b3261e) 8%,var(--card,#fff))}\
.b p{margin:0 0 8px}.b p:last-child{margin-bottom:0}.b ol,.b ul{margin:4px 0 8px;padding-inline-start:22px}.b li{margin:2px 0}\
.b code{font:13px/1.4 Consolas,"Cascadia Mono",monospace;background:color-mix(in srgb,var(--accent,#0b7a86) 13%,transparent);padding:1px 5px;border-radius:4px}\
.b pre{margin:6px 0;padding:10px;border-radius:8px;overflow:auto;background:#0f1a21;color:#d8f3f6;font:12.5px/1.45 Consolas,"Cascadia Mono",monospace;white-space:pre}\
.b pre code{background:none;padding:0;color:inherit}\
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-top:4px;font-size:11.5px;color:var(--mut,#5b6b75)}\
.src{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:10px;border:1px solid var(--line,#d5dde1);font-weight:600}\
.src.kb{color:var(--accent,#0b7a86);border-color:color-mix(in srgb,var(--accent,#0b7a86) 45%,transparent)}\
.src svg{width:11px;height:11px}\
.refs{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line,#d5dde1);font-size:13px}\
.refs b{display:block;font-size:12px;color:var(--mut,#5b6b75);margin-bottom:3px;font-weight:600}\
.refs a{display:block;color:var(--accent,#0b7a86);text-decoration:none;word-break:break-word;padding:1px 0}.refs a:hover{text-decoration:underline}\
.refs span.t{display:block;color:var(--ink,#12232e)}.refs small{color:var(--mut,#5b6b75)}\
.note{margin-top:8px;font-size:12.5px;color:var(--mut,#5b6b75)}\
.retry{margin-top:8px;padding:6px 14px;border-radius:8px;background:var(--accent,#0b7a86);color:#fff;font-weight:600;font-size:13px}\
.retry:hover{filter:brightness(1.1)}\
.typing{display:inline-flex;gap:5px;padding:13px 15px}.typing i{width:7px;height:7px;border-radius:50%;background:var(--mut,#5b6b75);opacity:.35;animation:bl 1.2s infinite ease-in-out}\
.typing i:nth-child(2){animation-delay:.18s}.typing i:nth-child(3){animation-delay:.36s}\
@keyframes bl{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-4px)}}\
.row{animation:in .22s ease both}@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}\
.ask{display:none;align-items:center;gap:10px;padding:9px 14px;background:color-mix(in srgb,var(--bad,#b3261e) 10%,var(--card,#fff));border-top:1px solid var(--line,#d5dde1);font-size:13.5px;flex:none}\
.ask.on{display:flex}.ask span{flex:1}.ask button{padding:5px 12px;border-radius:7px;font-weight:600;font-size:13px}\
.ask .y{background:var(--bad,#b3261e);color:#fff}.ask .n{border:1px solid var(--line,#d5dde1)}\
.foot{flex:none;padding:10px 12px 8px;background:var(--card,#fff);border-top:1px solid var(--line,#d5dde1)}\
.in{display:flex;align-items:flex-end;gap:8px}\
textarea{flex:1;resize:none;max-height:120px;min-height:42px;padding:10px 12px;border:1px solid var(--line,#d5dde1);border-radius:12px;background:var(--bg,#f2f5f6);color:var(--ink,#12232e);font:inherit;line-height:1.4;margin:0;width:auto}\
textarea::placeholder{color:var(--mut,#5b6b75)}\
.send{width:42px;height:42px;border-radius:12px;background:var(--accent,#0b7a86);color:#fff;display:grid;place-items:center;flex:none;transition:filter .15s,opacity .15s}\
.send:hover:not(:disabled){filter:brightness(1.12)}.send:disabled{opacity:.45;cursor:not-allowed}.send svg{width:19px;height:19px}\
.fine{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:11px;color:var(--mut,#5b6b75)}.fine .c.warn{color:var(--bad,#b3261e);font-weight:700}\
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}\
@media(max-width:560px){.panel{right:0;left:0;bottom:0;width:100%;height:100dvh;max-height:100dvh;border-radius:0;border:0;transform-origin:bottom center}.panel.max{width:100%;height:100dvh}\
.panel.min{height:62px;top:auto}.fab{right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px))}.fab span{display:none}.fab{width:56px;padding:0;justify-content:center}.fab .dot{left:36px}\
.hb .mx{display:none}.row{max-width:92%}.foot{padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}textarea{font-size:16px}}\
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}';

  var ICON = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12z"/><circle cx="8.6" cy="12" r=".8" fill="currentColor"/><circle cx="12" cy="12" r=".8" fill="currentColor"/><circle cx="15.4" cy="12" r=".8" fill="currentColor"/></svg>',
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4.5M9.5 4.5h5"/><circle cx="9" cy="13.5" r="1.1" fill="currentColor"/><circle cx="15" cy="13.5" r="1.1" fill="currentColor"/><path d="M2.5 12.5v2M21.5 12.5v2"/></svg>',
    min: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    max: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    res: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.1 6.4L20 10l-5.9 1.6L12 18l-2.1-6.4L4 10l5.9-1.6z"/></svg>'
  };

  // ---- safe rich text: everything is HTML-escaped first, then a few markdown patterns are re-introduced ----
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inline(s) { return esc(s).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>'); }
  function rich(text) {
    var parts = String(text).split(/```[a-zA-Z]*\n?/), out = '';
    parts.forEach(function (seg, i) {
      if (i % 2) { out += '<pre><code>' + esc(seg.replace(/\n$/, '')) + '</code></pre>'; return; }
      var lines = seg.split('\n'), buf = [], list = null;
      function flushP() { if (buf.length) { out += '<p>' + buf.join('<br>') + '</p>'; buf = []; } }
      function flushL() { if (list) { out += '</' + list + '>'; list = null; } }
      lines.forEach(function (ln) {
        var o = ln.match(/^\s*(\d+)[.)]\s+(.*)$/), u = ln.match(/^\s*[-•*]\s+(.*)$/);
        if (o) { flushP(); if (list !== 'ol') { flushL(); out += '<ol start="' + o[1] + '">'; list = 'ol'; } out += '<li>' + inline(o[2]) + '</li>'; }
        else if (u) { flushP(); if (list !== 'ul') { flushL(); out += '<ul>'; list = 'ul'; } out += '<li>' + inline(u[1]) + '</li>'; }
        else if (!ln.trim()) { flushP(); flushL(); }
        else { flushL(); buf.push(inline(ln)); }
      });
      flushP(); flushL();
    });
    return out;
  }
  function tm(iso) { try { return new Date(iso || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

  // ---- build UI ----
  var host = document.createElement('div'); host.id = 'netai-root';
  var sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>' + CSS + '</style><div class="w">\
<button class="fab" type="button" aria-label="Open Net AI chat" aria-haspopup="dialog">' + ICON.chat + '<span>Net AI</span><i class="dot"></i></button>\
<section class="panel" role="dialog" aria-label="Net AI chat" aria-modal="false">\
<div class="hd"><div class="av">' + ICON.bot + '</div><div class="ti"><b>Net AI</b><small><i></i>Technical Support Assistant</small></div>\
<div class="hb"><button type="button" class="cl" title="Clear chat" aria-label="Clear chat">' + ICON.trash + '</button>\
<button type="button" class="mn" title="Minimize" aria-label="Minimize">' + ICON.min + '</button>\
<button type="button" class="mx" title="Maximize" aria-label="Maximize">' + ICON.max + '</button>\
<button type="button" class="cx" title="Close" aria-label="Close chat">' + ICON.x + '</button></div></div>\
<div class="ask" role="alert"><span>Clear this conversation?</span><button type="button" class="y">Clear</button><button type="button" class="n">Cancel</button></div>\
<div class="body" role="log" aria-live="polite" aria-relevant="additions"></div>\
<div class="foot"><div class="in"><label class="sr" for="m">Your message</label><textarea id="m" rows="1" maxlength="1000" placeholder="Type your question..." autocomplete="off"></textarea>\
<button type="button" class="send" aria-label="Send message">' + ICON.send + '</button></div>\
<div class="fine"><span>Net AI can make mistakes. For urgent issues please submit a support ticket.</span><span class="c"></span></div></div>\
</section></div>';
  var $ = function (s) { return sh.querySelector(s); };
  var fab = $('.fab'), panel = $('.panel'), body = $('.body'), ta = $('textarea'), sendB = $('.send'), counter = $('.c'), ask = $('.ask');
  var state = { open: false, ready: false, busy: false, max: false, min: false, last: null, maxChars: 1000, loaded: false };

  function scroll() { body.scrollTop = body.scrollHeight; }
  function row(role, html, iso, extra) {
    var r = document.createElement('div'); r.className = 'row ' + (role === 'user' ? 'u' : 'a');
    r.innerHTML = '<div class="b' + (extra && extra.err ? ' err' : '') + '" dir="auto">' + html + '</div><div class="meta"><span>' + tm(iso) + '</span></div>';
    body.appendChild(r); scroll(); return r;
  }
  function userBubble(text, iso) { var r = row('user', esc(text), iso); return r; }
  function aiBubble(m) {
    var r = row('ai', rich(m.text), m.at), b = r.querySelector('.b'), meta = r.querySelector('.meta');
    if (m.sourceLabel) {
      var s = document.createElement('span'); s.className = 'src ' + (m.source === 'kb' ? 'kb' : 'ai');
      s.innerHTML = (m.source === 'kb' ? ICON.book : ICON.spark) + esc(m.sourceLabel); s.title = m.source === 'kb' ? 'Answer from the Netpaq Knowledge Base' : 'Generated by AI. Please verify important steps.'; meta.appendChild(s);
    }
    var refs = (m.references || []).filter(function (x) { return x && (x.title || x.url); });
    if (refs.length) {
      var d = document.createElement('div'); d.className = 'refs';
      d.innerHTML = '<b>' + (m.source === 'kb' ? 'References' : 'Official documentation') + '</b>' + refs.map(function (x) {
        var ok = /^https:\/\//i.test(x.url || ''), t = esc(x.title || x.url);
        var tag = x.verified === 'reachable' ? ' <small>(link checked)</small>' : '';
        return ok ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>' + tag : '<span class="t">' + t + '</span>';
      }).join('');
      b.appendChild(d);
    }
    if (m.refNote) { var n1 = document.createElement('div'); n1.className = 'note'; n1.textContent = m.refNote; b.appendChild(n1); }
    if (m.note) { var n2 = document.createElement('div'); n2.className = 'note'; n2.textContent = m.note; b.appendChild(n2); }
    scroll(); return r;
  }
  function typing() { var r = document.createElement('div'); r.className = 'row a'; r.innerHTML = '<div class="b typing" aria-label="Net AI is typing"><i></i><i></i><i></i></div>'; body.appendChild(r); scroll(); return r; }
  function errBubble(msg, retry) {
    var r = row('ai', esc(msg), null, { err: true }), b = r.querySelector('.b');
    if (retry) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'retry'; bt.textContent = 'Retry'; bt.onclick = function () { r.remove(); send(state.last, true); }; b.appendChild(bt); }
    return r;
  }
  function welcome() { body.innerHTML = ''; row('ai', rich(WELCOME)); }

  // ---- network ----
  function post(path, data) {
    return fetch(window.NPBackend.url(API + path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}), credentials: 'omit' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Request failed'); e.status = r.status; e.data = j; throw e; } return j; }); });
  }
  function ensureSession() {
    var t = store.get(TOKEN_KEY); if (t) return Promise.resolve(t);
    return post('/session').then(function (j) { store.set(TOKEN_KEY, j.token); return j.token; });
  }
  function loadHistory() {
    return ensureSession().then(function (t) { return post('/history', { token: t }); }).then(function (j) {
      welcome(); (j.messages || []).forEach(function (m) { if (m.role === 'user') userBubble(m.text, m.at); else aiBubble({ text: m.text, at: m.at, source: m.source, sourceLabel: m.sourceLabel, references: m.references, note: m.note, refNote: m.refNote }); }); state.loaded = true;
    }).catch(function (e) { if (e.status === 401) { store.del(TOKEN_KEY); return loadHistory(); } welcome(); state.loaded = true; });
  }
  function setBusy(v) { state.busy = v; sendB.disabled = v || !ta.value.trim(); ta.disabled = false; }
  function send(text, isRetry) {
    text = String(text || '').trim(); if (!text || state.busy) return;
    state.last = text; setBusy(true);
    if (!isRetry) { userBubble(text); ta.value = ''; fit(); }
    var t = typing();
    function go(tok) { return post('/message', { token: tok, text: text }); }
    ensureSession().then(go).catch(function (e) { if (e.status === 401) { store.del(TOKEN_KEY); return ensureSession().then(go); } throw e; })
      .then(function (j) { t.remove(); aiBubble(j); })
      .catch(function (e) { t.remove(); var net = !e.status; errBubble(net ? 'Could not reach the support server. Please check your connection and try again.' : (e.message || 'Something went wrong.'), net || (e.data && e.data.retryable) || e.status === 429); })
      .then(function () { setBusy(false); if (state.open) ta.focus(); });
  }

  // ---- behaviour ----
  function fit() { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; var n = ta.value.length; counter.textContent = n > state.maxChars * 0.8 ? n + '/' + state.maxChars : ''; counter.className = 'c' + (n >= state.maxChars ? ' warn' : ''); sendB.disabled = state.busy || !ta.value.trim(); }
  function open() {
    state.open = true; state.min = false; panel.classList.remove('min'); panel.classList.add('open'); fab.classList.add('hide');
    if (!state.loaded) { welcome(); loadHistory(); }
    setTimeout(function () { ta.focus(); scroll(); }, 120);
  }
  function close() { state.open = false; panel.classList.remove('open'); fab.classList.remove('hide'); ask.classList.remove('on'); }
  function setMax(v) { state.max = v; panel.classList.toggle('max', v); var b = $('.mx'); b.innerHTML = v ? ICON.res : ICON.max; b.title = v ? 'Restore size' : 'Maximize'; b.setAttribute('aria-label', b.title); setTimeout(scroll, 240); }
  function setMin(v) { state.min = v; panel.classList.toggle('min', v); $('.mn').title = v ? 'Expand' : 'Minimize'; $('.mn').setAttribute('aria-label', v ? 'Expand' : 'Minimize'); if (!v) setTimeout(function () { scroll(); ta.focus(); }, 120); }

  fab.onclick = open;
  $('.cx').onclick = close;
  $('.mn').onclick = function () { setMin(!state.min); };
  $('.mx').onclick = function () { if (state.min) setMin(false); setMax(!state.max); };
  $('.hd .ti').ondblclick = function () { setMin(!state.min); };
  $('.cl').onclick = function () { if (state.min) setMin(false); ask.classList.add('on'); };
  ask.querySelector('.n').onclick = function () { ask.classList.remove('on'); };
  ask.querySelector('.y').onclick = function () {
    ask.classList.remove('on'); var t = store.get(TOKEN_KEY); welcome();
    if (t) post('/clear', { token: t }).catch(function () { });
  };
  sendB.onclick = function () { send(ta.value); };
  ta.addEventListener('input', fit);
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta.value); } });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); fab.focus(); } });
  document.addEventListener('click', function (e) { var el = e.target && e.target.closest && e.target.closest('[data-netai-open]'); if (el) { e.preventDefault(); open(); } });

  // Initialize Net AI now and whenever the shared backend URL changes.
  function checkInfo() {
    if (!window.NPBackend.getBase()) {
      document.querySelectorAll('[data-netai-open]').forEach(function (a) { a.style.display = 'none'; });
      return;
    }
    fetch(window.NPBackend.url(API + '/info'), { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : { enabled: false }; })
      .catch(function () { return { enabled: false }; })
      .then(function (j) {
        if (!j.enabled) {
          document.querySelectorAll('[data-netai-open]').forEach(function (a) { a.style.display = 'none'; });
          return;
        }
        document.querySelectorAll('[data-netai-open]').forEach(function (a) { a.style.display = ''; });
        state.maxChars = j.maxChars || 1000;
        ta.maxLength = state.maxChars;
        (document.body || document.documentElement).appendChild(host);
        fit();
        if (/[?&#]netai(=1|open)?\b/.test(location.search + location.hash)) open();
      });
  }
  checkInfo();
  window.addEventListener('np-backend-change', checkInfo);
  window.NetAI = { open: open, close: close };
})();
