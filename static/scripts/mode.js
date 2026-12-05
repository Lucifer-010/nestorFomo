/* Light/dark mode. Light is the default; the choice is cached in localStorage. */
(function () {
  var root = document.documentElement, KEY = 'site_mode';
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  root.dataset.mode = saved || root.dataset.defaultMode || 'light';
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-mode-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var next = root.dataset.mode === 'dark' ? 'light' : 'dark';
        root.classList.add('theme-fade'); root.dataset.mode = next;
        try { localStorage.setItem(KEY, next); } catch (e) {}
        setTimeout(function () { root.classList.remove('theme-fade'); }, 400);
      });
    });
  });
})();
