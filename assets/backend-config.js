(function () {
  'use strict';

  var BACKEND_BASE = 'https://pension-possibility-resources-intelligence.trycloudflare.com';

  function localDefault() {
    var h = location.hostname;
    if ((h === 'localhost' || h === '127.0.0.1') && location.port === '4173') {
      return location.origin;
    }
    return '';
  }

  function getBase() {
    return localDefault() || BACKEND_BASE;
  }

  function url(path) {
    return new URL(path, getBase()).toString();
  }

  window.NPBackend = {
    getBase: getBase,
    url: url
  };
})();
