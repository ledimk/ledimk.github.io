/* Unite and Glamy: point at the chart to read any month or week.
   Unite's line holds multiples of the first month, never user counts.
   Glamy's bars hold the share of chairs in use, one bar a week. */
(() => {
  const plot = document.querySelector('.growth__plot');
  if (!plot) return;
  const bars = plot.querySelector('.growth__bars');
  const v = bars ? [...bars.children].map(b => +b.style.getPropertyValue('--v')) : plot.dataset.values.split(' ').map(Number);
  const top = +plot.dataset.top, n = v.length - 1;
  const [year, month, day = 1] = plot.dataset.from.split('-').map(Number);
  const pin = document.createElement('div'), tip = document.createElement('div');
  pin.className = 'growth__pin'; tip.className = 'growth__tip'; pin.hidden = tip.hidden = true;
  tip.innerHTML = '<b></b><span></span>';
  plot.append(pin, tip);
  const show = e => {
    const r = plot.getBoundingClientRect(), at = (e.clientX - r.left) / r.width;
    const i = Math.max(0, Math.min(n, bars ? Math.floor(at * (n + 1)) : Math.round(at * n)));
    tip.hidden = false; pin.hidden = !!bars;
    plot.style.setProperty('--at', bars ? (i + 0.5) / (n + 1) : i / n); plot.style.setProperty('--up', v[i] / top);
    tip.dataset.side = i > n * 0.6 ? 'left' : 'right';
    if (bars) {
      bars.classList.add('pick'); [...bars.children].forEach((b, k) => b.classList.toggle('on', k === i));
      tip.firstChild.textContent = v[i] + '% full';
      tip.lastChild.textContent = 'Week of ' + new Date(year, month - 1, day + i * 7).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    } else {
      tip.firstChild.textContent = v[i].toFixed(1) + ' times';
      tip.lastChild.textContent = new Date(year, month - 1 + i, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    }
  };
  const hide = () => { pin.hidden = tip.hidden = true; bars?.classList.remove('pick'); };
  plot.addEventListener('pointermove', show);
  plot.addEventListener('pointerdown', show);
  plot.addEventListener('pointerleave', hide);
  plot.addEventListener('pointercancel', hide);
})();
