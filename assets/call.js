/* One call, read instead of heard.
   The page holds the whole call as plain HTML. This draws its sound wave (client above the line,
   operator below), puts a pin where the AI found something, and lights up the moment you pick. */
(() => {
  const root = document.querySelector('.call');
  if (!root) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BARS = 112;
  const pick = root.querySelector('.call__pick');
  const time = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const calls = [...root.querySelectorAll('.call__one')].map((one, n) => {
    const len = +one.dataset.len, wave = one.querySelector('.call__wave');
    const moments = [...one.querySelectorAll('.call__moments li')];

    /* who speaks when: "c4 o3" is four parts client, then three parts operator */
    const turns = one.dataset.talk.split(' ').map(t => [t[0], +t.slice(1)]);
    const whole = turns.reduce((a, t) => a + t[1], 0);
    const lane = el('div', 'call__bars'); lane.setAttribute('aria-hidden', 'true');
    const bars = [];
    for (let i = 0; i < BARS; i++) {
      let at = (i + 0.5) / BARS * whole, k = 0;
      while (at > turns[k][1]) at -= turns[k++][1];
      const inTurn = Math.sin(Math.PI * Math.min(1, Math.max(0, at / turns[k][1])));      // each turn rises and falls
      const noise = Math.abs(Math.sin(i * 2.31 + n * 5) * 0.6 + Math.sin(i * 0.83 + n) * 0.4);
      const b = el('i', turns[k][0]);
      b.style.setProperty('--h', (0.1 + 0.9 * inTurn ** 0.6 * (0.25 + 0.75 * noise)).toFixed(3));
      lane.append(b); bars.push(b);
    }
    const head = el('div', 'call__head'); head.setAttribute('aria-hidden', 'true');
    const clock = el('span'); head.append(clock);
    const pins = el('div', 'call__pins'); pins.setAttribute('role', 'group'); pins.setAttribute('aria-label', 'Moments the AI found');
    const tags = moments.map((m, i) => {
      const x = m.dataset.at / len;
      const dot = el('i', 'call__dot ' + m.dataset.tone); dot.style.left = x * 100 + '%'; lane.append(dot);
      const b = el('button', 'call__tag ' + m.dataset.tone, m.dataset.tag); b.type = 'button';
      b.style.setProperty('--x', x * 100 + '%'); b.dataset.side = x < 0.25 ? 'start' : x > 0.75 ? 'end' : 'mid';
      b.append(el('span', '', time(+m.dataset.at)));
      b.onclick = () => { stop(); show(i); };
      pins.append(b);
      return { b, dot, x };
    });
    wave.append(pins, lane, head);
    const key = el('p', 'call__key');
    key.innerHTML = '<span class="c">Client</span><span class="o">Operator</span>'; key.append(el('span', 'len', time(len)));
    wave.append(key);

    const move = x => {
      head.style.left = x * 100 + '%'; clock.textContent = time(x * len);
      bars.forEach((b, i) => b.classList.toggle('read', (i + 0.5) / BARS <= x || done));
      tags.forEach((t, i) => {
        const on = x >= t.x || done;
        t.b.classList.toggle('found', on); t.dot.classList.toggle('found', on); moments[i].classList.toggle('said-it', on);
      });
    };
    let done = false, raf = 0;
    const show = i => {
      moments.forEach((m, k) => m.classList.toggle('on', k === i));
      tags.forEach((t, k) => t.b.setAttribute('aria-pressed', k === i));
      move(tags[i].x);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; done = true; one.classList.add('done'); };
    const read = () => {                                                       // the AI goes through the call once
      if (done) return;
      if (still) { stop(); show(0); return; }
      const t0 = performance.now(), ms = 2300;
      let at = -1;
      const step = now => {
        const x = Math.min(1, (now - t0) / ms); move(x);
        const k = tags.filter(t => x >= t.x).length - 1;
        if (k !== at && k >= 0) { at = k; moments.forEach((m, j) => m.classList.toggle('on', j === k)); }
        if (x < 1) raf = requestAnimationFrame(step); else { stop(); show(0); }
      };
      raf = requestAnimationFrame(step);
    };
    moments.forEach((m, i) => { m.onclick = () => { stop(); show(i); }; });
    move(0);

    if (!still && matchMedia('(hover: hover)').matches) {                       // bars rise under the pointer, as on the home page
      lane.addEventListener('pointermove', e => {
        const r = lane.getBoundingClientRect(), p = (e.clientX - r.left) / r.width * BARS;
        bars.forEach((b, i) => b.style.setProperty('--up', (1 + 0.55 * Math.exp(-(((i + 0.5 - p) / 5) ** 2))).toFixed(3)));
      });
      lane.addEventListener('pointerleave', () => bars.forEach(b => b.style.removeProperty('--up')));
    }
    return { one, read };
  });

  let now = 0, seen = false;
  const open = n => {
    now = n;
    calls.forEach((c, i) => { c.one.classList.toggle('open', i === n); c.one.inert = i !== n; });
    [...pick.children].forEach((b, i) => b.setAttribute('aria-pressed', i === n));
    if (seen) calls[n].read();
  };
  calls.forEach((c, i) => {
    const b = el('button', 'chip', c.one.dataset.name); b.type = 'button'; b.onclick = () => open(i); pick.append(b);
  });
  root.classList.add('is-on');
  open(0);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { seen = true; io.disconnect(); calls[now].read(); } }, { threshold: 0.25 }).observe(root.querySelector('.call__stack'));
})();
