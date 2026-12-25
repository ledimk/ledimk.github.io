/* The consent prototype tells the page how tall it is, because its layout changes with the width,
   and whether there was room for all 16 scenarios. */
(() => {
  const frame = document.querySelector('.demo iframe'), more = document.querySelector('.demo__more');
  if (frame) addEventListener('message', e => {
    if (e.source !== frame.contentWindow || e.origin !== location.origin || !e.data || !(e.data.consentHeight > 0)) return;
    frame.style.height = e.data.consentHeight + 'px';
    if (more) more.hidden = !!e.data.all;
  });
})();
