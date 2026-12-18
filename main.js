(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Runs fn every frame, but only while el is on screen.
  const whileVisible = (el, fn) => {
    let id = 0;
    const tick = (t) => { fn(t); id = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      if (e.isIntersecting) id = requestAnimationFrame(tick);
    }).observe(el);
  };
  // 0 when the section's top reaches the viewport top, 1 when its bottom reaches the viewport bottom.
  const progress = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };

  /* Hero: simulated price paths */
  const hero = $('#home'), cv = $('#paths'), ctx = cv.getContext('2d');
  const STEPS = 150, COUNT = 34;
  let paths = [], started = 0, drawn = -1;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const simulate = () => {
    paths = Array.from({ length: COUNT }, () => {
      let x = 0;
      return Array.from({ length: STEPS + 1 }, (_, i) => (i ? (x += gauss() * .034) : 0));
    });
    started = performance.now();
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = hero.clientWidth * d; cv.height = hero.clientHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0); drawn = -1;
  };
  const drawPaths = (now) => {
    const upto = calm ? STEPS : clamp((now - started) / 5500) * STEPS;
    if (upto === drawn) return;
    drawn = upto;
    const w = hero.clientWidth, h = hero.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    paths.forEach((p, k) => {
      ctx.beginPath();
      for (let i = 0; i <= upto; i++) ctx.lineTo(i / STEPS * w, h * (.52 - p[i] * .62));
      ctx.strokeStyle = k % 7 === 0 ? '#f9e1e9' : k % 3 === 0 ? '#eeaac0' : '#6b4655';
      ctx.lineWidth = k % 7 === 0 ? 2.2 : 1.3;
      ctx.stroke();
    });
  };
  simulate(); size();
  addEventListener('resize', () => { size(); if (calm) drawPaths(0); });
  calm ? drawPaths(0) : whileVisible(hero, drawPaths);

  /* Exploded view */
  const explode = $('#explode'), stage = $('#stage'), plates = $$('.plate'), plabels = $$('.plabel'), gaps = $$('.gap'), errors = $$('#errors li');
  const SIN = Math.sin(Math.PI / 3);
  const drawExplode = () => {
    const p = calm ? 1 : progress(explode), W = stage.clientWidth, H = stage.clientHeight;
    const s = Math.min(W * .4, H * .46, 330), half = s * Math.SQRT1_2;
    const maxGap = Math.min((H - half - 40) / 3, 190), closed = 9;
    const open = [0, 1, 2].map((i) => closed + (maxGap - closed) * smooth((p - .06 - i * .25) / .26));
    const total = open[0] + open[1] + open[2];
    const ys = [0, 1, 2, 3].map((i) => H / 2 - total / 2 + open.slice(0, i).reduce((a, b) => a + b, 0));
    stage.style.setProperty('--size', `${s}px`);
    plates.forEach((el, i) => { el.style.transform = `translateZ(${(H / 2 - ys[i]) / SIN}px)`; });
    plabels.forEach((el, i) => {
      const near = i === 0 ? open[0] : i === 3 ? open[2] : Math.min(open[i - 1], open[i]);
      el.style.transform = `translate(${W / 2 + half}px, ${ys[i]}px) translateY(-50%)`;
      el.style.maxWidth = `${Math.min(160, W / 2 - half)}px`;
      el.style.opacity = smooth((near - maxGap * .45) / (maxGap * .4));
    });
    gaps.forEach((el, i) => {
      el.style.width = `${W / 2 - half - 12}px`;
      el.style.height = `${Math.max(0, open[i] - 8)}px`;
      el.style.transform = `translate(0, ${ys[i] + 4}px)`;
      el.style.opacity = smooth((open[i] - maxGap * .35) / (maxGap * .4));
    });
    const active = p < .3 ? 0 : p < .55 ? 1 : 2;
    const wide = innerWidth > 820;
    errors.forEach((el, i) => el.classList.toggle('on', wide ? p > .1 + i * .25 : i === active));
  };
  if (calm) { drawExplode(); addEventListener('resize', drawExplode); } else whileVisible(explode, drawExplode);

  /* Networks: how much each probe counts (runs only when the section is shown) */
  if ($('#weights')) {
  const svg = $('#weights'), NS = 'http://www.w3.org/2000/svg';
  const nets = [
    { x: 118, y: 112, n: 14, users: 45 }, { x: 290, y: 88, n: 8, users: 30 }, { x: 412, y: 190, n: 5, users: 17 },
    { x: 232, y: 226, n: 3, users: 4 }, { x: 112, y: 262, n: 1, users: 1 }, { x: 322, y: 272, n: 1, users: 1 },
    { x: 428, y: 66, n: 1, users: 1 }, { x: 476, y: 288, n: 1, users: 1 }
  ];
  const probes = nets.reduce((a, n) => a + n.n, 0), dots = [];
  const make = (cls, x, y, r) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', y); c.style.r = `${r}px`; if (cls) c.setAttribute('class', cls);
    svg.append(c); return c;
  };
  nets.forEach((n) => {
    make('ring', n.x, n.y, 26 + Math.sqrt(n.n) * 19);
    for (let i = 0; i < n.n; i++) {
      const a = i * 2.39996, d = n.n === 1 ? 0 : 20 * Math.sqrt(i + .35);
      dots.push({ n, el: make('', n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, 0) });
    }
  });
  const weigh = (mode) => dots.forEach(({ n, el }) => {
    const share = mode === 'probe' ? 1 / probes : mode === 'network' ? 1 / (nets.length * n.n) : n.users / 100 / n.n;
    el.style.r = `${Math.sqrt(share) * 52}px`;
  });
  weigh('probe');
  $$('.networks .seg button').forEach((b) => b.addEventListener('click', () => {
    $$('.networks .seg button').forEach((o) => o.setAttribute('aria-pressed', o === b));
    weigh(b.dataset.w);
  }));
  }

  /* Neon: tokens moving round the loop (runs only when the section is shown) */
  if ($('#loopPath')) {
  const loop = $('#loopPath'), len = loop.getTotalLength();
  const moveTokens = (t) => $$('.tokens circle').forEach((c, i) => {
    const p = loop.getPointAtLength(((t / 9000 + i / 3) % 1) * len);
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
  });
  calm ? moveTokens(1500) : whileVisible($('.loop'), moveTokens);
  }

  /* Experience: cards stick and stack, but only when every card fits on screen */
  const deck = $('#deck'), jobs = $$('.job');
  const layDeck = () => {
    deck.classList.remove('stacked');
    jobs.forEach((c) => { c.style.minHeight = c.style.top = ''; });
    if (calm || innerWidth < 821) return;
    const step = $('header', jobs[0]).offsetHeight, top = 76;
    const tall = Math.max(...jobs.map((c, i) => c.offsetHeight + i * step));
    if (top + tall + 12 > innerHeight) return;
    jobs.forEach((c, i) => { c.style.top = `${top + i * step}px`; c.style.minHeight = `${tall - i * step}px`; });
    deck.classList.add('stacked');
  };
  layDeck();
  addEventListener('resize', layDeck);
  document.fonts?.ready.then(layDeck);
  /* Spiral gallery */
  if (!calm) {
    document.documentElement.classList.add('spin');
    const gallery = $('#gallery'), spiral = $('#spiral'), cards = $$('#helix li'), caption = $('#caption');
    const last = cards.length - 1;
    let pos = 0, shown = -1;
    const span = () => gallery.offsetHeight - innerHeight;
    const goTo = (i, behavior = 'smooth') => scrollTo({ top: gallery.offsetTop + clamp(i, 0, last) / last * span(), behavior });
    const target = () => progress(gallery) * last;

    whileVisible(gallery, () => {
      pos += (target() - pos) * .12;
      const W = spiral.clientWidth, H = spiral.clientHeight;
      const cw = Math.min(W * .4, H * .42, 290), R = Math.min(W * .62, cw * 1.55), pitch = cw * .36;
      spiral.style.setProperty('--cw', `${cw}px`);
      cards.forEach((el, i) => {
        const d = i - pos, a = d * 50, front = Math.cos(a * Math.PI / 180);
        el.style.transform = `translateZ(${-R}px) rotateY(${a}deg) translate3d(0, ${d * pitch}px, ${R}px)`;
        el.style.opacity = clamp(1.25 - Math.abs(d) * .13) * (front > 0 ? 1 : .55);
        el.style.filter = front > .95 ? 'none' : `brightness(${.55 + .45 * clamp((front + 1) / 2)})`;
      });
      const i = Math.round(pos);
      if (i !== shown) {
        shown = i;
        caption.replaceChildren($('h3', cards[i]).cloneNode(true), $('p', cards[i]).cloneNode(true));
        caption.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
      }
      $('#prev').disabled = i === 0; $('#next').disabled = i === last;
    });

    $('#prev').addEventListener('click', () => goTo(Math.round(target()) - 1));
    $('#next').addEventListener('click', () => goTo(Math.round(target()) + 1));

    let drag = null;
    spiral.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, at: target(), moved: false }; });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) goTo(drag.at - dx / 130, 'instant');
    });
    const drop = () => { if (drag?.moved) goTo(Math.round(target())); drag = null; };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', () => { drag = null; });
  }

  /* Education: timeline fills as you scroll, and courses highlight by subject */
  const timeline = $('#timeline');
  const fillLine = () => {
    const r = timeline.getBoundingClientRect();
    timeline.style.setProperty('--done', clamp((innerHeight * .65 - r.top) / r.height));
    $$('.entry', timeline).forEach((e) => e.classList.toggle('reached', e.getBoundingClientRect().top < innerHeight * .65));
  };
  addEventListener('scroll', fillLine, { passive: true });
  addEventListener('resize', fillLine);
  fillLine();
  $$('.filter button').forEach((b) => b.addEventListener('click', () => {
    $$('.filter button').forEach((o) => o.setAttribute('aria-pressed', o === b));
    $$('#courses li').forEach((li) => li.classList.toggle('dim', b.dataset.s !== 'all' && !(b.dataset.s === 'cmu' ? 'cmu' in li.dataset : li.dataset.s === b.dataset.s)));
  }));

  /* Navigation: mark the current section */
  const links = $$('.nav nav a'), sections = links.map((a) => $(a.hash));
  const mark = () => {
    let cur = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .45) cur = i; });
    links.forEach((a, i) => { a.classList.toggle('here', i === cur); i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
})();
