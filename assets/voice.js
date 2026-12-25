/* Voice Agents: switch the platform in the call diagram, and only the last address changes. */
(() => {
  const pick = document.querySelector('.wire__pick');
  if (!pick) return;
  const name = document.querySelector('[data-platform]'), address = document.querySelector('[data-address]');
  const ALL = [
    ['ElevenLabs', '{number}@sip.rtc.elevenlabs.io'],
    ['Vapi', '{number}@{id}.sip.vapi.ai'],
    ['Retell', '{number}@sip.retellai.com'],
    ['Autocalls', '{id}.sip.livekit.cloud'],
  ];
  let timer = 0;
  const buttons = ALL.map(([title, uri], n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = title; b.setAttribute('aria-pressed', String(n === 0));
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      address.classList.add('swap'); clearTimeout(timer);
      timer = setTimeout(() => {
        name.textContent = title;
        address.innerHTML = uri.replace(/\{(\w+)\}/g, '<i>$1</i>').replace('@', '@<wbr>').replace(/\.(?=(vapi|elevenlabs|retellai|livekit)\.)/, '.<wbr>');   // break a long address between its parts
        address.classList.remove('swap');
      }, 160);
    });
    return b;
  });
  pick.append(...buttons);
})();
