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
  let paths = [], started = 0;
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
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const drawPaths = (now) => {
    const w = hero.clientWidth, h = hero.clientHeight, age = calm ? 7000 : now - started;
    const upto = clamp(age / 5500) * STEPS;
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    paths.forEach((p, k) => {
      ctx.beginPath();
      for (let i = 0; i <= upto; i++) ctx.lineTo(i / STEPS * w, h * (.52 - p[i] * .62));
      ctx.strokeStyle = k % 7 === 0 ? '#cfe86b' : k % 3 === 0 ? '#ffffff' : '#c4175c';
      ctx.globalAlpha = .75 * (1 - smooth((age - 9000) / 1400));
      ctx.lineWidth = k % 7 === 0 ? 3 : 1.6;
      ctx.stroke();
    });
    if (age > 10600) simulate();
  };
  size(); simulate();
  addEventListener('resize', () => { size(); if (calm) drawPaths(0); });
  calm ? drawPaths(0) : whileVisible(hero, drawPaths);

  /* Hero: glass shatter */
  const wrap = $('#paneWrap'), pane = $('#pane'), smash = $('#smash'), repair = $('#repair');
  const shardShapes = (px, py, w, h) => {
    const spokes = 13, far = Math.hypot(w, h), rings = [0, .07, .18, .38, 1.05].map((k) => k * far);
    const angles = Array.from({ length: spokes }, (_, i) => (i + (Math.random() - .5) * .65) / spokes * Math.PI * 2);
    const pts = rings.map((r) => angles.map((a) => {
      const rr = r && r < far ? r * (.75 + Math.random() * .5) : r;
      return [px + Math.cos(a) * rr, py + Math.sin(a) * rr];
    }));
    const out = [];
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < spokes; j++) {
      const n = (j + 1) % spokes;
      const poly = i === 1 ? [[px, py], pts[1][j], pts[1][n]] : [pts[i - 1][j], pts[i][j], pts[i][n], pts[i - 1][n]];
      if (Math.max(...poly.map((p) => p[0])) < 0 || Math.min(...poly.map((p) => p[0])) > w) continue;
      if (Math.max(...poly.map((p) => p[1])) < 0 || Math.min(...poly.map((p) => p[1])) > h) continue;
      out.push(poly);
    }
    return out;
  };
  let busy = false;
  const shatter = (px, py, focus) => {
    if (busy || hero.classList.contains('broken')) return;
    const w = pane.clientWidth, h = pane.clientHeight;
    if (!calm) {
      busy = true;
      const all = shardShapes(px, py, w, h).map((poly) => {
        const s = pane.cloneNode(true);
        s.removeAttribute('id'); s.setAttribute('aria-hidden', 'true'); s.classList.add('shard');
        s.style.clipPath = `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
        const cx = clamp(poly.reduce((a, p) => a + p[0], 0) / poly.length, 0, w);
        const cy = clamp(poly.reduce((a, p) => a + p[1], 0) / poly.length, 0, h);
        s.style.transformOrigin = `${cx}px ${cy}px`;
        // Heading text must not repeat for assistive tech or page search
        $$('h1', s).forEach((e) => { const d = document.createElement('div'); d.className = 'shard-h'; d.innerHTML = e.innerHTML; e.replaceWith(d); });
        wrap.append(s);
        const dx = cx - px, dy = cy - py, dist = Math.hypot(dx, dy) || 1, push = 60 + Math.random() * 150;
        const spin = () => (Math.random() - .5) * 2;
        const crack = `translate(${dx / dist * 5}px, ${dy / dist * 5}px) rotate(${spin() * 1.2}deg)`;
        return s.animate([
          { transform: 'none', opacity: 1 },
          { transform: crack, opacity: 1, offset: .1, easing: 'linear' },
          { transform: crack, opacity: 1, offset: .24, easing: 'cubic-bezier(.45,0,.9,.6)' },
          { transform: `translate(${dx / dist * push}px, ${innerHeight + 200}px) rotate3d(${spin()},${spin()},${spin()},${200 + Math.random() * 260}deg)`, opacity: 1 }
        ], { duration: 1500 + Math.random() * 500, delay: dist * .16, fill: 'both' }).finished.finally(() => s.remove());
      });
      Promise.allSettled(all).then(() => { busy = false; });
    }
    hero.classList.add('broken');
    if (focus) repair.focus({ preventScroll: true });
  };
  pane.addEventListener('click', (e) => {
    const r = pane.getBoundingClientRect();
    shatter(e.clientX - r.left, e.clientY - r.top);
  });
  smash.addEventListener('click', () => shatter(pane.clientWidth * .5, pane.clientHeight * .45, true));
  repair.addEventListener('click', () => {
    if (busy) return;
    hero.classList.remove('broken');
    if (!calm) wrap.animate([{ opacity: 0, transform: 'translateY(-40px) scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
    smash.focus({ preventScroll: true });
  });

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

  /* Networks: how much each probe counts */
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
  $$('.seg button').forEach((b) => b.addEventListener('click', () => {
    $$('.seg button').forEach((o) => o.setAttribute('aria-pressed', o === b));
    weigh(b.dataset.w);
  }));

  /* Neon: tokens moving round the loop */
  const loop = $('#loopPath'), len = loop.getTotalLength();
  const moveTokens = (t) => $$('.tokens circle').forEach((c, i) => {
    const p = loop.getPointAtLength(((t / 9000 + i / 3) % 1) * len);
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
  });
  calm ? moveTokens(1500) : whileVisible($('.loop'), moveTokens);

  /* Experience: accordion */
  const panels = $$('.panel');
  const openPanel = (p) => panels.forEach((o) => {
    o.classList.toggle('open', o === p);
    $('button', o).setAttribute('aria-expanded', o === p);
  });
  const hovers = matchMedia('(hover: hover) and (min-width: 821px)');
  panels.forEach((p) => {
    let wait;
    $('button', p).addEventListener('click', () => openPanel(p));
    p.addEventListener('pointerenter', () => { if (hovers.matches) wait = setTimeout(() => openPanel(p), 140); });
    p.addEventListener('pointerleave', () => clearTimeout(wait));
  });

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

  /* Contact: letters that follow the pointer */
  if (!calm) {
    const contact = $('#contact'), box = $('#follow');
    const letters = [..."let's talk risk and food"].map((ch) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      box.append(s);
      return { s, x: innerWidth * .5, y: 200 };
    });
    let mouse = null, lastFs = 0;
    document.fonts?.ready.then(() => { lastFs = 0; });
    contact.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = contact.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    contact.addEventListener('pointerleave', () => { mouse = null; });
    whileVisible(contact, (t) => {
      const W = contact.clientWidth, H = contact.clientHeight, fs = parseFloat(getComputedStyle(box).fontSize);
      if (fs !== lastFs) { lastFs = fs; letters.forEach((l) => { l.w = l.s.getBoundingClientRect().width; }); }
      // With no mouse, wander through the empty space.
      const narrow = W < 821;
      const head = mouse || (narrow ? { x: W * (.04 + .04 * Math.sin(t / 2300)), y: H * (.18 + .04 * Math.sin(t / 1300)) } : { x: W * (.62 + .3 * Math.sin(t / 2300)), y: H * (.3 + .13 * Math.sin(t / 1300)) });
      letters.forEach((l, i) => {
        const to = i ? { x: letters[i - 1].x + letters[i - 1].w + 1, y: letters[i - 1].y } : { x: head.x + 22, y: head.y - 10 };
        const k = i ? .42 : .2;
        l.x += (to.x - l.x) * k; l.y += (to.y - l.y) * k;
        l.s.style.transform = `translate(${l.x}px, ${l.y}px)`;
      });
    });
  }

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
