/* The dog walking prototype inside the page.
   A step on the left opens that screen in the phone, and the ball follows wherever the phone goes. */
(() => {
  const frame = document.querySelector('.try iframe');
  if (!frame) return;
  const steps = [...document.querySelectorAll('.try [data-screen]')];
  const mark = id => steps.forEach(b => b.dataset.screen === id ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));

  addEventListener('message', e => { if (e.source === frame.contentWindow && e.origin === location.origin && e.data && steps.some(b => b.dataset.screen === e.data.walks)) mark(e.data.walks); });   // on the screens in between, the ball waits
  for (const b of steps) b.addEventListener('click', () => {
    const id = b.dataset.screen; mark(id);
    try { frame.contentWindow.openScreen(id); } catch (e) { frame.src = frame.src.replace(/(#.*)?$/, '#' + id); }   // not loaded yet
    const r = frame.getBoundingClientRect();                                                                            // on a phone the screen is below the steps
    if (r.bottom > innerHeight + 40 && r.top > innerHeight * 0.3) frame.parentNode.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
})();
