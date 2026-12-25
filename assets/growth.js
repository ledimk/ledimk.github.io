/* Unite: point at the growth line to read any month.
   Values are multiples of the first month, never user counts. */
(() => {
  const plot = document.querySelector('.growth__plot');
  if (!plot) return;
  const v = plot.dataset.values.split(' ').map(Number), top = +plot.dataset.top, n = v.length - 1;
  const [year, month] = plot.dataset.from.split('-').map(Number);
  const pin = document.createElement('div'), tip = document.createElement('div');
  pin.className = 'growth__pin'; tip.className = 'growth__tip'; pin.hidden = tip.hidden = true;
  tip.innerHTML = '<b></b><span></span>';
  plot.append(pin, tip);
  const show = e => {
    const r = plot.getBoundingClientRect();
    const i = Math.max(0, Math.min(n, Math.round((e.clientX - r.left) / r.width * n)));
    pin.hidden = tip.hidden = false;
    plot.style.setProperty('--at', i / n); plot.style.setProperty('--up', v[i] / top);
    tip.dataset.side = i > n * 0.6 ? 'left' : 'right';
    tip.firstChild.textContent = v[i].toFixed(1) + ' times';
    tip.lastChild.textContent = new Date(year, month - 1 + i, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  };
  const hide = () => { pin.hidden = tip.hidden = true; };
  plot.addEventListener('pointermove', show);
  plot.addEventListener('pointerdown', show);
  plot.addEventListener('pointerleave', hide);
  plot.addEventListener('pointercancel', hide);
})();
