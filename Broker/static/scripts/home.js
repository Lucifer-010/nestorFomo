/* Home page: live (simulated) quotes, candle chart, markets table, calculator. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const rnd = (a = 1) => (Math.random() - .5) * a;

  /* ---------- market data (simulated) ---------- */
  const SRC = {
    forex: [
      ['EUR/USD', 1.0842, 4, .0004], ['GBP/USD', 1.2671, 4, .0004], ['USD/JPY', 155.62, 2, .0004],
      ['AUD/USD', .6612, 4, .0005], ['USD/CAD', 1.3661, 4, .0004], ['USD/CHF', .8945, 4, .0004],
      ['NZD/USD', .6042, 4, .0005], ['EUR/GBP', .8556, 4, .0003], ['EUR/JPY', 168.72, 2, .0004],
      ['GBP/JPY', 197.18, 2, .0005], ['EUR/CHF', .9698, 4, .0003],
    ],
    metals: [['XAU/USD', 2341.2, 2, .0007], ['XAG/USD', 29.41, 3, .001], ['XPT/USD', 1012.5, 1, .001], ['XPD/USD', 962.3, 1, .0012]],
    indices: [['US500', 5321.4, 1, .0006], ['NAS100', 18720.5, 1, .0008], ['GER40', 18622.1, 1, .0007], ['UK100', 8312.7, 1, .0006]],
    crypto: [
      ['BTC/USD', 67480, 0, .002], ['ETH/USD', 3512.4, 1, .0025], ['SOL/USD', 172.35, 2, .003],
      ['XRP/USD', .5231, 4, .003], ['BNB/USD', 612.4, 2, .0025], ['ADA/USD', .4580, 4, .003],
      ['DOGE/USD', .1624, 4, .0035], ['AVAX/USD', 36.85, 2, .003], ['DOT/USD', 7.14, 2, .003],
      ['LINK/USD', 16.42, 2, .003], ['LTC/USD', 84.30, 2, .0025], ['ATOM/USD', 8.76, 2, .003],
    ],
    stocks: [
      ['AAPL', 228.50, 2, .001], ['MSFT', 428.90, 2, .001], ['NVDA', 142.50, 2, .0016],
      ['TSLA', 248.30, 2, .0018], ['AMZN', 204.60, 2, .0012], ['AMD', 156.80, 2, .0015],
      ['NFLX', 754.20, 2, .0012], ['V', 289.40, 2, .0009], ['MA', 498.10, 2, .0009],
      ['GS', 518.60, 2, .001], ['WMT', 82.40, 2, .0008], ['XOM', 119.30, 2, .0009],
    ],
    energy: [['BRENT', 82.14, 2, .0009], ['WTI', 78.02, 2, .001], ['NATGAS', 2.61, 3, .002]],
  };
  const all = {};
  const book = {};
  Object.entries(SRC).forEach(([k, arr]) => book[k] = arr.map(([n, p, d, v]) => {
    const series = [p]; for (let i = 0; i < 28; i++) series.unshift(series[0] * (1 + rnd(v * 3)));
    const it = { n, p: series[series.length - 1], open: series[0], d, v, series };
    all[n] = it; return it;
  }));
  const fmt = it => it.p.toLocaleString(undefined, { minimumFractionDigits: it.d, maximumFractionDigits: it.d });
  const chg = it => (it.p / it.open - 1) * 100;
  const pathOf = it => {
    const s = it.series, mn = Math.min(...s), mx = Math.max(...s), r = (mx - mn) || (Math.abs(mn) * 1e-4) || 1;
    return s.map((v, i) => (i ? 'L' : 'M') + (i / (s.length - 1) * 100).toFixed(1) + ' ' + (29 - (v - mn) / r * 26).toFixed(1)).join(' ');
  };
  const spark = (svg, it) => {
    if (!svg) return;
    const p = svg.querySelector('path');
    if (p) p.setAttribute('d', pathOf(it));
    svg.classList.toggle('dn', chg(it) < 0);
  };
  const tick = () => Object.values(all).forEach(it => { it.p *= 1 + rnd(it.v); it.series.push(it.p); it.series.shift(); });

  /* ---------- quote cards ---------- */
  const renderQuotes = () => $$('[data-quote]').forEach(el => {
    const it = all[el.dataset.quote]; if (!it) return;
    const c = chg(it);
    $('.q-price', el).textContent = fmt(it);
    const e = $('.q-chg', el);
    e.textContent = (c >= 0 ? '▲ ' : '▼ ') + Math.abs(c).toFixed(2) + '%';
    e.className = 'q-chg ' + (c >= 0 ? 'up' : 'dn');
    spark($('.spark', el), it);
  });

  /* ---------- markets table ---------- */
  const SYM_IMG = {
    'EUR/USD': '/static/images/markets/fx-eur-usd.svg',
    'GBP/USD': '/static/images/markets/fx-gbp-usd.svg',
    'USD/JPY': '/static/images/markets/fx-usd-jpy.svg',
    'AUD/USD': '/static/images/markets/fx-aud-usd.svg',
    'USD/CAD': '/static/images/markets/fx-usd-cad.svg',
    'USD/CHF': '/static/images/markets/fx-usd-chf.svg',
    'NZD/USD': '/static/images/markets/fx-nzd-usd.svg',
    'EUR/GBP': '/static/images/markets/fx-eur-gbp.svg',
    'EUR/JPY': '/static/images/markets/fx-eur-jpy.svg',
    'GBP/JPY': '/static/images/markets/fx-gbp-jpy.svg',
    'EUR/CHF': '/static/images/markets/fx-eur-chf.svg',
    'XAU/USD': '/static/images/markets/fx-xau-usd.svg',
    'XAG/USD': '/static/images/markets/metal-xag-usd.svg',
    'XPT/USD': '/static/images/markets/metal-xpt-usd.svg',
    'XPD/USD': '/static/images/markets/metal-xpd-usd.svg',
    'US500': '/static/images/markets/idx-us500.svg',
    'NAS100': '/static/images/markets/idx-nas100.svg',
    'GER40': '/static/images/markets/idx-ger40.svg',
    'UK100': '/static/images/markets/idx-uk100.svg',
    'BRENT': '/static/images/markets/energy-brent.svg',
    'WTI': '/static/images/markets/energy-wti.svg',
    'NATGAS': '/static/images/markets/energy-natgas.svg',
    'BTC/USD': '/static/images/markets/crypto-btc.svg',
    'ETH/USD': '/static/images/markets/crypto-eth.svg',
    'SOL/USD': '/static/images/markets/crypto-sol.svg',
    'XRP/USD': '/static/images/markets/crypto-xrp.svg',
    'BNB/USD': '/static/images/markets/crypto-bnb.svg',
    'ADA/USD': '/static/images/markets/crypto-ada.svg',
    'DOGE/USD': '/static/images/markets/crypto-doge.svg',
    'AVAX/USD': '/static/images/markets/crypto-avax.svg',
    'DOT/USD': '/static/images/markets/crypto-dot.svg',
    'LINK/USD': '/static/images/markets/crypto-link.svg',
    'LTC/USD': '/static/images/markets/crypto-ltc.svg',
    'ATOM/USD': '/static/images/markets/crypto-atom.svg',
    'AAPL': '/static/images/markets/pair-icon-aapl.img.svg',
    'MSFT': '/static/images/markets/pair-icon-msft.img.svg',
    'NVDA': '/static/images/markets/pair-icon-nvda.img.svg',
    'TSLA': '/static/images/markets/pair-icon-tsla.img.svg',
    'AMZN': '/static/images/markets/pair-icon-amzn.img.svg',
    'AMD': '/static/images/markets/pair-icon-amd.img.svg',
    'NFLX': '/static/images/markets/pair-icon-nflx.img.svg',
    'V': '/static/images/markets/pair-icon-v.img.svg',
    'MA': '/static/images/markets/pair-icon-ma.img.svg',
    'GS': '/static/images/markets/pair-icon-gs.img.svg',
    'WMT': '/static/images/markets/pair-icon-wmt.img.svg',
    'XOM': '/static/images/markets/pair-icon-xom.img.svg',
  };
  const list = $('[data-mk-list]'); let tab = 'forex', prev = {};
  const renderList = (flash) => {
    if (!list || !book[tab]) return;
    list.innerHTML = book[tab].map(it => {
      const c = chg(it), up = c >= 0, f = flash && prev[it.n] != null ? (it.p >= prev[it.n] ? 'flash-up' : 'flash-dn') : '';
      const ic = SYM_IMG[it.n] ? `<img class="mkt-ico" src="${SYM_IMG[it.n]}" alt="${it.n}" loading="lazy">` : '';
      return `<div class="mk__row ${f}"><span class="mkt-cell">${ic}<b>${it.n}</b></span><span class="p">${fmt(it)}</span><span class="${up ? 'up' : 'dn'}">${up ? '+' : '−'}${Math.abs(c).toFixed(2)}%</span>
        <svg class="spark ${up ? '' : 'dn'}" viewBox="0 0 100 32" preserveAspectRatio="none"><path d="${pathOf(it)}"/></svg><a class="go" href="/signup/">Trade</a></div>`;
    }).join('');
    book[tab].forEach(it => prev[it.n] = it.p);
  };
  $('[data-mk-tabs]')?.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    $$('[data-t]', b.parentElement).forEach(x => x.classList.toggle('is-on', x === b));
    tab = b.dataset.t; prev = {}; renderList(false);
  });

  /* ---------- candlestick chart ---------- */
  const cv = $('[data-candles]');
  if (cv) {
    const ctx = cv.getContext('2d'); let W = 0, H = 0, candles = [], price = 1.0842, open0 = price, n = 0;
    const size = () => {
      const r = devicePixelRatio || 1;
      W = cv.clientWidth || 280;
      H = cv.clientHeight || 150;
      cv.width = Math.round(W * r);
      cv.height = Math.round(H * r);
      ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    const newCandle = () => { const o = price; candles.push({ o, h: o, l: o, c: o }); if (candles.length > 38) candles.shift(); };
    function step() { const c = candles[candles.length - 1]; price *= 1 + rnd(.0007); c.c = price; c.h = Math.max(c.h, price); c.l = Math.min(c.l, price); }
    for (let i = 0; i < 38; i++) { newCandle(); for (let k = 0; k < 6; k++) step(); }
    const draw = () => {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      const hi = Math.max(...candles.map(c => c.h)), lo = Math.min(...candles.map(c => c.l)), r = (hi - lo) || 1e-4, pad = 8;
      const y = v => pad + (hi - v) / r * (H - pad * 2), cw = W / candles.length;
      ctx.strokeStyle = css('--line') || 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, H * i / 4); ctx.lineTo(W, H * i / 4); ctx.stroke(); }
      const upCol = css('--up') || '#2f8a5e', dnCol = css('--dn') || '#c4524a';
      candles.forEach((c, i) => {
        const up = c.c >= c.o, col = up ? upCol : dnCol, x = i * cw + cw / 2;
        ctx.strokeStyle = ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x, y(c.h)); ctx.lineTo(x, y(c.l)); ctx.stroke();
        const t = y(Math.max(c.o, c.c)), h = Math.max(2, Math.abs(y(c.o) - y(c.c)));
        ctx.fillRect(x - cw * .3, t, Math.max(2, cw * .6), h);
      });
      ctx.setLineDash([3, 3]); ctx.strokeStyle = css('--muted') || '#6b7a89';
      ctx.beginPath(); ctx.moveTo(0, y(price)); ctx.lineTo(W, y(price)); ctx.stroke(); ctx.setLineDash([]);
    };
    const upd = () => {
      const lp = $('[data-live-price]'), lc = $('[data-live-chg]'), bid = $('[data-bid]'), ask = $('[data-ask]');
      if (lp) lp.textContent = price.toFixed(4);
      const c = (price / open0 - 1) * 100;
      if (lc) {
        lc.textContent = (c >= 0 ? '▲ ' : '▼ ') + Math.abs(c).toFixed(2) + '%';
        lc.classList.toggle('dn', c < 0);
        lc.classList.toggle('up', c >= 0);
      }
      if (bid) bid.textContent = (price - .00010).toFixed(4);
      if (ask) ask.textContent = (price + .00010).toFixed(4);
    };
    size(); draw(); upd();
    if (window.ResizeObserver) new ResizeObserver(() => { size(); draw(); }).observe(cv);
    else addEventListener('resize', () => { size(); draw(); });
    setInterval(() => { if (++n % 8 === 0) newCandle(); step(); draw(); upd(); }, 450);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'data-theme'] });
  }

  /* ---------- calculator ---------- */
  const calc = $('[data-calc]');
  if (calc) {
    const g = k => $(`[data-c=${k}]`, calc), o = k => $(`[data-o=${k}]`, calc);
    const CONF = { 'EUR/USD': { size: 1e5, pip: 1e-4, spr: .1 }, 'GBP/USD': { size: 1e5, pip: 1e-4, spr: .2 }, 'XAU/USD': { size: 100, pip: .1, spr: 2.5 }, 'BTC/USD': { size: 1, pip: 1, spr: 30 } };
    const usd = v => '$' + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const run = () => {
      const s = g('sym').value, c = CONF[s], lots = Math.max(0, parseFloat(g('lots').value) || 0), lev = parseInt(g('lev').value.split(':')[1]) || 100, p = all[s].p;
      const pipVal = lots * c.size * c.pip;
      o('margin').textContent = usd(lots * c.size * p / lev);
      o('pip').textContent = usd(pipVal);
      o('spread').textContent = usd(pipVal * c.spr);
      o('comm').textContent = usd(lots * 6);
    };
    calc.addEventListener('input', run); run();
  }

  /* ---------- spread bars + latency ---------- */
  if (window.gsap && window.ScrollTrigger) {
    $$('[data-bar]').forEach(b => gsap.to(b, { width: b.dataset.bar + '%', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: b, start: 'top 90%' } }));
  } else $$('[data-bar]').forEach(b => b.style.width = b.dataset.bar + '%');
  setInterval(() => $$('[data-lat]').forEach(e => e.textContent = (parseFloat(e.dataset.lat) + Math.random() * .2).toFixed(1) + ' ms'), 1800);

  /* ---------- go ---------- */
  renderQuotes(); renderList(false);
  setInterval(() => { tick(); renderQuotes(); renderList(true); }, 1600);
})();
