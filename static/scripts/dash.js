(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // entrance
  if (window.gsap) gsap.from('[data-in]', { y: 24, opacity: 0, duration: .8, stagger: .07, ease: 'expo.out', clearProps: 'all' });
  $$('.line-p').forEach(p => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l;
    if (window.gsap) gsap.to(p, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', delay: .3 }); else p.style.strokeDashoffset = 0; });

  // "More" bottom sheet
  const sheet = $('[data-sheet]'), more = $('[data-more]');
  more?.addEventListener('click', () => sheet.classList.add('is-open'));
  sheet?.addEventListener('click', e => { if (e.target === sheet) sheet.classList.remove('is-open'); });

  // chips (single-select within a group)
  $$('.chips').forEach(g => g.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    $$('.chip', g).forEach(x => x.classList.toggle('is-on', x === c));
  }));

  // switches
  $$('[data-switch]').forEach(s => s.addEventListener('click', () => {
    const on = s.classList.toggle('is-on');
    window.showToast?.(on ? 'Preference enabled' : 'Preference disabled', 'info');
  }));

  // quick amounts
  $$('.quick').forEach(q => q.addEventListener('click', e => {
    const b = e.target.closest('button'); const i = $('[data-amount]'); if (b && i && /^[\d,]+$/.test(b.textContent)) i.value = b.textContent;
  }));

  // trade room
  const price = $('[data-price]');
  if (price) {
    let dec = 4, cur = 1.0842, buy = true;
    const ask = $('[data-ask]'), bid = $('[data-bid]'), place = $('[data-place]');
    const render = () => { const sp = cur * (dec > 3 ? 0.00002 : 0.0001); price.textContent = cur.toFixed(dec); ask.textContent = (cur + sp).toFixed(dec); bid.textContent = (cur - sp).toFixed(dec); };
    $('[data-symbols]').addEventListener('click', e => {
      const c = e.target.closest('.chip'); if (!c) return;
      cur = parseFloat(c.dataset.p); dec = c.dataset.p.split('.')[1]?.length || 0; if (cur > 1000) dec = 1;
      $('[data-sym]').textContent = c.textContent; render();
    });
    setInterval(() => { cur += cur * (Math.random() - .5) * 0.0004; render(); }, 1200);
    $$('.side-toggle button').forEach(b => b.addEventListener('click', () => {
      buy = b.classList.contains('buy');
      $$('.side-toggle button').forEach(x => x.classList.toggle('is-on', x === b));
      place.textContent = buy ? 'Place buy order' : 'Place sell order';
    }));
    $$('[data-step]').forEach(b => b.addEventListener('click', () => {
      const i = $('[data-vol]'); i.value = Math.max(.01, (parseFloat(i.value) || 0) + parseFloat(b.dataset.step)).toFixed(2);
    }));
    $$('[data-tab]').forEach(t => t.addEventListener('click', () => {
      $$('[data-tab]').forEach(x => x.classList.toggle('is-on', x === t));
      $$('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== t.dataset.tab);
    }));
    place.addEventListener('click', () => { place.textContent = 'Order sent ✓'; window.showToast?.('Order placed in demo trade room', 'success'); setTimeout(() => place.textContent = buy ? 'Place buy order' : 'Place sell order', 1600); });
    render();
  }
})();
