/* Type that moves like a voice.
   Every letter has its own width. A wave passes through the word: letters under it open up,
   the others give way. data-wave="fit" keeps the line exactly as wide as its box;
   data-wave alone lets the word grow from its resting width. */
(() => {
  const REST = 68, PEAK = 142, THIN = 59;                       // width axis: at rest, and at the top of the wave
  const STOPS = [50, 70, 90, 110, 130, 150];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* advance of one letter at any width, in em, read from the font itself */
  const table = new Map();
  let arrived = false;                                  // the real typeface is here; before that, letters keep still
  let probe;
  function advance(ch, weight, w) {
    const key = ch + weight;
    if (!table.has(key)) {
      if (!probe) {
        probe = document.createElement('span');
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:pre;font-size:200px;line-height:1;letter-spacing:0;font-kerning:none;font-family:var(--display)';
        const box = document.createElement('div');         // clipped, so wide test letters never widen the page
        box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden';
        box.append(probe); document.body.append(box);
      }
      probe.style.fontWeight = weight;
      probe.textContent = ch.repeat(4);
      table.set(key, STOPS.map(s => {
        probe.style.fontStretch = s + '%';
        return probe.getBoundingClientRect().width / 800;
      }));
    }
    const t = table.get(key);
    let i = 0;
    while (i < STOPS.length - 2 && w > STOPS[i + 1]) i++;
    return t[i] + (t[i + 1] - t[i]) * (w - STOPS[i]) / (STOPS[i + 1] - STOPS[i]);
  }

  const active = new Set();
  let raf = 0, last = 0;
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.04); last = now;
    for (const w of active) if (!w.step(dt)) active.delete(w);
    raf = active.size ? requestAnimationFrame(tick) : 0;
  }
  function wake(w) {
    active.add(w);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  class Wave {
    constructor(el) {
      this.el = el;
      this.fit = el.dataset.wave === 'fit';
      this.cap = Number(el.dataset.cap) || Infinity;   // tallest type allowed, in px
      const text = el.textContent.trim();
      const read = document.createElement('span');
      read.className = 'sr'; read.textContent = text;
      const show = document.createElement('span');
      show.setAttribute('aria-hidden', 'true'); show.className = 'wave';
      this.letters = [...text].map(ch => {
        const s = document.createElement('span');
        s.textContent = ch === ' ' ? '\u00a0' : ch;
        show.append(s);
        return { ch: s.textContent, s, b: 0 };
      });
      el.replaceChildren(read, show);
      this.x = 0; this.vx = 0; this.tx = 0;             // where the wave is, 0 to 1 along the word
      this.a = 0; this.ta = 0;                          // how strong it is
      this.idle = false; this.clock = 0;
      this.size();
    }
    size() {
      const cs = getComputedStyle(this.el);
      this.weight = cs.fontWeight;
      this.box = this.el.clientWidth;
      if (!this.box) return;
      if (this.fit) {
        const em = this.letters.reduce((n, l) => n + advance(l.ch, this.weight, REST), 0);
        this.fs = Math.min(this.cap, this.box / em);
        this.el.style.fontSize = this.fs.toFixed(2) + 'px';
      } else {
        this.el.style.fontSize = '';
        this.fs = parseFloat(cs.fontSize);
        const rest = this.total(REST, 0);
        if (rest > this.box) {                          // a long name on a very small phone
          this.fs *= this.box / rest;
          this.el.style.fontSize = this.fs.toFixed(2) + 'px';
        }
      }
      this.draw();
    }
    total(base, lift) {
      let n = 0;
      for (const l of this.letters) n += advance(l.ch, this.weight, clamp(base + lift * l.b, THIN, 150));
      return n * this.fs;
    }
    draw() {
      if (!this.box || !arrived) return;
      const n = this.letters.length, reach = this.fit ? 0.17 : 0.3;
      this.letters.forEach((l, i) => {
        const d = ((i + 0.5) / n - this.x) / reach;
        l.b = this.a * (this.fit ? Math.exp(-d * d) : 0.35 + 0.65 * Math.exp(-d * d));
      });
      let base = REST, lift = PEAK - REST;
      if (this.fit) {
        // give the rest of the word whatever width the wave leaves, so the line always fills its box
        let lo = THIN, hi = 150;
        if (this.total(THIN, lift) > this.box) {
          base = THIN; lo = 0; hi = lift;
          for (let k = 0; k < 14; k++) { lift = (lo + hi) / 2; this.total(THIN, lift) > this.box ? hi = lift : lo = lift; }
          lift = lo;
        } else {
          for (let k = 0; k < 14; k++) { base = (lo + hi) / 2; this.total(base, lift) > this.box ? hi = base : lo = base; }
          base = lo;
        }
      } else if (this.total(base, lift) > this.box) {
        let lo = 0, hi = lift;
        for (let k = 0; k < 12; k++) { lift = (lo + hi) / 2; this.total(base, lift) > this.box ? hi = lift : lo = lift; }
        lift = lo;
      }
      for (const l of this.letters) {
        const w = clamp(base + lift * l.b, THIN, 150).toFixed(1);
        if (w !== l.w) { l.w = w; l.s.style.fontStretch = w + '%'; }
      }
    }
    step(dt) {
      if (this.idle) {                                  // nobody is pointing: a slow swell, back and forth
        this.clock += dt;
        this.tx = 0.5 - 0.62 * Math.cos(this.clock * 0.55);
        this.ta = 0.62;
      }
      this.vx += ((this.tx - this.x) * 70 - this.vx * 13) * dt;
      this.x += this.vx * dt;
      this.a += (this.ta - this.a) * Math.min(1, dt * 7);
      this.draw();
      return this.idle || Math.abs(this.tx - this.x) + Math.abs(this.vx) + Math.abs(this.ta - this.a) > 0.004;
    }
    to(clientX) {
      const r = this.el.getBoundingClientRect();
      const span = this.fit ? r.width : this.letters.reduce((n, l) => n + l.s.offsetWidth, 0) || r.width;
      this.tx = clamp((clientX - r.left) / span, -0.05, 1.05);
      if (this.a < 0.03) { this.x = this.tx; this.vx = 0; }
      this.idle = false; this.ta = 1; wake(this);
    }
    rest() { this.idle = false; this.ta = 0; wake(this); }
    swell() { if (still) return; this.idle = true; this.clock = Math.acos(clamp((0.5 - this.x) / 0.62, -1, 1)) / 0.55; wake(this); }
  }

  const all = [];
  window.Type = { ready: null, waves: all };
  const start = () => {
    for (const el of document.querySelectorAll('[data-wave]')) {
      const w = new Wave(el); el.wave = w; all.push(w);
      const host = el.closest('a, [data-wave-host]') || el;
      if (host.hasAttribute('data-wave-host')) continue;   // the hero drives its own
      if (still) continue;
      host.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') w.to(e.clientX); });
      host.addEventListener('pointerleave', () => w.rest());
      host.addEventListener('focus', () => { if (host.matches(':focus-visible')) { const r = el.getBoundingClientRect(); w.to(r.left + r.width * 0.2); } });
      host.addEventListener('blur', () => w.rest());
    }
    document.documentElement.classList.add('type-on');
    let t; addEventListener('resize', () => { cancelAnimationFrame(t); t = requestAnimationFrame(() => all.forEach(w => w.size())); });
  };
  /* On a slow connection the page starts in a fallback face, whose letters have other widths.
     When the real one arrives, forget those and measure again. */
  const face = document.fonts && document.fonts.load
    ? document.fonts.load('800 40px "Anybody"', 'Dmitrii').then(got => {
        if (!got.length) return;                         // blocked or offline: stay with the fallback
        arrived = true; table.clear(); all.forEach(w => w.size());
      }).catch(() => {})
    : Promise.resolve();
  window.Type.ready = Promise.race([face, new Promise(r => setTimeout(r, 2500))]).then(start);
})();
