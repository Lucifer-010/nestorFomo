(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* tabs: [data-tabs] > buttons[data-tab]; panes [data-pane] in same [data-tabgroup] */
  $$('[data-tabgroup]').forEach(g => {
    const btns = $$('[data-tab]', g), panes = $$('[data-pane]', g);
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.classList.toggle('is-on', x === b));
      panes.forEach(p => { const on = p.dataset.pane === b.dataset.tab; p.hidden = !on;
        if (on && hasGsap) gsap.from(p.children, { y: 16, opacity: 0, duration: .5, stagger: .05, ease: 'power3.out', clearProps: 'all' }); });
    }));
  });

  /* live price boards with sparklines */
  const spark = (pts, w = 100, h = 28) => {
    const min = Math.min(...pts), max = Math.max(...pts), r = max - min || 1;
    return 'M' + pts.map((v, i) => `${(i / (pts.length - 1) * w).toFixed(1)} ${(h - 3 - (v - min) / r * (h - 6)).toFixed(1)}`).join(' L');
  };
  $$('.brow[data-p]').forEach(row => {
    let p = parseFloat(row.dataset.p), dec = +row.dataset.d || 4, base = p;
    const pts = Array.from({ length: 24 }, (_, i) => p * (1 + Math.sin(i / 3 + p % 7) * .002 + (i / 24 - .5) * .003));
    const px = $('.px', row), chg = $('.chg', row), path = $('svg path', row);
    const render = (dir) => {
      px.textContent = p.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
      const c = (p / base - 1) * 100; chg.textContent = (c >= 0 ? '▲ ' : '▼ ') + Math.abs(c).toFixed(2) + '%'; chg.className = 'chg ' + (c >= 0 ? 'up' : 'dn');
      if (path) path.setAttribute('d', spark(pts));
      if (dir) { px.classList.remove('flash-up', 'flash-dn'); void px.offsetWidth; px.classList.add(dir > 0 ? 'flash-up' : 'flash-dn'); setTimeout(() => px.classList.remove('flash-up', 'flash-dn'), 500); }
    };
    render(0);
    setInterval(() => { const d = (Math.random() - .5) * .0007 * p; p += d; pts.push(p); pts.shift(); render(d); }, 1400 + Math.random() * 1600);
  });

  /* animated bars when visible */
  const bars = $$('[data-bar]');
  bars.forEach(b => {
    const set = () => { b.style.transition = 'width 1.4s cubic-bezier(.22,.8,.2,1)'; b.style.width = b.dataset.bar + '%'; };
    if (hasGsap) ScrollTrigger.create({ trigger: b, start: 'top 92%', once: true, onEnter: set }); else set();
  });

  /* image clip reveal */
  if (hasGsap) {
    $$('.photo[data-clip]').forEach(p => gsap.from(p, { clipPath: 'inset(0 0 100% 0)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 88%' } }));
    $$('[data-fade-up]').forEach(el => gsap.from(el.children, { y: 40, opacity: 0, duration: .9, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
    $$('.steps2>div').forEach((d, i) => gsap.from(d, { y: 30, opacity: 0, duration: .8, delay: i * .08, scrollTrigger: { trigger: d, start: 'top 90%' } }));
    gsap.utils.toArray('.chipcard').forEach((c, i) => gsap.to(c, { y: i ? 10 : -10, duration: 2.6 + i, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  }

  /* card tilt (desktop) */
  if (hasGsap && matchMedia('(hover:hover) and (min-width:900px)').matches) {
    $$('.plan,.member .av').forEach(c => {
      c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); gsap.to(c, { rotationY: ((e.clientX - r.left) / r.width - .5) * 6, rotationX: -((e.clientY - r.top) / r.height - .5) * 6, transformPerspective: 800, duration: .4 }); });
      c.addEventListener('mouseleave', () => gsap.to(c, { rotationX: 0, rotationY: 0, duration: .6 }));
    });
  }

  /* search filters: input[data-filter="#id"] filters children by text */
  $$('[data-filter]').forEach(inp => inp.addEventListener('input', () => {
    const q = inp.value.toLowerCase();
    $$(inp.dataset.filter + ' > *').forEach(el => { el.hidden = q && !el.textContent.toLowerCase().includes(q); });
  }));

  /* calculators */
  const fee = $('[data-feecalc]');
  if (fee) {
    const lots = $('[name=lots]', fee), acc = $('[name=acc]', fee), out = $$('[data-out]', fee);
    const upd = () => { const l = parseFloat(lots.value) || 0; const [spr, com] = acc.value.split(',').map(Number);
      const spread = spr * 10 * l, comm = com * l, total = spread + comm;
      $('[data-lv]', fee).textContent = l.toFixed(2);
      out[0].textContent = '$' + spread.toFixed(2); out[1].textContent = '$' + comm.toFixed(2); out[2].textContent = '$' + total.toFixed(2); out[3].textContent = '$' + (total * 20).toFixed(0); };
    lots.addEventListener('input', upd); acc.addEventListener('change', upd); upd();
  }
  const ib = $('[data-ibcalc]');
  if (ib) {
    const v = $('[name=vol]', ib), c = $('[name=cl]', ib), r = $('[name=rate]', ib);
    const upd = () => { const m = (+v.value) * (+c.value) * (+r.value); $('[data-vv]', ib).textContent = (+v.value) + ' lots'; $('[data-cv]', ib).textContent = c.value + ' clients';
      $('[data-m]', ib).textContent = '$' + m.toLocaleString(); $('[data-y]', ib).textContent = '$' + (m * 12).toLocaleString(); };
    [v, c, r].forEach(x => x.addEventListener('input', upd)); upd();
  }
})();
