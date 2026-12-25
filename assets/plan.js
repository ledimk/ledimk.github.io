/* Glamy: point at the redrawn plan, or tap it, to read what a bar was and when. */
(() => {
  const plot = document.querySelector('.plan__plot');
  if (!plot) return;
  const rows = [...plot.querySelectorAll('li')], tip = document.createElement('div');
  tip.className = 'growth__tip'; tip.hidden = true; tip.innerHTML = '<b></b><span></span>'; tip.setAttribute('aria-hidden', 'true');
  plot.append(tip);
  const mid = r => r.top + r.height / 2;
  const show = e => {
    const box = plot.getBoundingClientRect();
    const row = rows.reduce((a, b) => Math.abs(mid(b.getBoundingClientRect()) - e.clientY) < Math.abs(mid(a.getBoundingClientRect()) - e.clientY) ? b : a);
    const r = row.getBoundingClientRect(), at = (+row.style.getPropertyValue('--d') + row.style.getPropertyValue('--n') / 2) / 31;
    plot.classList.add('pick'); rows.forEach(x => x.classList.toggle('on', x === row));
    tip.hidden = false;
    tip.firstChild.textContent = row.children[0].textContent; tip.lastChild.textContent = row.children[1].textContent;
    const left = Math.max(0, Math.min(box.width - tip.offsetWidth, at * box.width - tip.offsetWidth / 2));   // keep it inside the chart
    tip.style.setProperty('--tx', left + 'px'); tip.style.setProperty('--ty', r.top - box.top + 'px');
  };
  const hide = () => { tip.hidden = true; plot.classList.remove('pick'); };
  plot.addEventListener('pointermove', show);
  plot.addEventListener('pointerdown', show);
  plot.addEventListener('pointerleave', hide);
  plot.addEventListener('pointercancel', hide);
})();
