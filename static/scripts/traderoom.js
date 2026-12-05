(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = $('.tr'); if (!root) return;

  const STORE_KEY = 'broker_traderoom_real_v1_' + (root.dataset.user || '0');

  /* ---------- instruments ---------- */
  const INS = [
    // Forex (11)
    { s: 'EUR/USD', d: 'Euro vs US Dollar', cat: 'fx', img: '/static/images/markets/fx-eur-usd.svg', p: 1.08420, dec: 5, pip: 1e-4, size: 1e5, spr: 0.2, vol: 3e-5 },
    { s: 'GBP/USD', d: 'Pound vs US Dollar', cat: 'fx', img: '/static/images/markets/fx-gbp-usd.svg', p: 1.26710, dec: 5, pip: 1e-4, size: 1e5, spr: 0.4, vol: 3.5e-5 },
    { s: 'USD/JPY', d: 'US Dollar vs Yen', cat: 'fx', img: '/static/images/markets/fx-usd-jpy.svg', p: 155.620, dec: 3, pip: 1e-2, size: 1e5, spr: 0.4, vol: 4e-3, jpy: true },
    { s: 'AUD/USD', d: 'Aussie vs US Dollar', cat: 'fx', img: '/static/images/markets/fx-aud-usd.svg', p: 0.66120, dec: 5, pip: 1e-4, size: 1e5, spr: 0.5, vol: 3e-5 },
    { s: 'USD/CAD', d: 'US Dollar vs Canadian Dollar', cat: 'fx', img: '/static/images/markets/fx-usd-cad.svg', p: 1.36610, dec: 5, pip: 1e-4, size: 1e5, spr: 0.5, vol: 3.2e-5 },
    { s: 'USD/CHF', d: 'US Dollar vs Swiss Franc', cat: 'fx', img: '/static/images/markets/fx-usd-chf.svg', p: 0.89450, dec: 5, pip: 1e-4, size: 1e5, spr: 0.4, vol: 3e-5 },
    { s: 'NZD/USD', d: 'New Zealand vs US Dollar', cat: 'fx', img: '/static/images/markets/fx-nzd-usd.svg', p: 0.60420, dec: 5, pip: 1e-4, size: 1e5, spr: 0.6, vol: 3.2e-5 },
    { s: 'EUR/GBP', d: 'Euro vs British Pound', cat: 'fx', img: '/static/images/markets/fx-eur-gbp.svg', p: 0.85560, dec: 5, pip: 1e-4, size: 1e5, spr: 0.4, vol: 2.5e-5 },
    { s: 'EUR/JPY', d: 'Euro vs Japanese Yen', cat: 'fx', img: '/static/images/markets/fx-eur-jpy.svg', p: 168.720, dec: 3, pip: 1e-2, size: 1e5, spr: 0.6, vol: 4.5e-3, jpy: true },
    { s: 'GBP/JPY', d: 'Pound vs Japanese Yen', cat: 'fx', img: '/static/images/markets/fx-gbp-jpy.svg', p: 197.180, dec: 3, pip: 1e-2, size: 1e5, spr: 0.8, vol: 5.5e-3, jpy: true },
    { s: 'EUR/CHF', d: 'Euro vs Swiss Franc', cat: 'fx', img: '/static/images/markets/fx-eur-chf.svg', p: 0.96980, dec: 5, pip: 1e-4, size: 1e5, spr: 0.4, vol: 2.5e-5 },
    // Metals
    { s: 'XAU/USD', d: 'Gold Spot', cat: 'metals', img: '/static/images/markets/fx-xau-usd.svg', p: 2341.20, dec: 2, pip: 0.1, size: 100, spr: 2.5, vol: 0.22 },
    { s: 'XAG/USD', d: 'Silver Spot', cat: 'metals', img: '/static/images/markets/metal-xag-usd.svg', p: 28.410, dec: 3, pip: 0.01, size: 1000, spr: 2.0, vol: 0.015 },
    { s: 'XPT/USD', d: 'Platinum Spot', cat: 'metals', img: '/static/images/markets/metal-xpt-usd.svg', p: 987.50, dec: 2, pip: 0.1, size: 10, spr: 1.5, vol: 0.12 },
    { s: 'XPD/USD', d: 'Palladium Spot', cat: 'metals', img: '/static/images/markets/metal-xpd-usd.svg', p: 962.30, dec: 2, pip: 0.1, size: 10, spr: 1.8, vol: 0.14 },
    // Indices
    { s: 'US500', d: 'S&P 500 Index', cat: 'idx', img: '/static/images/markets/idx-us500.svg', p: 5321.4, dec: 1, pip: 1, size: 10, spr: 0.4, vol: 0.9 },
    { s: 'NAS100', d: 'Nasdaq 100 Index', cat: 'idx', img: '/static/images/markets/idx-nas100.svg', p: 18720.5, dec: 1, pip: 1, size: 10, spr: 1.2, vol: 2.5 },
    { s: 'GER40', d: 'DAX 40 Index', cat: 'idx', img: '/static/images/markets/idx-ger40.svg', p: 18540.2, dec: 1, pip: 1, size: 10, spr: 1.2, vol: 2.2 },
    { s: 'UK100', d: 'FTSE 100 Index', cat: 'idx', img: '/static/images/markets/idx-uk100.svg', p: 8310.7, dec: 1, pip: 1, size: 10, spr: 1.0, vol: 1.1 },
    // Crypto (12)
    { s: 'BTC/USD', d: 'Bitcoin Spot', cat: 'crypto', img: '/static/images/markets/crypto-btc.svg', p: 67480.0, dec: 1, pip: 1, size: 1, spr: 18, vol: 16 },
    { s: 'ETH/USD', d: 'Ethereum Spot', cat: 'crypto', img: '/static/images/markets/crypto-eth.svg', p: 3512.40, dec: 2, pip: 0.1, size: 10, spr: 4, vol: 1.4 },
    { s: 'SOL/USD', d: 'Solana Spot', cat: 'crypto', img: '/static/images/markets/crypto-sol.svg', p: 172.35, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.12 },
    { s: 'XRP/USD', d: 'XRP Spot', cat: 'crypto', img: '/static/images/markets/crypto-xrp.svg', p: 0.5231, dec: 4, pip: 1e-4, size: 10000, spr: 2, vol: 0.0005 },
    { s: 'BNB/USD', d: 'BNB Spot', cat: 'crypto', img: '/static/images/markets/crypto-bnb.svg', p: 612.40, dec: 2, pip: 0.1, size: 10, spr: 2.5, vol: 0.35 },
    { s: 'ADA/USD', d: 'Cardano Spot', cat: 'crypto', img: '/static/images/markets/crypto-ada.svg', p: 0.4580, dec: 4, pip: 1e-4, size: 10000, spr: 2, vol: 0.0004 },
    { s: 'DOGE/USD', d: 'Dogecoin Spot', cat: 'crypto', img: '/static/images/markets/crypto-doge.svg', p: 0.1624, dec: 4, pip: 1e-4, size: 10000, spr: 2, vol: 0.0002 },
    { s: 'AVAX/USD', d: 'Avalanche Spot', cat: 'crypto', img: '/static/images/markets/crypto-avax.svg', p: 36.85, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.04 },
    { s: 'DOT/USD', d: 'Polkadot Spot', cat: 'crypto', img: '/static/images/markets/crypto-dot.svg', p: 7.14, dec: 2, pip: 0.01, size: 1000, spr: 2, vol: 0.009 },
    { s: 'LINK/USD', d: 'Chainlink Spot', cat: 'crypto', img: '/static/images/markets/crypto-link.svg', p: 16.42, dec: 2, pip: 0.01, size: 1000, spr: 2, vol: 0.02 },
    { s: 'LTC/USD', d: 'Litecoin Spot', cat: 'crypto', img: '/static/images/markets/crypto-ltc.svg', p: 84.30, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.07 },
    { s: 'ATOM/USD', d: 'Cosmos Spot', cat: 'crypto', img: '/static/images/markets/crypto-atom.svg', p: 8.76, dec: 2, pip: 0.01, size: 1000, spr: 2, vol: 0.01 },
    // Stocks (24)
    { s: 'AAPL', d: 'Apple Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-aapl.img.svg', p: 228.50, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.09 },
    { s: 'MSFT', d: 'Microsoft Corp.', cat: 'stocks', img: '/static/images/markets/pair-icon-msft.img.svg', p: 428.90, dec: 2, pip: 0.01, size: 50, spr: 3, vol: 0.16 },
    { s: 'NVDA', d: 'Nvidia Corp.', cat: 'stocks', img: '/static/images/markets/pair-icon-nvda.img.svg', p: 142.50, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.12 },
    { s: 'TSLA', d: 'Tesla Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-tsla.img.svg', p: 248.30, dec: 2, pip: 0.01, size: 100, spr: 4, vol: 0.20 },
    { s: 'AMZN', d: 'Amazon.com Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-amzn.img.svg', p: 204.60, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.10 },
    { s: 'AMD', d: 'Advanced Micro Devices', cat: 'stocks', img: '/static/images/markets/pair-icon-amd.img.svg', p: 156.80, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.11 },
    { s: 'NFLX', d: 'Netflix Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-nflx.img.svg', p: 754.20, dec: 2, pip: 0.01, size: 20, spr: 5, vol: 0.32 },
    { s: 'ADBE', d: 'Adobe Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-adbe.img.svg', p: 512.40, dec: 2, pip: 0.01, size: 25, spr: 4, vol: 0.22 },
    { s: 'CRM', d: 'Salesforce Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-crm.img.svg', p: 318.70, dec: 2, pip: 0.01, size: 50, spr: 3, vol: 0.14 },
    { s: 'ORCL', d: 'Oracle Corp.', cat: 'stocks', img: '/static/images/markets/pair-icon-orcl.img.svg', p: 184.20, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.09 },
    { s: 'V', d: 'Visa Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-v.img.svg', p: 289.40, dec: 2, pip: 0.01, size: 50, spr: 3, vol: 0.10 },
    { s: 'MA', d: 'Mastercard Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-ma.img.svg', p: 498.10, dec: 2, pip: 0.01, size: 25, spr: 4, vol: 0.18 },
    { s: 'GS', d: 'Goldman Sachs', cat: 'stocks', img: '/static/images/markets/pair-icon-gs.img.svg', p: 518.60, dec: 2, pip: 0.01, size: 25, spr: 4, vol: 0.20 },
    { s: 'MS', d: 'Morgan Stanley', cat: 'stocks', img: '/static/images/markets/pair-icon-ms.img.svg', p: 114.80, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.06 },
    { s: 'BAC', d: 'Bank of America', cat: 'stocks', img: '/static/images/markets/pair-icon-bac.img.svg', p: 42.15, dec: 2, pip: 0.01, size: 200, spr: 2, vol: 0.03 },
    { s: 'JNJ', d: 'Johnson & Johnson', cat: 'stocks', img: '/static/images/markets/pair-icon-jnj.img.svg', p: 158.90, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.06 },
    { s: 'UNH', d: 'UnitedHealth Group', cat: 'stocks', img: '/static/images/markets/pair-icon-unh.img.svg', p: 584.30, dec: 2, pip: 0.01, size: 25, spr: 5, vol: 0.22 },
    { s: 'KO', d: 'Coca-Cola Co.', cat: 'stocks', img: '/static/images/markets/pair-icon-ko.img.svg', p: 69.40, dec: 2, pip: 0.01, size: 200, spr: 2, vol: 0.03 },
    { s: 'MCD', d: "McDonald's Corp.", cat: 'stocks', img: '/static/images/markets/pair-icon-mcd.img.svg', p: 296.50, dec: 2, pip: 0.01, size: 50, spr: 3, vol: 0.11 },
    { s: 'DIS', d: 'Walt Disney Co.', cat: 'stocks', img: '/static/images/markets/pair-icon-dis.img.svg', p: 96.80, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.05 },
    { s: 'WMT', d: 'Walmart Inc.', cat: 'stocks', img: '/static/images/markets/pair-icon-wmt.img.svg', p: 82.40, dec: 2, pip: 0.01, size: 200, spr: 2, vol: 0.04 },
    { s: 'COST', d: 'Costco Wholesale', cat: 'stocks', img: '/static/images/markets/pair-icon-cost.img.svg', p: 915.00, dec: 2, pip: 0.01, size: 20, spr: 6, vol: 0.35 },
    { s: 'XOM', d: 'Exxon Mobil Corp.', cat: 'stocks', img: '/static/images/markets/pair-icon-xom.img.svg', p: 119.30, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.06 },
    { s: 'CVX', d: 'Chevron Corp.', cat: 'stocks', img: '/static/images/markets/pair-icon-cvx.img.svg', p: 152.70, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.07 },
  ];
  const icoHTML = i => i.img
    ? `<img class="mkt-ico" src="${i.img}" alt="${i.s}">`
    : `<svg class="mkt-ico"><use href="#${i.ico}"/></svg>`;
  INS.forEach(i => { i.open = i.p; i.last = i.p; i.hi = i.p * 1.0035; i.lo = i.p * 0.9965; i.candles = {}; });
  const by = s => INS.find(i => i.s === s);
  const bid = i => i.p - i.spr * i.pip / 2, ask = i => i.p + i.spr * i.pip / 2;
  const f = (i, v) => Number(v).toFixed(i.dec);
  const usd = v => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sgn = v => (v >= 0 ? '+' : '−') + '$' + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------- state + persistence ---------- */
  const parsedBal = parseFloat(root.dataset.balance);
  const baseBalance = Number.isFinite(parsedBal) ? parsedBal : 0;
  let lev = 200;
  let cur = INS[0], side = 'buy', otype = 'market', wlCat = 'all', wlQuery = '';
  let chartType = 'candles', tfInt = '5';
  let balance = baseBalance;
  const open = [], pending = [], hist = [];
  let uid = 1;

  const syncTopNavBalance = () => {
    const navBal = document.querySelector('.dtop__bal b');
    if (navBal) navBal.textContent = usd(balance);
  };

  const saveState = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        sym: cur.s, lev, open, pending, hist, uid
      }));
    } catch (_) {}
  };
  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const st = JSON.parse(raw);
      if (st.sym && by(st.sym)) cur = by(st.sym);
      if (st.lev) { lev = +st.lev; const sel = $('[data-f-lev]'); if (sel) sel.value = String(lev); }
      if (Array.isArray(st.open)) open.push(...st.open.filter(p => by(p.s)));
      if (Array.isArray(st.pending)) pending.push(...st.pending.filter(p => by(p.s)));
      if (Array.isArray(st.hist)) hist.push(...st.hist.filter(p => by(p.s)));
      if (typeof st.uid === 'number') uid = st.uid;
    } catch (_) {}
  };
  loadState();

  /* ---------- candle series generator ---------- */
  const TF_SEC = { '1': 60, '5': 300, '15': 900, '60': 3600, '240': 14400, 'D': 86400 };
  const ensureCandles = (inst, tf) => {
    if (inst.candles[tf]) return inst.candles[tf];
    const count = 72;
    const stepSec = TF_SEC[tf] || 300;
    const now = Math.floor(Date.now() / 1000 / stepSec) * stepSec;
    const arr = [];
    let px = inst.p;
    const scale = inst.vol * Math.sqrt(stepSec / 15);
    // Walk backward from current price so the last candle matches inst.p
    const deltas = [];
    for (let k = 0; k < count - 1; k++) {
      deltas.push((Math.random() - 0.495) * scale * 2.2);
    }
    let startPx = px - deltas.reduce((a, b) => a + b, 0);
    for (let k = 0; k < count - 1; k++) {
      const o = startPx;
      const c = Math.max(inst.pip, o + deltas[k]);
      const wiggle = Math.abs(deltas[k]) * (0.4 + Math.random() * 0.9) + scale * 0.35;
      const h = Math.max(o, c) + wiggle * Math.random();
      const l = Math.max(inst.pip, Math.min(o, c) - wiggle * Math.random());
      arr.push({ t: (now - (count - 1 - k) * stepSec) * 1000, o, h, l, c });
      startPx = c;
    }
    const lastO = arr.length ? arr[arr.length - 1].c : px;
    arr.push({
      t: now * 1000,
      o: lastO,
      h: Math.max(lastO, px) + scale * 0.2,
      l: Math.min(lastO, px) - scale * 0.2,
      c: px,
    });
    inst.candles[tf] = arr;
    return arr;
  };

  /* ---------- Interactive Canvas Chart ---------- */
  const canvas = $('[data-chart-canvas]');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let hoverIdx = null, hoverY = null;

  const updateOHLCLegend = (c) => {
    if (!c) return;
    if ($('[data-o-o]')) $('[data-o-o]').textContent = f(cur, c.o);
    if ($('[data-o-h]')) $('[data-o-h]').textContent = f(cur, c.h);
    if ($('[data-o-l]')) $('[data-o-l]').textContent = f(cur, c.l);
    if ($('[data-o-c]')) {
      $('[data-o-c]').textContent = f(cur, c.c);
      $('[data-o-c]').className = c.c >= c.o ? 'up' : 'dn';
    }
  };

  const drawChart = () => {
    if (!canvas || !ctx) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(280, Math.floor(rect.width));
    const H = Math.max(240, Math.floor(rect.height));
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.save();
    ctx.scale(dpr, dpr);

    const cs = getComputedStyle(document.documentElement);
    const bgCol = cs.getPropertyValue('--card').trim() || '#ffffff';
    const inkCol = cs.getPropertyValue('--ink').trim() || '#1c2733';
    const mutedCol = cs.getPropertyValue('--muted').trim() || '#6b7a89';
    const upCol = cs.getPropertyValue('--up').trim() || '#2f8a5e';
    const dnCol = cs.getPropertyValue('--dn').trim() || '#c4524a';
    const isDark = document.documentElement.dataset.mode === 'dark';
    const gridCol = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(28,39,51,0.06)';

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);

    const candles = ensureCandles(cur, tfInt);
    const padR = W < 500 ? 58 : 68;
    const padB = 24;
    const padT = 16;
    const padL = 8;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    let minP = Infinity, maxP = -Infinity;
    candles.forEach(c => {
      if (c.l < minP) minP = c.l;
      if (c.h > maxP) maxP = c.h;
    });
    // Include active positions for current symbol in price range if close
    open.filter(p => p.s === cur.s).forEach(p => {
      minP = Math.min(minP, p.entry);
      maxP = Math.max(maxP, p.entry);
    });
    const range = Math.max(cur.pip * 10, maxP - minP);
    minP -= range * 0.08;
    maxP += range * 0.08;
    const yOf = p => padT + (1 - (p - minP) / (maxP - minP)) * plotH;
    const pOf = y => maxP - ((y - padT) / plotH) * (maxP - minP);

    // Horizontal grid + Right Price Axis
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const hSteps = 5;
    for (let i = 0; i <= hSteps; i++) {
      const y = padT + (plotH / hSteps) * i;
      const pVal = maxP - ((maxP - minP) / hSteps) * i;
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      ctx.fillStyle = mutedCol;
      ctx.fillText(f(cur, pVal), W - padR + 6, y);
    }

    // Vertical grid + Bottom Time Axis
    const n = candles.length;
    const stepX = plotW / n;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const vEvery = W < 500 ? 16 : 12;
    for (let i = 0; i < n; i += vEvery) {
      const x = padL + (i + 0.5) * stepX;
      ctx.strokeStyle = gridCol;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, H - padB);
      ctx.stroke();
      const dt = new Date(candles[i].t);
      const lbl = tfInt === 'D'
        ? dt.toLocaleDateString([], { month: 'short', day: 'numeric' })
        : dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      ctx.fillStyle = mutedCol;
      ctx.fillText(lbl, x, H - padB + 6);
    }

    // Plot Area or Candlesticks
    if (chartType === 'area') {
      const lastC = candles[n - 1];
      const lineCol = lastC.c >= candles[0].o ? upCol : dnCol;
      ctx.beginPath();
      candles.forEach((c, i) => {
        const x = padL + (i + 0.5) * stepX;
        const y = yOf(c.c);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.lineTo(padL + (n - 0.5) * stepX, H - padB);
      ctx.lineTo(padL + 0.5 * stepX, H - padB);
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(95, 211, 153, 0.09)' : 'rgba(47, 138, 94, 0.09)';
      ctx.fill();
    } else {
      const bodyW = Math.max(3, Math.min(14, stepX * 0.68));
      candles.forEach((c, i) => {
        const x = padL + (i + 0.5) * stepX;
        const isUp = c.c >= c.o;
        const col = isUp ? upCol : dnCol;
        const yH = yOf(c.h), yL = yOf(c.l);
        const yO = yOf(c.o), yC = yOf(c.c);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, yH);
        ctx.lineTo(x, yL);
        ctx.stroke();

        const top = Math.min(yO, yC);
        const bh = Math.max(2, Math.abs(yC - yO));
        ctx.fillStyle = col;
        ctx.fillRect(x - bodyW / 2, top, bodyW, bh);

        // Subtle volume bar along the bottom of the plot
        const volRatio = Math.min(1, (c.h - c.l) / (range * 0.18));
        const vH = Math.max(3, volRatio * (plotH * 0.15));
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = col;
        ctx.fillRect(x - bodyW / 2, H - padB - vH, bodyW, vH);
        ctx.restore();
      });

      // EMA-20 overlay curve
      const kEma = 2 / 21;
      let ema = candles[0].c;
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      candles.forEach((c, i) => {
        ema = c.c * kEma + ema * (1 - kEma);
        c.ema20 = ema;
        const x = padL + (i + 0.5) * stepX;
        const y = yOf(ema);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
      if ($('[data-o-ema]') && candles[n - 1]?.ema20) {
        $('[data-o-ema]').textContent = f(cur, candles[n - 1].ema20);
      }
    }

    // Plot Open Positions Entry / SL / TP lines for current symbol
    open.filter(p => p.s === cur.s).forEach(p => {
      const yE = yOf(p.entry);
      if (yE >= padT && yE <= H - padB) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = p.side === 'buy' ? upCol : dnCol;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, yE);
        ctx.lineTo(W - padR, yE);
        ctx.stroke();
        ctx.fillStyle = p.side === 'buy' ? upCol : dnCol;
        ctx.font = '600 10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${p.side.toUpperCase()} ${p.lots.toFixed(2)} @ ${f(cur, p.entry)}`, padL + 6, yE - 7);
        ctx.restore();
      }
    });

    // Live Price Line + Axis Tag
    const yNow = yOf(cur.p);
    const liveCol = cur.p >= cur.open ? upCol : dnCol;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = liveCol;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, yNow);
    ctx.lineTo(W - padR, yNow);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = liveCol;
    ctx.fillRect(W - padR, yNow - 10, padR, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(f(cur, cur.p), W - padR + 5, yNow);

    // Interactive Crosshair
    if (hoverIdx !== null && candles[hoverIdx]) {
      const c = candles[hoverIdx];
      const cx = padL + (hoverIdx + 0.5) * stepX;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = mutedCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, padT);
      ctx.lineTo(cx, H - padB);
      if (hoverY !== null && hoverY >= padT && hoverY <= H - padB) {
        ctx.moveTo(padL, hoverY);
        ctx.lineTo(W - padR, hoverY);
      }
      ctx.stroke();
      ctx.restore();

      if (hoverY !== null && hoverY >= padT && hoverY <= H - padB) {
        const hp = pOf(hoverY);
        ctx.fillStyle = inkCol;
        ctx.fillRect(W - padR, hoverY - 9, padR, 18);
        ctx.fillStyle = bgCol;
        ctx.font = '600 10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(f(cur, hp), W - padR + 5, hoverY);
      }
      updateOHLCLegend(c);
    } else {
      updateOHLCLegend(candles[n - 1]);
    }

    ctx.restore();
  };

  if (canvas) {
    const onMove = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      const padR = r.width < 500 ? 58 : 68;
      const plotW = r.width - 8 - padR;
      const candles = ensureCandles(cur, tfInt);
      const relX = clientX - r.left - 8;
      const idx = Math.floor((relX / plotW) * candles.length);
      hoverIdx = Math.max(0, Math.min(candles.length - 1, idx));
      hoverY = clientY - r.top;
      drawChart();
    };
    canvas.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
    canvas.addEventListener('mouseleave', () => { hoverIdx = null; hoverY = null; drawChart(); });
    canvas.addEventListener('touchmove', e => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener('touchend', () => { hoverIdx = null; hoverY = null; drawChart(); });
    window.addEventListener('resize', drawChart);
  }

  $('[data-tf]')?.addEventListener('click', e => {
    const b = e.target.closest('[data-int]'); if (!b) return;
    $$('[data-int]').forEach(x => x.classList.toggle('is-on', x === b));
    tfInt = b.dataset.int;
    drawChart();
  });
  $('[data-ctype]')?.addEventListener('click', e => {
    const b = e.target.closest('[data-ct]'); if (!b) return;
    $$('[data-ct]').forEach(x => x.classList.toggle('is-on', x === b));
    chartType = b.dataset.ct;
    drawChart();
  });
  new MutationObserver(drawChart).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });

  /* ---------- Watchlist + Mobile Quick Strip ---------- */
  const wl = $('[data-wl]'), wlMob = $('[data-wl-mob]'), mstrip = $('[data-mstrip]');
  const wlRowHTML = i => `<div class="tr-wl-row${i === cur ? ' is-on' : ''}" data-s="${i.s}" data-cat="${i.cat}">
    ${icoHTML(i)}
    <div><b>${i.s}</b><small>${i.d}</small></div>
    <div class="tr-wl-px"><span data-w-bid>${f(i, bid(i))}</span><i data-w-chg class="up">+0.00%</i></div></div>`;

  if (wl) wl.innerHTML = INS.map(wlRowHTML).join('');
  if (wlMob) wlMob.innerHTML = INS.map(wlRowHTML).join('');
  if (mstrip) {
    mstrip.innerHTML = INS.map(i => `<button type="button" class="tr-mchip${i === cur ? ' is-on' : ''}" data-ms="${i.s}">
      ${icoHTML(i)}
      <span><strong>${i.s}</strong><small data-ms-px>${f(i, bid(i))}</small></span>
    </button>`).join('');
  }

  const pickSymbol = (sym) => {
    const inst = by(sym); if (!inst) return;
    cur = inst;
    $$('.tr-wl-row').forEach(x => x.classList.toggle('is-on', x.dataset.s === cur.s));
    $$('.tr-mchip').forEach(x => x.classList.toggle('is-on', x.dataset.ms === cur.s));
    selectSymbol();
    saveState();
  };

  [wl, wlMob].forEach(el => el?.addEventListener('click', e => {
    const r = e.target.closest('[data-s]'); if (r) pickSymbol(r.dataset.s);
  }));
  mstrip?.addEventListener('click', e => {
    const b = e.target.closest('[data-ms]'); if (b) pickSymbol(b.dataset.ms);
  });

  const filterWL = () => {
    const q = wlQuery.trim().toLowerCase();
    $$('.tr-wl-row').forEach(r => {
      const i = by(r.dataset.s);
      const matchCat = wlCat === 'all' || i.cat === wlCat;
      const matchQ = !q || i.s.toLowerCase().includes(q) || i.d.toLowerCase().includes(q);
      r.hidden = !(matchCat && matchQ);
    });
  };
  $('[data-wl-q]')?.addEventListener('input', e => { wlQuery = e.target.value; filterWL(); });
  $('[data-wl-cats]')?.addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    wlCat = b.dataset.cat;
    $$('[data-wl-cats] button').forEach(x => x.classList.toggle('is-on', x === b));
    filterWL();
  });

  const renderWL = () => {
    $$('.tr-wl-row').forEach(r => {
      const i = by(r.dataset.s), c = (i.p / i.open - 1) * 100;
      const b = $('[data-w-bid]', r); if (b) b.textContent = f(i, bid(i));
      const ch = $('[data-w-chg]', r);
      if (ch) {
        ch.textContent = (c >= 0 ? '+' : '−') + Math.abs(c).toFixed(2) + '%';
        ch.className = c >= 0 ? 'up' : 'dn';
      }
    });
    $$('.tr-mchip').forEach(cEl => {
      const i = by(cEl.dataset.ms), chg = (i.p / i.open - 1) * 100;
      const pxEl = $('[data-ms-px]', cEl);
      if (pxEl) {
        pxEl.textContent = f(i, bid(i));
        pxEl.className = chg >= 0 ? 'up' : 'dn';
      }
    });
  };

  /* ---------- Symbol Header ---------- */
  const renderHeaderStats = () => {
    const c = (cur.p / cur.open - 1) * 100;
    $('[data-q-px]').textContent = f(cur, cur.p);
    const qc = $('[data-q-chg]');
    qc.textContent = (c >= 0 ? '+' : '−') + Math.abs(c).toFixed(2) + '%';
    qc.className = c >= 0 ? 'up' : 'dn';
    if ($('[data-q-hi]')) $('[data-q-hi]').textContent = f(cur, cur.hi);
    if ($('[data-q-lo]')) $('[data-q-lo]').textContent = f(cur, cur.lo);
    if ($('[data-q-spr]')) $('[data-q-spr]').textContent = cur.spr.toFixed(1) + 'p';
  };
  const selectSymbol = () => {
    $('[data-sym-name]').textContent = cur.s;
    $('[data-sym-desc]').textContent = cur.d;
    const symIco = $('[data-sym-ico]');
    if (symIco) symIco.innerHTML = icoHTML(cur);
    $('[data-f-sym]').value = cur.s;
    if ($('[data-ob-sym]')) $('[data-ob-sym]').textContent = cur.s + ' · Tap price';
    if ($('[data-tape]')) $('[data-tape]').innerHTML = '';
    $('[data-f-sl]').value = '';
    $('[data-f-tp]').value = '';
    if (!$('[data-price-wrap]').hidden) $('[data-f-price]').value = f(cur, cur.p);
    renderHeaderStats();
    drawChart();
    if ($('[data-f-usd]')) syncLotsFromUsd(parseFloat($('[data-f-usd]').value) || 100);
    else renderTicket();
    renderBook();
  };

  /* ---------- Order Ticket ---------- */
  const vol = () => Math.max(0, parseFloat($('[data-f-vol]').value) || 0);
  const pipVal = (i, lots) => lots * i.size * i.pip / (i.jpy ? i.p : 1);
  const marginFor = (i, lots) => lots * i.size * i.p / (i.jpy ? i.p : 1) / lev;
  const pl = (pos) => {
    const i = by(pos.s), lots = pos.lots;
    const diff = pos.side === 'buy' ? bid(i) - pos.entry : pos.entry - ask(i);
    return diff * lots * i.size / (i.jpy ? i.p : 1);
  };
  const getRequiredMargin = () => {
    const usdInput = parseFloat($('[data-f-usd]')?.value);
    if (Number.isFinite(usdInput) && usdInput > 0) return usdInput;
    return marginFor(cur, vol());
  };
  const renderTicket = () => {
    $('[data-bid]').textContent = f(cur, bid(cur));
    $('[data-ask]').textContent = f(cur, ask(cur));
    const lots = vol();
    const need = getRequiredMargin();
    const freeAfter = balance - need;
    $('[data-i-margin]').textContent = usd(need);
    if ($('[data-i-free]')) {
      $('[data-i-free]').textContent = usd(freeAfter);
      $('[data-i-free]').className = freeAfter >= 0 ? '' : 'dn';
    }
    $('[data-i-pip]').textContent = usd(pipVal(cur, lots));

    const rrEl = $('[data-i-rr]');
    if (rrEl) {
      const px = otype === 'market' ? (side === 'buy' ? ask(cur) : bid(cur)) : (parseFloat($('[data-f-price]').value) || cur.p);
      const sl = parseFloat($('[data-f-sl]').value);
      const tp = parseFloat($('[data-f-tp]').value);
      const slDist = sl ? Math.abs(px - sl) : 0;
      const tpDist = tp ? Math.abs(tp - px) : 0;
      const riskUsd = slDist ? slDist * lots * cur.size / (cur.jpy ? cur.p : 1) : 0;
      const rewUsd = tpDist ? tpDist * lots * cur.size / (cur.jpy ? cur.p : 1) : 0;
      if (riskUsd && rewUsd) rrEl.textContent = `${usd(riskUsd)} / ${usd(rewUsd)} (1:${(rewUsd / riskUsd).toFixed(1)})`;
      else if (riskUsd) rrEl.textContent = `Risk ${usd(riskUsd)}`;
      else if (rewUsd) rrEl.textContent = `Target ${usd(rewUsd)}`;
      else rrEl.textContent = '—';
    }

    const go = $('[data-go]');
    go.className = 'tr-submit ' + side;
    const usdVal = Math.max(10, Math.round(need));
    const kind = otype === 'market' ? '' : ` (${otype.toUpperCase()})`;
    go.textContent = `TRADE NOW · ${side === 'buy' ? 'BUY' : 'SELL'} $${usdVal.toLocaleString()} ${cur.s}${kind}`;
  };

  // Sync Simple USD Amount <-> Volume (Lots)
  const syncLotsFromUsd = (usdAmt) => {
    const unitMargin = marginFor(cur, 1) || 100;
    const calcLots = Math.max(0.01, Math.min(100, usdAmt / unitMargin));
    $('[data-f-vol]').value = calcLots.toFixed(2);
    renderTicket();
  };
  $('[data-f-usd]')?.addEventListener('input', e => {
    const val = parseFloat(e.target.value) || 0;
    $$('[data-usd-presets] button').forEach(b => b.classList.toggle('is-on', +b.dataset.usd === val));
    if (val > 0) syncLotsFromUsd(val);
  });
  $$('[data-usd-presets] button').forEach(b => b.addEventListener('click', () => {
    const val = +b.dataset.usd;
    if ($('[data-f-usd]')) $('[data-f-usd]').value = val;
    $$('[data-usd-presets] button').forEach(x => x.classList.toggle('is-on', x === b));
    syncLotsFromUsd(val);
  }));

  const setOtype = (t) => {
    otype = t;
    $$('[data-t]').forEach(x => x.classList.toggle('is-on', x.dataset.t === t));
    const w = $('[data-price-wrap]'); w.hidden = otype === 'market';
    if (!w.hidden && !$('[data-f-price]').value) $('[data-f-price]').value = f(cur, cur.p);
    renderTicket();
  };

  $$('[data-side]').forEach(b => b.addEventListener('click', () => {
    side = b.dataset.side; $('[data-f-side]').value = side;
    $$('[data-side]').forEach(x => x.classList.toggle('is-on', x === b));
    renderTicket();
    if ($('[data-oneclick]')?.checked && otype === 'market') {
      $('[data-ticket]').requestSubmit();
    }
  }));
  $('[data-otype]')?.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (b) setOtype(b.dataset.t);
  });
  $$('[data-step]').forEach(b => b.addEventListener('click', () => {
    const i = $('[data-f-vol]'); i.value = Math.max(0.01, vol() + parseFloat(b.dataset.step)).toFixed(2); renderTicket();
  }));
  $$('[data-lot]').forEach(b => b.addEventListener('click', () => { $('[data-f-vol]').value = b.dataset.lot; renderTicket(); }));
  $('[data-f-vol]')?.addEventListener('input', renderTicket);
  $('[data-f-sl]')?.addEventListener('input', renderTicket);
  $('[data-f-tp]')?.addEventListener('input', renderTicket);
  $('[data-f-price]')?.addEventListener('input', renderTicket);
  $('[data-f-lev]')?.addEventListener('change', e => { lev = +e.target.value || 200; renderTicket(); renderAcct(); saveState(); });

  $$('[data-slp]').forEach(b => b.addEventListener('click', () => {
    const pips = parseFloat(b.dataset.slp);
    const ref = otype === 'market' ? (side === 'buy' ? ask(cur) : bid(cur)) : (parseFloat($('[data-f-price]').value) || cur.p);
    const val = side === 'buy' ? ref - pips * cur.pip : ref + pips * cur.pip;
    $('[data-f-sl]').value = f(cur, Math.max(cur.pip, val));
    renderTicket();
  }));
  $$('[data-tpp]').forEach(b => b.addEventListener('click', () => {
    const pips = parseFloat(b.dataset.tpp);
    const ref = otype === 'market' ? (side === 'buy' ? ask(cur) : bid(cur)) : (parseFloat($('[data-f-price]').value) || cur.p);
    const val = side === 'buy' ? ref + pips * cur.pip : ref - pips * cur.pip;
    $('[data-f-tp]').value = f(cur, Math.max(cur.pip, val));
    renderTicket();
  }));
  $('[data-sltp-clr]')?.addEventListener('click', () => {
    $('[data-f-sl]').value = ''; $('[data-f-tp]').value = ''; renderTicket();
  });

  /* ---------- Order Book + Tape ---------- */
  const book = { asks: [], bids: [] };
  const buildBook = () => {
    const tick = cur.pip / (cur.dec > 3 ? 5 : 2);
    book.asks = Array.from({ length: 5 }, (_, k) => ({ p: ask(cur) + k * tick * 2, q: Math.round(80 + Math.random() * 900) / 10 }));
    book.bids = Array.from({ length: 5 }, (_, k) => ({ p: bid(cur) - k * tick * 2, q: Math.round(80 + Math.random() * 900) / 10 }));
  };
  const renderBookHTML = () => {
    const mx = Math.max(...book.asks.map(x => x.q), ...book.bids.map(x => x.q));
    const row = (c, x) => `<div class="tr-ob-row ${c}" data-ob-px="${f(cur, x.p)}"><i style="width:${Math.min(100, x.q / mx * 100).toFixed(0)}%"></i><span class="p">${f(cur, x.p)}</span><span>${x.q.toFixed(1)}</span><span>${(x.q * x.p / (cur.p > 100 ? 1000 : 1)).toFixed(1)}</span></div>`;
    const asksHTML = book.asks.slice().reverse().map(x => row('ask', x)).join('');
    const bidsHTML = book.bids.map(x => row('bid', x)).join('');
    if ($('[data-ob-asks]')) $('[data-ob-asks]').innerHTML = asksHTML;
    if ($('[data-ob-bids]')) $('[data-ob-bids]').innerHTML = bidsHTML;
    if ($('[data-ob-asks-mob]')) $('[data-ob-asks-mob]').innerHTML = asksHTML;
    if ($('[data-ob-bids-mob]')) $('[data-ob-bids-mob]').innerHTML = bidsHTML;
    if ($('[data-ob-mid]')) $('[data-ob-mid]').textContent = f(cur, cur.p);
    if ($('[data-ob-mid-mob]')) $('[data-ob-mid-mob]').textContent = f(cur, cur.p);
    if ($('[data-ob-spr]')) $('[data-ob-spr]').textContent = 'Spread ' + cur.spr.toFixed(1) + 'p';
  };
  const renderBook = () => { buildBook(); renderBookHTML(); };

  document.addEventListener('click', e => {
    const row = e.target.closest('[data-ob-px]');
    if (!row) return;
    if (otype === 'market') setOtype('limit');
    $('[data-f-price]').value = row.dataset.obPx;
    renderTicket();
    window.showToast?.(`Trigger price set to ${row.dataset.obPx}`, 'info');
  });

  const tape = (i) => {
    if (i !== cur) return;
    const t = $('[data-tape]'); if (!t) return;
    const up = Math.random() > 0.48, q = (Math.random() * 2.5 + 0.05).toFixed(2);
    const d = document.createElement('div');
    const px = up ? ask(i) : bid(i);
    d.innerHTML = `<span class="${up ? 'up' : 'dn'}">${f(i, px)}</span><span>${q}</span><span>${new Date().toLocaleTimeString([], { hour12: false })}</span>`;
    t.prepend(d);
    while (t.children.length > 15) t.lastChild.remove();
  };

  /* ---------- Positions & Blotter ---------- */
  const getCsrf = () => $('[name="csrfmiddlewaretoken"]')?.value || '';

  const closePos = (id, reason) => {
    const k = open.findIndex(p => p.id === id); if (k < 0) return;
    const p = open.splice(k, 1)[0], i = by(p.s), profit = pl(p);
    const posMargin = p.margin || marginFor(i, p.lots);
    const returned = Math.max(0, posMargin + profit);
    balance += returned;
    syncTopNavBalance();
    hist.unshift({ ...p, exit: p.side === 'buy' ? bid(i) : ask(i), profit, closed: new Date().toLocaleTimeString([], { hour12: false }) });
    if (reason !== 'silent') {
      window.showToast?.(`${reason || 'Closed'} ${p.s} · ${sgn(profit)}`, profit >= 0 ? 'success' : 'warning');
    }
    saveState(); renderTables(); renderAcct(); renderTicket(); drawChart();

    const fd = new FormData();
    fd.append('csrfmiddlewaretoken', getCsrf());
    fd.append('trade_action', 'close');
    fd.append('margin_usd', posMargin.toFixed(2));
    fd.append('pnl_usd', profit.toFixed(2));
    fd.append('symbol', p.s);
    fd.append('side', p.side);
    fd.append('lots', p.lots.toFixed(2));
    fetch(window.location.pathname, {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      body: fd,
    })
      .then(r => r.json())
      .then(d => {
        if (d && d.ok && d.balance !== undefined) {
          balance = parseFloat(d.balance);
          syncTopNavBalance();
          renderAcct();
          renderTicket();
        }
      })
      .catch(() => {});
  };
  const reversePos = (id) => {
    const k = open.findIndex(p => p.id === id); if (k < 0) return;
    const p = open[k];
    const newSide = p.side === 'buy' ? 'sell' : 'buy';
    closePos(id, 'silent');
    side = newSide;
    $('[data-f-side]').value = side;
    $$('[data-side]').forEach(x => x.classList.toggle('is-on', x.dataset.side === side));
    $('[data-ticket]')?.requestSubmit();
  };
  const fillPending = (po) => {
    const k = pending.indexOf(po); if (k < 0) return;
    const need = po.margin || marginFor(by(po.s), po.lots);
    if (balance < need) {
      pending.splice(k, 1);
      window.showToast?.(`Pending ${po.s} order cancelled: insufficient balance (${usd(balance)})`, 'error');
      saveState(); renderTables();
      return;
    }
    pending.splice(k, 1);
    balance -= need;
    syncTopNavBalance();
    open.push({ id: uid++, s: po.s, side: po.side, lots: po.lots, entry: po.price, sl: po.sl, tp: po.tp, margin: need });
    window.showToast?.(`${po.type} order filled · ${po.s} @ ${f(by(po.s), po.price)}`, 'success');
    saveState(); renderTables(); renderAcct(); drawChart();
  };
  const renderTables = () => {
    $('[data-c-open]').textContent = open.length;
    $('[data-c-pend]').textContent = pending.length;
    if ($('[data-c-hist]')) $('[data-c-hist]').textContent = hist.length;
    if ($('[data-close-all]')) $('[data-close-all]').hidden = open.length === 0;
    const empty = (n, t) => `<tr><td colspan="${n}" class="tr-empty">${t}</td></tr>`;
    $('[data-b-open]').innerHTML = open.length ? open.map(p => {
      const i = by(p.s), cp = p.side === 'buy' ? bid(i) : ask(i), v = pl(p);
      const sltp = `${p.sl ? f(i, p.sl) : '—'} / ${p.tp ? f(i, p.tp) : '—'}`;
      return `<tr data-id="${p.id}"><td><b>${p.s}</b></td><td><b class="${p.side === 'buy' ? 'up' : 'dn'}">${p.side.toUpperCase()}</b></td><td>${p.lots.toFixed(2)}</td><td>${f(i, p.entry)}</td><td data-cp>${f(i, cp)}</td><td>${sltp}</td><td data-pl class="${v >= 0 ? 'up' : 'dn'}"><b>${sgn(v)}</b></td><td><div class="tr-act-grp"><button type="button" class="tr-x rev" data-rev="${p.id}" title="Reverse position">Rev</button><button type="button" class="tr-x" data-close="${p.id}">Close</button></div></td></tr>`;
    }).join('') : empty(8, 'No open positions. Use the order ticket to place a trade.');
    $('[data-b-pend]').innerHTML = pending.length ? pending.map((p, k) => {
      const i = by(p.s);
      return `<tr><td><b>${p.s}</b></td><td>${p.type}</td><td><b class="${p.side === 'buy' ? 'up' : 'dn'}">${p.side.toUpperCase()}</b></td><td>${p.lots.toFixed(2)}</td><td>${f(i, p.price)}</td><td>${f(i, i.p)}</td><td><button type="button" class="tr-x" data-cancel="${k}">Cancel</button></td></tr>`;
    }).join('') : empty(7, 'No pending orders.');
    $('[data-b-hist]').innerHTML = hist.length ? hist.slice(0, 30).map(p => {
      const i = by(p.s);
      return `<tr><td><b>${p.s}</b></td><td><b class="${p.side === 'buy' ? 'up' : 'dn'}">${p.side.toUpperCase()}</b></td><td>${p.lots.toFixed(2)}</td><td>${f(i, p.entry)}</td><td>${f(i, p.exit)}</td><td class="${p.profit >= 0 ? 'up' : 'dn'}"><b>${sgn(p.profit)}</b></td><td>${p.closed}</td></tr>`;
    }).join('') : empty(7, 'No closed trades in this session.');
  };

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close]'); if (c) closePos(+c.dataset.close);
    const rv = e.target.closest('[data-rev]'); if (rv) reversePos(+rv.dataset.rev);
    const x = e.target.closest('[data-cancel]'); if (x) { pending.splice(+x.dataset.cancel, 1); saveState(); window.showToast?.('Pending order cancelled', 'info'); renderTables(); }
  });
  $('[data-close-all]')?.addEventListener('click', () => {
    if (!open.length) return;
    let total = 0;
    open.slice().forEach(p => { total += pl(p); closePos(p.id, 'silent'); });
    window.showToast?.(`Closed all positions · ${sgn(total)}`, total >= 0 ? 'success' : 'warning');
  });
  $('[data-reset-demo]')?.addEventListener('click', () => {
    open.slice().forEach(p => closePos(p.id, 'silent'));
    pending.length = 0; hist.length = 0;
    saveState(); renderTables(); renderAcct(); renderTicket(); drawChart();
    window.showToast?.('Trade history cleared', 'info');
  });
  $('[data-ptabs]')?.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    $$('[data-p]').forEach(x => x.classList.toggle('is-on', x === b));
    $$('[data-pane]').forEach(t => t.hidden = t.dataset.pane !== b.dataset.p);
  });

  /* ---------- Account Telemetry ---------- */
  const renderAcct = () => {
    const floating = open.reduce((a, p) => a + pl(p), 0);
    const used = open.reduce((a, p) => a + (p.margin || marginFor(by(p.s), p.lots)), 0);
    const eq = balance + used + floating, free = balance;
    const set = (k, v, cls) => { const el = $(`[data-a="${k}"]`); if (!el) return; el.textContent = v; if (cls !== undefined) el.className = cls; };
    set('balance', usd(balance));
    set('equity', usd(eq));
    set('pnl', sgn(floating), floating >= 0 ? 'up' : 'dn');
    set('margin', usd(used));
    set('free', usd(free), free > 0 ? '' : 'dn');
    set('level', used > 0 ? (eq / used * 100).toFixed(0) + '%' : '—');
  };

  /* ---------- Submit Order ---------- */
  let submitting = false;
  $('[data-ticket]')?.addEventListener('submit', e => {
    e.preventDefault();
    if (submitting) return;
    const lots = vol();
    if (lots < 0.01 || lots > 100) { window.showToast?.('Volume must be between 0.01 and 100 lots', 'error'); return; }
    const need = Math.max(1, getRequiredMargin());
    if (balance <= 0) {
      window.showToast?.('Insufficient balance ($0.00 available). Please deposit funds before placing a trade.', 'error');
      return;
    }
    if (balance < need) {
      window.showToast?.(`Insufficient balance (${usd(balance)} available, ${usd(need)} required). Please deposit funds or lower the trade amount.`, 'error');
      return;
    }
    const sl = parseFloat($('[data-f-sl]').value) || null, tp = parseFloat($('[data-f-tp]').value) || null;
    const px = otype === 'market' ? (side === 'buy' ? ask(cur) : bid(cur)) : parseFloat($('[data-f-price]').value);
    if (otype !== 'market' && !px) { window.showToast?.('Enter a trigger price', 'error'); return; }
    if (sl && ((side === 'buy' && sl >= px) || (side === 'sell' && sl <= px))) { window.showToast?.('Stop loss must be below entry for Buy (above for Sell)', 'error'); return; }
    if (tp && ((side === 'buy' && tp <= px) || (side === 'sell' && tp >= px))) { window.showToast?.('Take profit must be above entry for Buy (below for Sell)', 'error'); return; }

    if (otype !== 'market') {
      pending.push({ s: cur.s, side, lots, price: px, sl, tp, margin: need, type: otype[0].toUpperCase() + otype.slice(1) });
      window.showToast?.(`${otype[0].toUpperCase() + otype.slice(1)} order placed @ ${f(cur, px)}`, 'info');
      saveState(); renderTables(); renderAcct(); renderTicket(); drawChart();
      return;
    }

    submitting = true;
    const fd = new FormData($('[data-ticket]'));
    fd.set('symbol', cur.s);
    fd.set('side', side);
    fd.set('volume', lots.toFixed(2));
    fd.set('margin_usd', need.toFixed(2));

    fetch(window.location.pathname, {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      body: fd,
    })
      .then(async r => ({ status: r.status, data: await r.json().catch(() => ({})) }))
      .then(({ status, data }) => {
        submitting = false;
        if (status !== 200 || !data.ok) {
          if (data.balance !== undefined) {
            balance = parseFloat(data.balance);
            syncTopNavBalance();
            renderAcct();
          }
          window.showToast?.(data.error || 'Insufficient balance to place this trade.', 'error');
          return;
        }
        balance = parseFloat(data.balance);
        syncTopNavBalance();
        open.push({ id: uid++, s: cur.s, side, lots, entry: px, sl, tp, margin: need });
        window.showToast?.(`${side === 'buy' ? 'Bought' : 'Sold'} ${ usd(need) } (${lots.toFixed(2)} lots) ${cur.s} @ ${f(cur, px)}`, 'success');
        saveState(); renderTables(); renderAcct(); renderTicket(); drawChart();
      })
      .catch(() => {
        submitting = false;
        window.showToast?.('Network error while placing trade. Please try again.', 'error');
      });
  });

  /* ---------- Live Price Tick Engine ---------- */
  const step = () => {
    INS.forEach(i => {
      const d = (Math.random() - 0.498) * 2 * i.vol * (0.8 + Math.random());
      i.last = i.p;
      i.p = Math.max(i.pip, i.p + d);
      if (i.p > i.hi) i.hi = i.p;
      if (i.p < i.lo) i.lo = i.p;
      // Update active candles for this instrument
      Object.keys(i.candles).forEach(tf => {
        const arr = i.candles[tf];
        if (!arr || !arr.length) return;
        const last = arr[arr.length - 1];
        last.c = i.p;
        if (i.p > last.h) last.h = i.p;
        if (i.p < last.l) last.l = i.p;
      });
    });

    pending.slice().forEach(po => {
      const i = by(po.s), a = ask(i), b = bid(i);
      const hit = po.type === 'Limit' ? (po.side === 'buy' ? a <= po.price : b >= po.price) : (po.side === 'buy' ? a >= po.price : b <= po.price);
      if (hit) fillPending(po);
    });

    open.slice().forEach(p => {
      const i = by(p.s), cp = p.side === 'buy' ? bid(i) : ask(i);
      if (p.sl && ((p.side === 'buy' && cp <= p.sl) || (p.side === 'sell' && cp >= p.sl))) closePos(p.id, 'Stop loss hit ·');
      else if (p.tp && ((p.side === 'buy' && cp >= p.tp) || (p.side === 'sell' && cp <= p.tp))) closePos(p.id, 'Take profit hit ·');
    });

    renderHeaderStats();
    drawChart();
    renderWL();
    renderTicket();
    renderAcct();

    $$('[data-b-open] tr[data-id]').forEach(tr => {
      const p = open.find(x => x.id === +tr.dataset.id); if (!p) return;
      const i = by(p.s), v = pl(p);
      $('[data-cp]', tr).textContent = f(i, p.side === 'buy' ? bid(i) : ask(i));
      const c2 = $('[data-pl]', tr); c2.innerHTML = `<b>${sgn(v)}</b>`; c2.className = v >= 0 ? 'up' : 'dn';
    });

    const tick = cur.pip / (cur.dec > 3 ? 5 : 2);
    book.asks.forEach((x, k) => { x.p = ask(cur) + k * tick * 2; x.q = Math.max(5, x.q + (Math.random() - 0.5) * 25); });
    book.bids.forEach((x, k) => { x.p = bid(cur) - k * tick * 2; x.q = Math.max(5, x.q + (Math.random() - 0.5) * 25); });
    renderBookHTML();
    if (Math.random() > 0.35) tape(cur);
  };

  /* ---------- Init ---------- */
  filterWL();
  selectSymbol();
  renderTables();
  renderAcct();
  renderWL();
  setInterval(step, 900);
})();
