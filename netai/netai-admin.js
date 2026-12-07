/* Net AI - Admin management section (loaded only by /admin; served only to the office LAN like the rest of Admin).
   Re-uses the admin page's own helpers (api, esc, fmt, toast, H, IC) so it looks and behaves like the other sections. */
(function () {
  'use strict';
  IC.netai = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12z"/><path d="M9 11.5h.01M12 11.5h.01M15 11.5h.01"/>';

  var ST = null, ENTRIES = [], host = null;
  var bd = function (txt, color) { return '<span class="bd" style="--c:' + color + '">' + esc(txt) + '</span>'; };
  var KBLABEL = {
    ready: ['Ready', '#1f9d55'], not_indexed: ['Not indexed yet', '#d99100'], error: ['Error - cannot read document', '#d93025'],
    error_using_last_good: ['Error - using last good version', '#d99100'], file_missing: ['Document missing', '#d93025'], file_missing_using_last_good: ['Document missing - using last good version', '#d99100']
  };
  var kv = function (k, v) { return '<tr><td style="width:190px;color:var(--mut)">' + k + '</td><td>' + v + '</td></tr>'; };

  window.netaiPage = async function (m) {
    host = m; ST = await api('/api/netai/status'); draw();
  };

  function draw() {
    var s = ST, k = s.kb, p = s.provider, lab = KBLABEL[k.status] || [k.status, '#667785'], st = s.stats;
    var provHtml = !p.configured
      ? bd('Not configured', '#d99100') + '<div class="mt" style="margin-top:6px">Knowledge Base answers work normally. Unknown questions get a friendly message until an AI key is added to the <code>.env</code> file (see <code>.env.example</code>) and Netpaq is restarted.</div>'
      : bd('Configured', '#1f9d55') + (p.lastError ? ' ' + bd('Last call failed', '#d93025') : p.lastOk ? ' ' + bd('Last call OK', '#1f9d55') : '');
    host.innerHTML =
      '<div class="card"><h3 style="margin-top:0">Knowledge Base (Word document)</h3><table>' +
      kv('Status', bd(lab[0], lab[1])) +
      kv('Entries', esc(k.entries) + ' in ' + esc((k.categories || []).length) + ' categories' + ((k.categories || []).length ? ' <span class="mt">(' + esc(k.categories.join(', ')) + ')</span>' : '')) +
      kv('Last indexed', fmt(k.lastIndexed)) +
      kv('Document', esc(k.file) + (k.fileExists ? ' <span class="mt">(' + Math.round((k.fileSize || 0) / 1024) + ' KB, saved ' + fmt(k.fileModified) + ')</span>' : ' <b style="color:#d93025">not found</b>')) +
      '</table>' +
      (k.error ? '<p style="color:#d93025;margin:10px 0 0"><b>' + esc(k.error) + '</b></p>' : '') +
      ((k.warnings || []).length ? '<div class="mt" style="margin-top:8px">Notes from the last indexing:<ul style="margin:4px 0">' + k.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="bar" style="margin:14px 0 0"><button class="btn" data-act="netai-pick">Upload / replace document</button>' +
      '<button class="btn s" data-act="netai-reindex">Re-index now</button>' +
      '<a class="btn s" style="text-decoration:none" href="#" data-download="/api/netai/kb/download">Download current</a>' +
      '<a class="btn s" style="text-decoration:none" href="#" data-download="/api/netai/kb/template">Download blank template</a>' +
      '<input type="file" id="netai-file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden></div>' +
      '<p class="mt" style="margin:8px 0 0">You can also copy the file into the <code>knowledge-base</code> folder on the server: Net AI notices the change and re-indexes within a few seconds. A bad upload never replaces a working document (the previous version is kept in <code>knowledge-base/versions</code>).</p></div>' +

      '<div class="card"><h3 style="margin-top:0">AI provider (fallback when the Knowledge Base has no answer)</h3><table>' +
      kv('Connection', provHtml) +
      kv('Provider / model', p.unknownProvider ? '<b style="color:#d93025">Unknown provider name in NETAI_PROVIDER</b>' : esc(p.provider) + ' / ' + esc(p.model) + (p.baseUrlCustom ? ' <span class="mt">(custom endpoint)</span>' : '')) +
      kv('Last success', fmt(p.lastOk)) +
      kv('Last error', p.lastError ? '<span style="color:#d93025">' + esc(p.lastError) + '</span> <span class="mt">' + fmt(p.lastErrorAt) + '</span>' : '—') +
      kv('Calls / failures', esc(p.calls) + ' / ' + esc(p.failures) + ' <span class="mt">since Netpaq started</span>') +
      kv('Link checking', s.verifyLinks ? 'On: only links the server could open are shown to clients' : '<span style="color:#d99100">Off: only curated vendor portals and RFC links are shown</span>') +
      '</table><div class="bar" style="margin:14px 0 0"><button class="btn s" data-act="netai-test" ' + (p.configured ? '' : 'disabled style="opacity:.5"') + '>Test connection</button><span id="netai-testres" class="mt" style="align-self:center"></span></div></div>' +

      '<div class="card"><h3 style="margin-top:0">Activity</h3><table>' +
      kv('Last 24 hours', 'Knowledge Base answers: <b>' + st.last24h.kb + '</b> &nbsp; AI answers: <b>' + st.last24h.ai + '</b> &nbsp; Other (greetings, notices): <b>' + st.last24h.system + '</b>') +
      kv('Stored chats', esc(st.sessions) + ' sessions, ' + esc(st.messages) + ' messages <span class="mt">(automatically deleted after the retention period; clients can clear their own chat)</span>') +
      '</table></div>' +

      '<div class="card"><h3 style="margin-top:0">Test a question (no AI is called)</h3><div class="bar" style="margin-bottom:8px"><input id="netai-q" placeholder="e.g. DHCP kya hota hai?" style="flex:1;min-width:220px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)"><button class="btn" data-act="netai-testq">Check match</button></div><div id="netai-qres" class="mt"></div></div>' +

      '<div class="card"><h3 style="margin-top:0">Entries read from the document</h3><div class="bar"><input type="search" id="netai-search" placeholder="Search entries..." style="flex:1;min-width:200px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)"></div><div id="netai-entries"><div class="empty">Loading...</div></div></div>' +

      '<div class="card"><h3 style="margin-top:0">Net AI log <button class="btn s" style="float:right;padding:3px 10px" data-act="netai-clearlog">Clear log</button></h3>' +
      (s.logs.length ? '<div style="overflow-x:auto"><table><tr><th>Time<th>Level<th>Area<th>Message</tr>' + s.logs.map(function (l) { return '<tr><td style="white-space:nowrap">' + fmt(l.at) + '<td>' + bd(l.level, l.level === 'error' ? '#d93025' : l.level === 'warn' ? '#d99100' : '#6b7b86') + '<td>' + esc(l.area) + '<td>' + esc(l.message); }).join('') + '</table></div>' : '<div class="empty">No log entries</div>') + '</div>';
    loadEntries();
  }

  async function loadEntries() {
    try { ENTRIES = (await api('/api/netai/kb/entries')).entries; } catch (e) { ENTRIES = []; }
    renderEntries();
  }
  function renderEntries() {
    var el = document.getElementById('netai-entries'); if (!el) return;
    var q = (document.getElementById('netai-search') || { value: '' }).value.trim().toLowerCase();
    var rows = ENTRIES.filter(function (e) { return !q || (e.category + ' ' + e.question + ' ' + e.keywords.join(' ')).toLowerCase().indexOf(q) >= 0; });
    el.innerHTML = rows.length ? '<div style="overflow-x:auto"><table><tr><th>#<th>Category<th>Question<th>Keywords<th>Answer starts with</tr>' + rows.map(function (e) {
      return '<tr><td>' + e.id + '<td>' + esc(e.category) + '<td><b>' + esc(e.question) + '</b><td class="mt">' + esc(e.keywords.slice(0, 6).join(', ')) + '<td class="mt" dir="auto">' + esc(e.answerPreview);
    }).join('') + '</table></div>' : '<div class="empty">' + (ENTRIES.length ? 'No entries match.' : 'No entries available. Check the document status above.') + '</div>';
  }

  // ---- actions (the admin page routes clicks on [data-act] to H[...]) ----
  H['netai-pick'] = function () { document.getElementById('netai-file').click(); };
  H['netai-reindex'] = async function (el) {
    el.disabled = true;
    try { var r = await api('/api/netai/kb/reindex', { method: 'POST' }); toast('<b>Re-indexed</b><br>' + r.kb.entries + ' entries', 'ok'); }
    catch (e) { toast('<b>Re-index failed</b><br>' + esc(e.data && e.data.kb && e.data.kb.error || e.message), 'er'); }
    await window.netaiPage(host);
  };
  H['netai-test'] = async function (el) {
    el.disabled = true; var out = document.getElementById('netai-testres'); out.textContent = 'Testing...';
    try { var r = await api('/api/netai/provider/test', { method: 'POST' }); out.innerHTML = '<span style="color:#1f9d55">Connected (' + r.ms + ' ms)</span>'; }
    catch (e) { out.innerHTML = '<span style="color:#d93025">' + esc(e.message) + '</span>'; }
    setTimeout(function () { window.netaiPage(host); }, 1800);
  };
  H['netai-testq'] = async function () {
    var v = document.getElementById('netai-q').value.trim(), out = document.getElementById('netai-qres'); if (!v) return;
    try {
      var r = await api('/api/netai/kb/test', { method: 'POST', body: { text: v } });
      out.innerHTML = 'Detected language: <b>' + esc(r.language) + '</b>. ' + (r.wouldUseKnowledgeBase ? bd('Would answer from Knowledge Base', '#1f9d55') : bd('No reliable match: AI fallback', '#d99100')) +
        (r.candidates.length ? '<table style="margin-top:8px"><tr><th>Score<th>Question<th>Category</tr>' + r.candidates.map(function (c) { return '<tr><td>' + c.score.toFixed(2) + '<td>' + esc(c.question) + '<td>' + esc(c.category); }).join('') + '</table>' : '<div style="margin-top:6px">No candidate entries.</div>') +
        '<div style="margin-top:6px">Rules: score of ' + r.thresholds.sure + ' or more is used directly; between ' + r.thresholds.gray + ' and ' + r.thresholds.sure + ' the AI (if configured) double-checks the match.</div>';
    } catch (e) { out.innerHTML = '<span style="color:#d93025">' + esc(e.message) + '</span>'; }
  };
  H['netai-clearlog'] = async function () { await api('/api/netai/logs/clear', { method: 'POST' }); await window.netaiPage(host); };

  document.addEventListener('change', async function (e) {
    var f = e.target; if (!f || f.id !== 'netai-file' || !f.files.length) return;
    var fd = new FormData(); fd.append('file', f.files[0]); f.value = '';
    try {
      var r = await api('/api/netai/kb/upload', { method: 'POST', body: fd });
      toast('<b>Knowledge Base updated</b><br>' + r.kb.entries + ' entries indexed' + ((r.warnings || []).length ? '<br><small>' + esc(r.warnings.join(' ')) + '</small>' : ''), 'ok');
    } catch (err) { toast('<b>Upload not applied</b><br>' + esc(err.message) + '<br><small>The current Knowledge Base was not changed.</small>', 'er'); }
    if (host && tab === 'Net AI') await window.netaiPage(host);
  });
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'netai-search') renderEntries(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'netai-q') H['netai-testq'](); });
})();
