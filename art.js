/* Generative artwork for the experience cards and the spiral gallery.
   Each piece is drawn from a fixed seed, so it looks the same on every visit. */
(() => {
  const PINK = '#eeaac0', DEEP = '#93596d', WINE = '#191215', PLUM = '#2b1e24', MAUVE = '#6b4655', BLUSH = '#f9e1e9', PAPER = '#efe6ea', NIGHT = '#121011';
  const TAU = Math.PI * 2;

  const seeded = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const fill = (c, w, h, colour) => { c.fillStyle = colour; c.fillRect(0, 0, w, h); };
  const disc = (c, x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const line = (c, pts, colour, width) => {
    c.strokeStyle = colour; c.lineWidth = width; c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());

  const art = {
    // Mean-reverting residuals, stacked as ridges
    spreads(c, w, h, r) {
      fill(c, w, h, PLUM);
      for (let k = 0; k < 17; k++) {
        const base = h * (.1 + k * .058), pts = [];
        let x = 0;
        for (let i = 0; i <= 130; i++) { x += -.12 * x + normal(r) * 9; pts.push([i / 130 * w, base - x]); }
        c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
        c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fillStyle = k % 2 ? PLUM : WINE; c.fill();
        line(c, pts, k % 5 === 2 ? BLUSH : PINK, 3);
      }
    },
    // Recombining binomial tree
    tree(c, w, h) {
      fill(c, w, h, NIGHT);
      const n = 9, dx = w / n, dy = h / (n + 1), at = (i, j) => [dx * (i + .4), h / 2 + (j - i / 2) * dy];
      for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
        line(c, [at(i, j), at(i + 1, j)], MAUVE, 4); line(c, [at(i, j), at(i + 1, j + 1)], MAUVE, 4);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) disc(c, ...at(i, j), 15, (i + j) % 3 ? PINK : BLUSH);
    },
    // Four co-moving commodities
    ribbons(c, w, h) {
      fill(c, w, h, WINE);
      [BLUSH, PINK, PAPER, DEEP].forEach((col, k) => {
        const pts = [];
        for (let i = 0; i <= 160; i++) {
          const t = i / 160;
          pts.push([t * w, h * (.2 + k * .17) + Math.sin(t * 7 + k * .5) * h * .09 + Math.sin(t * 19 + k * 2) * h * .03]);
        }
        line(c, pts, col, h * .085);
      });
    },
    // 200 assets, a few flagged
    assets(c, w, h, r) {
      fill(c, w, h, NIGHT);
      const cols = 20, rows = 14, s = w / cols;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const flag = r() < .06;
        disc(c, (x + .5) * s, (y + .5) * h / rows, flag ? s * .47 : s * (.12 + r() * .2), flag ? PINK : MAUVE);
      }
    },
    checks(c, w, h, r) {
      fill(c, w, h, NIGHT);
      const rows = 12, rh = h / rows;
      for (let y = 0; y < rows; y++) {
        let x = 18;
        while (x < w) {
          const cw = 50 + r() * 150;
          c.fillStyle = r() < .12 ? PINK : r() < .3 ? MAUVE : PLUM;
          c.fillRect(x, y * rh + 9, cw, rh - 18); x += cw + 12;
        }
      }
    },
    // Posterior tightening as evidence arrives
    bayes(c, w, h) {
      fill(c, w, h, NIGHT);
      [.26, .19, .13, .085, .055].forEach((sd, k) => {
        const mu = .42 + k * .035, peak = h * (.16 + k * .15), pts = [];
        for (let i = 0; i <= 120; i++) { const t = i / 120; pts.push([t * w, h * .9 - peak * Math.exp(-((t - mu) ** 2) / (2 * sd * sd))]); }
        if (k === 4) { c.beginPath(); pts.forEach((p) => c.lineTo(...p)); c.fillStyle = DEEP; c.fill(); }
        line(c, pts, [PLUM, MAUVE, DEEP, PINK, BLUSH][k], 4 + k * 1.5);
      });
    },
    // Hex tiles with a river running through
    hexes(c, w, h, r) {
      fill(c, w, h, WINE);
      const s = w / 8.2;
      for (let q = -1; q < 7; q++) for (let k = -1; k < 8; k++) {
        const x = q * s * 1.5 + s * .4, y = (k + (q & 1) / 2) * s * Math.sqrt(3) + s * .4;
        const river = Math.abs(x - w * (.5 + .2 * Math.sin(y / h * 5))) < s * .95;
        c.beginPath();
        for (let a = 0; a < 6; a++) c.lineTo(x + Math.cos(a * TAU / 6) * s * .92, y + Math.sin(a * TAU / 6) * s * .92);
        c.closePath(); c.fillStyle = river ? PAPER : [BLUSH, BLUSH, PINK, MAUVE, DEEP][Math.floor(r() * 5)]; c.fill();
        if (!river && r() < .3) disc(c, x, y, s * .28, WINE);
      }
    },
    // A feature branch merging into main
    branches(c, w, h) {
      fill(c, w, h, NIGHT);
      c.strokeStyle = BLUSH; c.lineWidth = 16; c.lineCap = 'round';
      c.beginPath(); c.moveTo(w * .32, h * 1.1); c.lineTo(w * .32, -20); c.stroke();
      c.strokeStyle = PINK; c.beginPath(); c.moveTo(w * .32, h * .84);
      c.bezierCurveTo(w * .32, h * .68, w * .72, h * .78, w * .72, h * .62); c.lineTo(w * .72, h * .42);
      c.bezierCurveTo(w * .72, h * .26, w * .32, h * .36, w * .32, h * .2); c.stroke();
      [.94, .84, .5, .2, .07].forEach((y) => { disc(c, w * .32, h * y, 27, BLUSH); disc(c, w * .32, h * y, 14, NIGHT); });
      [.62, .52, .42].forEach((y) => { disc(c, w * .72, h * y, 27, PINK); disc(c, w * .72, h * y, 14, NIGHT); });
    },
    // What a Turtle program draws: forward, turn 91, repeat
    turtle(c, w, h) {
      fill(c, w, h, WINE);
      let x = w / 2, y = h / 2, a = 0; const pts = [[x, y]];
      for (let i = 0; i < 150; i++) { x += Math.cos(a) * i * 3.5; y += Math.sin(a) * i * 3.5; a += 91 * Math.PI / 180; pts.push([x, y]); }
      for (let i = 1; i < pts.length; i++) line(c, [pts[i - 1], pts[i]], i % 4 === 0 ? BLUSH : PINK, 3.5);
    },
    // Order book depth
    book(c, w, h, r) {
      fill(c, w, h, NIGHT);
      const n = 18, bh = h / n;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(i - (n - 1) / 2), len = w * Math.min(.92, .12 + d * .085 + r() * .1);
        c.fillStyle = i < n / 2 ? PINK : MAUVE;
        i < n / 2 ? c.fillRect(w - len, i * bh + 4, len, bh - 8) : c.fillRect(0, i * bh + 4, len, bh - 8);
      }
    },
    mandala(c, w, h) {
      fill(c, w, h, NIGHT);
      c.save(); c.translate(w / 2, h / 2);
      [[.62, 24, DEEP], [.47, 16, PINK], [.33, 12, WINE], [.2, 8, BLUSH]].forEach(([R, n, col]) => {
        for (let i = 0; i < n; i++) {
          c.save(); c.rotate(i / n * TAU); c.beginPath(); c.fillStyle = col;
          c.ellipse(0, -w * R * .78, w * R * .12 * (16 / n) ** .4, w * R * .24, 0, 0, TAU); c.fill(); c.restore();
        }
      });
      disc(c, 0, 0, w * .07, WINE); c.restore();
    },
    // Volatility clustering
    volatility(c, w, h, r) {
      fill(c, w, h, WINE);
      let v = 1; const n = 60;
      for (let i = 0; i < n; i++) {
        const e = normal(r) * Math.sqrt(v), len = Math.min(h * .47, Math.abs(e) * h * .11 + 4);
        c.fillStyle = Math.abs(e) > 1.7 ? BLUSH : PINK;
        c.fillRect(i * w / n + 2, e > 0 ? h / 2 - len : h / 2, w / n - 4, len);
        v = .12 + .3 * e * e + .62 * v;
      }
    },
    globe(c, w, h, r) {
      fill(c, w, h, NIGHT);
      const o = [w * .68, h * .62]; c.strokeStyle = MAUVE; c.lineWidth = 4;
      for (let i = 0; i < 15; i++) {
        const a = i / 15 * TAU + r() * .3, R = w * (.3 + r() * .5), x = o[0] + Math.cos(a) * R, y = o[1] + Math.sin(a) * R;
        c.beginPath(); c.moveTo(...o); c.quadraticCurveTo((o[0] + x) / 2, (o[1] + y) / 2 - 120, x, y); c.stroke();
        disc(c, x, y, 12 + r() * 16, i % 3 ? PINK : BLUSH);
      }
      disc(c, ...o, 44, PINK);
    },
    // Clears, drops and smashes over a net
    shuttle(c, w, h) {
      fill(c, w, h, PLUM);
      c.fillStyle = PAPER; c.fillRect(w / 2 - 5, h * .58, 10, h * .42);
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = i % 3 === 0 ? BLUSH : PINK; c.lineWidth = 5; c.beginPath();
        c.moveTo(w * .06, h * .84); c.quadraticCurveTo(w * (.35 + i * .03), h * (-.7 + i * .13), w * (.95 - i * .035), h * .88); c.stroke();
      }
      disc(c, w * .95, h * .88, 18, PAPER);
    },
    buttons(c, w, h) {
      fill(c, w, h, NIGHT);
      const cols = 3, rows = 4, s = w / cols;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const on = x === 1 && y === 2;
        c.fillStyle = on ? BLUSH : (x + y) % 2 ? MAUVE : PLUM;
        c.beginPath(); c.roundRect(x * s + 16, y * h / rows + 16, s - 32, h / rows - 32, 34); c.fill();
        if (on) disc(c, (x + .5) * s, (y + .5) * h / rows, 30, DEEP);
      }
    },
    voices(c, w, h) {
      fill(c, w, h, NIGHT);
      for (let i = 0; i < 34; i++) {
        const t = i / 33, y = h * (.05 + t * .9);
        line(c, [[w * .04, y], [w * (.3 + .2 * Math.sin(t * 11)), y]], PINK, 11);
        line(c, [[w * .96, y], [w * (.7 + .2 * Math.sin(t * 8 + 2)), y]], MAUVE, 11);
      }
    },
    pennants(c, w, h) {
      fill(c, w, h, NIGHT);
      const cols = [PINK, BLUSH, MAUVE, DEEP, PLUM];
      for (let k = 0; k < 5; k++) for (let i = 0; i < 7; i++) {
        const s = w / 7, x = i * s, y = h * (.06 + k * .19) + Math.sin(i / 6 * Math.PI) * 34;
        c.fillStyle = cols[(i + k * 2) % 5]; c.beginPath();
        c.moveTo(x + 5, y); c.lineTo(x + s - 5, y); c.lineTo(x + s / 2, y + h * .14); c.fill();
      }
    }
  };

  document.querySelectorAll('canvas[data-art]').forEach((cv, i) => {
    const wide = cv.closest('.job');
    cv.width = wide ? 1000 : 560;
    cv.height = 700;
    const c = cv.getContext('2d');
    c.lineJoin = 'round';
    art[cv.dataset.art](c, cv.width, cv.height, seeded(91 + i * 17));
  });
})();
