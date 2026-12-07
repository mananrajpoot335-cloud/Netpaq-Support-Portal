(function () {
  'use strict';

  var KEY = 'np_public_backend_base';

  function localDefault() {
    var h = location.hostname;
    if ((h === 'localhost' || h === '127.0.0.1') && location.port === '4173') {
      return location.origin;
    }
    return '';
  }

  function clean(value) {
    value = String(value || '').trim();
    if (!value) throw new Error('Please configure the support server URL first.');

    var u = new URL(value);
    var local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';

    if (u.username || u.password || u.search || u.hash || (u.pathname !== '/' && u.pathname !== '')) {
      throw new Error('Enter only the base server URL, without a path or credentials.');
    }
    if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) {
      throw new Error('Remote support server URL must use HTTPS.');
    }
    return u.origin;
  }

  function saved() {
    try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; }
  }

  function getBase() {
    return saved() || localDefault();
  }

  function url(path) {
    var base = getBase();
    if (!base) throw new Error('Support server URL is not configured. Enter the current HTTPS Tunnel URL above.');
    return new URL(path, base).toString();
  }

  function render() {
    if (document.getElementById('np-backend-config')) return;

    var style = document.createElement('style');
    style.textContent =
      '#np-backend-config{padding:10px 16px;background:#eef5f7;border-bottom:1px solid #cbd9df;color:#173a47;font:13px/1.45 system-ui,sans-serif}' +
      '#np-backend-config .np-inner{max-width:1100px;margin:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
      '#np-backend-config input{flex:1;min-width:220px;padding:9px 10px;border:1px solid #aebfc7;border-radius:7px;font:inherit;background:#fff;color:#173a47}' +
      '#np-backend-config button{padding:9px 14px;border:0;border-radius:7px;background:#0b7a86;color:#fff;font-weight:700;cursor:pointer}' +
      '#np-backend-config small{width:100%;color:#526873}' +
      '@media(prefers-color-scheme:dark){#np-backend-config{background:#172b34;color:#e0edf1;border-color:#344c56}#np-backend-config input{background:#10212a;color:#fff;border-color:#526873}#np-backend-config small{color:#b7cbd3}}';
    document.head.appendChild(style);

    var bar = document.createElement('section');
    bar.id = 'np-backend-config';
    bar.innerHTML =
      '<div class="np-inner">' +
      '<strong>Support server:</strong>' +
      '<input id="np-backend-url" type="url" placeholder="https://your-current-tunnel.trycloudflare.com" aria-label="Support server HTTPS URL">' +
      '<button id="np-backend-save" type="button">Save URL</button>' +
      '<small id="np-backend-status" role="status"></small>' +
      '</div>';

    document.body.insertAdjacentElement('afterbegin', bar);

    var field = document.getElementById('np-backend-url');
    var status = document.getElementById('np-backend-status');
    field.value = saved() || localDefault();

    function updateStatus() {
      var base = getBase();
      status.textContent = base
        ? 'Connected URL selected: ' + base
        : 'Not configured. Enter the current HTTPS Tunnel URL to use ticket, tracking, warranty and Net AI services.';
    }

    document.getElementById('np-backend-save').addEventListener('click', function () {
      try {
        var value = clean(field.value);
        localStorage.setItem(KEY, value);
        field.value = value;
        updateStatus();
        window.dispatchEvent(new Event('np-backend-change'));
      } catch (e) {
        status.textContent = e.message || 'Invalid server URL.';
      }
    });

    updateStatus();
  }

  window.NPBackend = {
    getBase: getBase,
    url: url,
    setBase: function (value) {
      var v = clean(value);
      localStorage.setItem(KEY, v);
      window.dispatchEvent(new Event('np-backend-change'));
      return v;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
