(() => {
  gsap.registerPlugin(ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Lenis smooth scroll wired to GSAP ticker ---- */
  const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // in-page anchors via Lenis
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    if (a.hash.length > 1 && document.querySelector(a.hash))
      a.addEventListener('click', e => { e.preventDefault(); lenis.scrollTo(a.hash, { offset: -100 }); });
  });

  /* ---- Split headline lines into masked spans ---- */
  document.querySelectorAll('[data-lines]').forEach(el => {
    const html = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = html.map(l => `<span class="line"><span>${l}</span></span>`).join('');
  });

  /* ---- Intro timeline ---- */
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .to('.preloader', { yPercent: -100, duration: 1, ease: 'expo.inOut', delay: .5 })
    .from('.nav', { opacity: 0, duration: .9, clearProps: 'opacity' }, '-=.5')
    .from('[data-lines] .line>span', { yPercent: 110, duration: 1.2, stagger: .1 }, '-=.7')
    .from('[data-intro]', { y: 30, opacity: 0, duration: 1, stagger: .09 }, '-=.9')
    .set('.preloader', { display: 'none' })
    .add(initScroll, '-=1');
  gsap.from('.preloader__mark', { y: 20, opacity: 0, duration: .7 });

  function initScroll() {
    ScrollTrigger.refresh();
  }

  /* ---- Reveal on scroll ---- */
  gsap.utils.toArray('[data-reveal]').forEach(el => {
    gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  gsap.utils.toArray('[data-stagger]').forEach(box => {
    gsap.from(box.children, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1,
      scrollTrigger: { trigger: box, start: 'top 85%' } });
  });
  gsap.utils.toArray('[data-lines-scroll]').forEach(el => {
    const html = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = html.map(l => `<span class="line"><span>${l}</span></span>`).join('');
    gsap.from(el.querySelectorAll('.line>span'), { yPercent: 110, duration: 1.1, stagger: .1, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  /* ---- Parallax ---- */
  gsap.utils.toArray('[data-parallax]').forEach(el => {
    const s = parseFloat(el.dataset.parallax) || 0.2;
    gsap.to(el, { yPercent: s * -100, ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---- Image parallax / scale ---- */
  gsap.utils.toArray('[data-parallax-img]').forEach(img => {
    gsap.fromTo(img, { scale: 1.18, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---- Counters ---- */
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', o = { v: 0 };
    gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%' },
      onUpdate: () => el.textContent = pre + o.v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf });
  });

  /* ---- Chart line draw ---- */
  document.querySelectorAll('.line-p').forEach(p => {
    const len = p.getTotalLength();
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(p, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', delay: 1.6 });
    gsap.from('.chart .area', { opacity: 0, duration: 1.6, delay: 2.4 });
  });
  const live = document.querySelector('[data-live]');
  if (live) {
    let v = parseFloat(live.dataset.live);
    setInterval(() => { v += (Math.random() - .48) * .0004; live.textContent = v.toFixed(4); }, 1100);
  }

  /* ---- Horizontal scroll section ---- */
  const hs = document.querySelector('.hscroll');
  if (hs && innerWidth > 700) {
    const track = hs.querySelector('.hscroll__track');
    gsap.to(track, { x: () => -(track.scrollWidth - innerWidth + 48), ease: 'none',
      scrollTrigger: { trigger: hs, start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), pin: true, scrub: 1, invalidateOnRefresh: true } });
  }

  /* ---- Nav: hide on scroll down, show up ---- */
  const nav = document.querySelector('[data-nav]');
  lenis.on('scroll', ({ scroll, direction }) => {
    nav.classList.toggle('is-scrolled', scroll > 20);
    nav.classList.toggle('is-hidden', direction === 1 && scroll > 400);
  });

  /* ---- Mobile menu ---- */
  const burger = document.querySelector('[data-burger]'), menu = document.querySelector('[data-menu]');
  burger.addEventListener('click', () => {
    const open = burger.classList.toggle('is-open');
    menu.classList.toggle('is-open', open);
    open ? lenis.stop() : lenis.start();
    gsap.to(menu, { clipPath: open ? 'circle(150% at calc(100% - 40px) 40px)' : 'circle(0% at calc(100% - 40px) 40px)', duration: .9, ease: 'expo.inOut' });
    if (open) gsap.from(menu.children, { y: 40, opacity: 0, stagger: .05, delay: .3, duration: .8, ease: 'expo.out' });
  });

  /* ---- Language dropdown (UI; hook to i18n later) ---- */
  const lang = document.querySelector('[data-lang]');
  if (lang) {
    lang.querySelector('.lang__btn').addEventListener('click', e => { e.stopPropagation(); lang.classList.toggle('is-open'); });
    document.addEventListener('click', () => lang.classList.remove('is-open'));
    lang.querySelectorAll('[data-l]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      lang.querySelector('.lang__btn').firstChild.textContent = a.dataset.l.toUpperCase() + ' ';
      document.documentElement.dir = a.dataset.l === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = a.dataset.l;
    }));
  }

  /* ---- Cursor + magnetic buttons ---- */
  const cur = document.querySelector('.cursor');
  if (cur && matchMedia('(hover:hover)').matches) {
    const xTo = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    addEventListener('mousemove', e => { cur.style.opacity = .35; xTo(e.clientX); yTo(e.clientY); });
    document.querySelectorAll('a,button,summary,.card').forEach(el => {
      el.addEventListener('mouseenter', () => gsap.to(cur, { scale: 3.2, duration: .4 }));
      el.addEventListener('mouseleave', () => gsap.to(cur, { scale: 1, duration: .4 }));
    });
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      const mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .25); my((e.clientY - r.top - r.height / 2) * .35); });
      el.addEventListener('mouseleave', () => { mx(0); my(0); });
    });
  }

  /* ---- Terminal tilt ---- */
  const term = document.querySelector('.terminal');
  if (term && matchMedia('(hover:hover)').matches) {
    const rx = gsap.quickTo(term, 'rotationY', { duration: .8 }), ry = gsap.quickTo(term, 'rotationX', { duration: .8 });
    gsap.set(term, { transformPerspective: 1000 });
    addEventListener('mousemove', e => { rx((e.clientX / innerWidth - .5) * 8); ry(-(e.clientY / innerHeight - .5) * 6); });
  }
  gsap.utils.toArray('.float').forEach((f, i) => gsap.to(f, { y: i ? 12 : -12, duration: 2.4 + i, yoyo: true, repeat: -1, ease: 'sine.inOut' }));

  /* ---- Legal sidebar scrollspy ---- */
  const links = document.querySelectorAll('.legal aside a');
  links.forEach(a => {
    const t = document.querySelector(a.hash);
    if (t) ScrollTrigger.create({ trigger: t, start: 'top 40%', end: 'bottom 40%',
      onToggle: s => s.isActive && links.forEach(l => l.classList.toggle('is-active', l === a)) });
  });

  /* ---- Contact form demo ---- */
  document.querySelectorAll('form[data-demo]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const b = f.querySelector('button'); b.textContent = 'Message sent ✓';
    gsap.fromTo(b, { scale: .95 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.5)' });
  }));
})();
