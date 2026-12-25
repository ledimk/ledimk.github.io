/* Screenshots.
   <figure data-shot="unite/01-meetings-tab"> looks for assets/shots/unite/01-meetings-tab
   as .webp, .png or .jpg. Drop the file in and it appears.
   While a file is missing, your own computer shows an empty slot that says what goes there.
   The live site hides the slot, so visitors never see a gap. */
(() => {
  const root = document.currentScript.src.replace(/shots\.js.*$/, 'shots/');
  const local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const showSlots = local && !/[?&]live\b/.test(location.search);   // add ?live to see what visitors see
  const TYPES = ['webp', 'png', 'jpg', 'jpeg'];

  const look = path => TYPES.reduce((p, ext) => p.catch(() => new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = root + path + '.' + ext;
  })), Promise.reject());
  /* a dropped connection looks just like a missing file, so look twice before giving up */
  const find = path => look(path).catch(() => new Promise(r => setTimeout(r, 700)).then(() => look(path)));

  /* case pages */
  const slots = [...document.querySelectorAll('[data-shot]')];
  Promise.all(slots.map(f => find(f.dataset.shot).then(img => {
    img.alt = f.dataset.alt || ''; f.prepend(img); f.classList.add('has-shot');
  }, () => {
    if (!showSlots) { f.remove(); return; }
    f.classList.add('is-slot');
    const s = document.createElement('div'); s.className = 'slot';
    s.innerHTML = '<b></b><code></code>';
    s.firstChild.textContent = f.dataset.alt; s.lastChild.textContent = 'assets/shots/' + f.dataset.shot + '.png';
    f.prepend(s);
  }))).then(() => {
    for (const g of document.querySelectorAll('.shots')) if (!g.querySelector('figure')) g.remove();
  });

  /* home page: the first screen of a project floats beside its name */
  const peek = document.querySelector('.peek');
  if (!peek || !matchMedia('(hover: hover) and (min-width: 900px)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let y = 0, ty = 0, raf = 0, last = 0, now = null;
  const place = () => { peek.style.transform = `translate(-50%, ${y.toFixed(1)}px)`; };
  const step = t => {
    const dt = Math.min((t - last) / 1000, 0.04); last = t;
    y += (ty - y) * Math.min(1, dt * 9); place();
    raf = Math.abs(ty - y) > 0.3 ? requestAnimationFrame(step) : 0;
  };
  for (const row of document.querySelectorAll('[data-peek]')) {
    find(row.dataset.peek).then(img => {
      img.alt = '';
      const wide = img.naturalWidth > img.naturalHeight, name = row.querySelector('.row__name');
      const aim = e => {                                   // pictures hang below the name, so they don't cover it as it stretches
        const h = peek.offsetHeight || 300;
        const top = name.getBoundingClientRect().bottom + 6;
        ty = Math.min(innerHeight - h - 16, Math.max(top, e.clientY - h / 2));
      };
      const show = e => {
        if (now !== row) {
          now = row; peek.replaceChildren(img);
          peek.classList.toggle('is-wide', wide);
        }
        aim(e);
        if (!peek.classList.contains('on')) { y = ty; place(); peek.classList.add('on'); }
        if (still) { y = ty; place(); }
        else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      };
      row.addEventListener('pointerenter', show);
      row.addEventListener('pointermove', show);
      row.addEventListener('pointerleave', () => { now = null; peek.classList.remove('on'); });
    }, () => {});
  }
  addEventListener('scroll', () => { now = null; peek.classList.remove('on'); }, { passive: true });
})();
