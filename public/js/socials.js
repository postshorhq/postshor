(function () {
  function isSafeHttpUrl(val) {
    if (typeof val !== 'string') return false;
    var trimmed = val.trim();
    return /^https?:\/\/[^\s]+$/i.test(trimmed);
  }

  fetch('/api/config')
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (c) {
      var s = (c && c.socials) || {};
      document.querySelectorAll('[data-soc]').forEach(function (a) {
        var key = a.getAttribute('data-soc');
        var u = key ? s[key] : '';
        if (isSafeHttpUrl(u)) {
          a.href = u.trim();
          a.hidden = false;
        } else {
          a.removeAttribute('href');
          a.hidden = true;
        }
      });
      document.querySelectorAll('[data-soc-group]').forEach(function (group) {
        var anyVisible = Boolean(group.querySelector('[data-soc]:not([hidden])'));
        group.hidden = !anyVisible;
      });
    })
    .catch(function () {});
})();
