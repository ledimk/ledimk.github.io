/* The portrait and the glass sound wave in front of it.
   The page draws the backdrop and the name; this canvas sits above them with the person cut out,
   so the name stays behind the head. The wave is a row of tall glass bars that
   show only while something moves them: a voice, a click or the pointer. */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const canvas = hero.querySelector('.hero__glass');
  const photo = hero.querySelector('.hero__photo');
  const names = [...hero.querySelectorAll('.hero__name [data-wave]')];
  // the look of the glass, all in one place
  const look = {
    bars: 1,          // bars from the middle of the face to each eye: 1 wide, 2 medium, 3 thin
    rest: 0,          // how visible the bars are while nothing moves: 0 leaves only the portrait
    tint: 0.22,       // blue in a moving bar
    shine: 0.35,      // light and shade on the glass
    shadow: 0.35,     // the shadow the bars cast
    bend: 0,          // how much the glass bends the picture, 0 to 1
    uneven: 0,        // how much neighbouring bars differ in height
    even: 1,          // 0: a wave that falls away to beads; 1: every bar as long as the ones over the face
    long: 0,          // for even bars: 0 covers the face, 1 runs from the top of the picture to the bottom
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VERT = `#version 300 es
    in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;
  const FRAG = `#version 300 es
    precision highp float;
    uniform sampler2D uTex;
    uniform vec2 uRes;          // canvas, px
    uniform vec3 uBox;          // portrait: left, top, side
    uniform vec4 uBars;         // first bar's left edge, pitch, radius, centre line
    uniform int uCount;
    uniform vec2 uBar[96];      // each bar: half height, and how loud it is
    uniform vec4 uLook;         // bend, shine, shadow, visible at rest
    uniform float uTint;
    out vec4 o;

    vec3 backdrop(vec2 p) {
      vec2 q = (p - uRes * vec2(0.5, 0.42)) / max(uRes.x, uRes.y);
      return mix(vec3(0.867, 0.855, 0.843), vec3(0.702, 0.686, 0.675), smoothstep(0.02, 0.62, length(q)));
    }
    vec4 person(vec2 p, float blur) {
      vec2 uv = (p - uBox.xy) / uBox.z;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
      return textureLod(uTex, uv, max(0.0, log2(float(textureSize(uTex, 0).x) / uBox.z)) + blur);   // set by hand: the bars break the automatic level
    }
    vec3 scene(vec2 p, float blur) { vec4 c = person(p, blur); return c.rgb + backdrop(p) * (1.0 - c.a); }

    // signed distance to the bar this pixel belongs to; q is the vector from its spine
    float rod(vec2 p, int i, out vec2 q, out float h) {
      if (i < 0 || i >= uCount) { q = vec2(1.0, 0.0); h = 0.0; return 1e4; }
      h = uBar[i].x;
      float cx = uBars.x + (float(i) + 0.5) * uBars.y, dy = p.y - uBars.w;
      q = vec2(p.x - cx, sign(dy) * max(abs(dy) - max(h - uBars.z, 0.0), 0.0));
      return length(q) - uBars.z;
    }
    float bar(vec2 p, out vec2 q, out float h) { return rod(p, int(floor((p.x - uBars.x) / uBars.y)), q, h); }
    float seen(int i) { return i < 0 || i >= uCount ? 0.0 : mix(uBar[i].y, 1.0, uLook.w); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
      float r = uBars.z, h, hs;
      vec2 q, qs;

      // the picture itself, with the bars' soft shadow on it
      vec4 base = person(p, 0.0);
      float lightless = 1.0;
      int me = int(floor((p.x - uBars.x) / uBars.y));
      for (int k = -1; k <= 1; k++) {
        float ds = rod(p - vec2(r * 0.12, r * 0.6), me + k, qs, hs);
        lightless *= 1.0 - 0.17 * uLook.z * seen(me + k) * smoothstep(r * 1.5, -r * 0.6, ds);
      }
      float sh = 1.0 - lightless;
      o = vec4(base.rgb * (1.0 - sh), base.a + sh * (1.0 - base.a));

      float d = bar(p, q, h);
      float in_ = smoothstep(0.8, -0.8, d) * seen(me);     // quiet bars fade into the picture
      if (in_ <= 0.0) return;

      // a rod of glass: magnifies a little along the spine, and squeezes the picture at the edge
      float t = clamp(1.0 + d / r, 0.0, 1.0);
      vec2 n = q / max(length(q), 1e-3);
      float s = uLook.x, k = smoothstep(0.0, 0.25, s);      // at no bend at all the glass is flat, with clean edges
      float bend = 1.0 - 0.28 * s - mix(0.12, 0.6 + 1.3 * s, k) * pow(t, 8.5 - 5.3 * s);
      vec2 spine = p - q;
      vec2 far = n * r * k * (0.35 + 0.8 * s) * pow(t, 14.0 - 9.0 * s);
      float blur = 3.0 * k * pow(t, 4.0);                       // squeezed there, so read it from a smaller copy
      vec3 c;
      c.r = scene(spine + q * (bend - 0.07 * k * t) - far * 1.10, blur).r;
      vec2 pg = spine + q * bend - far;
      float body = person(pg, blur).a;
      c.g = scene(pg, blur).g;
      c.b = scene(spine + q * (bend + 0.07 * k * t) - far * 0.90, blur).b;

      // light from the upper left
      vec2 L = normalize(vec2(-0.62, -0.78));
      float lit = max(dot(n, L), 0.0), away = max(dot(n, -L), 0.0);
      float shoulder = smoothstep(0.45, 0.95, t);
      // the louder a bar gets, the more blue there is in its glass; skin only takes a breath of it
      float loud = uTint * uBar[me].y * (1.0 - 0.8 * body);
      vec3 ink = vec3(0.106, 0.384, 0.933);
      c = mix(c, c * (0.35 + ink) * 0.86 + ink * 0.10, loud * (0.62 + 0.25 * shoulder));
      vec3 plain = c;
      c += 0.05 * (1.0 - t) + 0.07 * smoothstep(h, -h, p.y - uBars.w);
      c += shoulder * (0.42 * lit * lit + 0.16 * away * away);
      c *= 1.0 - 0.24 * shoulder * (1.0 - lit) * (1.0 - away * 0.5);
      float line = smoothstep(0.86, 0.97, t);
      c += line * (0.12 + 0.55 * lit * lit + 0.28 * away * away * away);
      // a long glint down the left of each bar
      float gl = exp(-pow((q.x / r + 0.52) / 0.11, 2.0)) * smoothstep(r * 0.4, 0.0, abs(q.y));
      c += gl * 0.16;
      c = max(plain + (c - plain) * uLook.y, 0.0);
      // where there is no person behind the glass, let the page through, so the name shows in it
      c = min(c, 1.0);
      vec3 b = backdrop(p);
      vec3 room = c / b;
      float through = min((1.0 - body) * (0.94 - 0.35 * loud), min(room.r, min(room.g, room.b)));
      o = mix(o, vec4(c - b * through, 1.0 - through), in_);
    }`;

  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;                                       // the plain photo stays in place

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uRes', 'uBox', 'uBars', 'uCount', 'uBar', 'uLook', 'uTint'].map(n => [n, gl.getUniformLocation(prog, n)]));

  let dpr = 1, W = 0, H = 0, count = 0, pitch = 0, radius = 0, left = 0, mid = 0, tall = 0, same = 0, most = 0, box = [0, 0, 0];
  const MOST = 96, heights = new Float32Array(MOST), speed = new Float32Array(MOST), level = new Float32Array(MOST), out = new Float32Array(MOST * 2);

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const r = hero.getBoundingClientRect(), f = photo.getBoundingClientRect();
    if (!r.width || !f.width) return;                    // a collapsed window has no size: keep the last one
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    box = [f.left - r.left, f.top - r.top, f.width];
    const css = getComputedStyle(hero);
    pitch = box[2] * 0.1 / look.bars;                     // the eyes are 0.1 either side of the middle, so each sits in a bar
    count = Math.min(MOST, Math.floor((W - pitch * 0.6) / pitch));
    if (look.even * look.long > 0.5) count = Math.min(MOST - 1, Math.ceil(W / pitch) + 1);   // bars this tall run off the sides too
    if (count % 2 === 0) count--;                         // one bar always stands on the centre line
    left = (W - count * pitch) / 2;
    radius = pitch * 0.455;                               // almost touching, like fluted glass
    mid = box[1] + box[2] * (parseFloat(css.getPropertyValue('--mid')) || 0.39);
    tall = parseFloat(css.getPropertyValue('--tall')) * H || H * 0.12;
    const full = look.long * look.even;
    same = box[2] * 0.345 * (1 - full) + (H / 2 + pitch) * full;   // half height of an even bar
    mid += (H / 2 - mid) * full;
    most = H - mid - 12 + (pitch * 2) * full;             // stay inside the slab, unless the bars run right through it
  }

  /* what the wave is doing: a voice (load, click), the pointer, or quiet breathing */
  let voice = 0, voiceTo = 0, clock = 0;
  const hand = { x: 0, on: 0, to: 0 };
  let shift = 0, shiftTo = 0;
  const say = (ms, level = 1) => { voiceTo = level; setTimeout(() => (voiceTo = 0), ms); wake(); };

  // half height a bar needs to hide the head at this point, falling away to beads past the ears
  function cover(x) {
    const u = Math.abs(x - W / 2) / box[2];
    const head = u < 0.3 ? 0.332 * Math.pow(1 - Math.pow(u / 0.3, 3), 0.45) : 0;
    const tail = u > 0.25 ? 0.19 * Math.exp(-Math.pow((u - 0.25) / 0.085, 2)) : 0;
    return Math.max(head, tail) * box[2] * (1 - look.even) + same * look.even;
  }

  function wants(i) {
    const x = left + (i + 0.5) * pitch, c = (x - W / 2) / W;
    const syllable = 0.5 + 0.5 * Math.sin(clock * 9.1 + Math.sin(clock * 3.7) * 2.0);
    const grain = Math.abs(Math.sin(i * 1.93 + clock * 5.3) * 0.62 + Math.sin(i * 0.71 - clock * 7.9) * 0.38);
    const speech = voice * (0.25 + 0.75 * syllable) * (0.22 + 0.78 * grain) * Math.exp(-c * c * 9);
    const breath = 0.16 * (0.5 + 0.5 * Math.sin(i * 0.55 - clock * 1.5)) * (0.5 + 0.5 * Math.sin(i * 0.23 + clock * 0.8));
    const d = (x - hand.x) / Math.max(120, W * 0.105);
    const ripple = 0.72 + 0.28 * Math.sin(i * 1.7 + clock * 4.0);
    const push = hand.on * Math.exp(-d * d) * ripple;
    const loud = Math.max(speech, push);
    const swell = cover(x), over = Math.min(1, swell / (box[2] * 0.2));
    const near = hand.on * Math.exp(-d * d) * (0.9 + 0.1 * Math.sin(i * 1.7 + clock * 2.2));
    level[i] = Math.min(1, Math.max(speech, near));
    const open = still ? 1 : Math.min(1, Math.max(0, (clock - 0.25 - Math.abs(c) * 1.6) * 3));   // it opens from the middle
    const grain2 = 0.5 + 0.5 * Math.sin(i * 2.4 + clock * 0.9);
    const bead = (tall - radius) * Math.min(1, loud + breath * (1 - look.even)) * (1 - 0.72 * over);
    return Math.min(most, radius * (1 - look.even) + bead + open * swell * (1 + look.uneven * grain2));
  }

  function draw() {
    for (let i = 0; i < count; i++) { out[i * 2] = heights[i] * dpr; out[i * 2 + 1] = level[i]; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform3f(U.uBox, (box[0] + shift) * dpr, box[1] * dpr, box[2] * dpr);
    gl.uniform4f(U.uBars, left * dpr, pitch * dpr, radius * dpr, mid * dpr);
    gl.uniform1i(U.uCount, count);
    gl.uniform2fv(U.uBar, out);
    gl.uniform4f(U.uLook, look.bend, look.shine, look.shadow, look.rest);
    gl.uniform1f(U.uTint, look.tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let raf = 0, last = 0, checked = 0, seen = true, ready = false;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.033); last = now; clock += dt;
    voice += (voiceTo - voice) * Math.min(1, dt * 6);
    hand.on += (hand.to - hand.on) * Math.min(1, dt * 7);
    shift += (shiftTo - shift) * Math.min(1, dt * 4);
    for (let i = 0; i < count; i++) {
      speed[i] += ((wants(i) - heights[i]) * 190 - speed[i] * 17) * dt;
      heights[i] = Math.max(radius, heights[i] + speed[i] * dt);
    }
    draw();
    if (now - checked > 1000) check();
    const quiet = look.rest === 0 && voice + voiceTo + hand.on + hand.to < 0.004 && Math.abs(shiftTo - shift) < 0.05;   // nothing to see: stop drawing
    raf = seen && !quiet && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (ready && !raf && !still && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const pose = () => { clock = 1.32; voice = 0.8; for (let i = 0; i < count; i++) heights[i] = wants(i); draw(); };

  /* Safari on iPhone can say the photo is decoded a moment before it can be used. Handing it over
     then draws a black square. So hand it over, look at what was really drawn, and try again if it is
     not the portrait. Until it is, the plain photo stays on the page. */
  let texture = null;
  function drawn(x, y) {                                 // the pixel at a point of the photo, from 0 to 1
    const p = new Uint8Array(4), px = v => Math.round(v * dpr);
    gl.readPixels(px(box[0] + box[2] * x), canvas.height - px(box[1] + box[2] * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
    return p;
  }
  function takePhoto() {
    while (gl.getError() && !gl.isContextLost());        // forget older errors
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (!gl.isTexture(texture)) texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
    if (gl.getError()) return false;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    layout(); heights.fill(radius); level.fill(0); draw();
    const face = drawn(0.487, 0.3), wall = drawn(0.14, 0.12);   // the forehead, and the empty corner beside the hair
    return !gl.getError() && face[3] > 250 && face[0] > 60 && wall[3] < 5;
  }
  let gaveUp = false;
  function start(tries) {
    gaveUp = false;
    if (gl.isContextLost()) return;
    if (!takePhoto()) { if (tries < 24) setTimeout(start, 60 + tries * 30, tries + 1); else gaveUp = true; return; }
    hero.classList.add('glass-on');
    ready = true;
    if (still) pose(); else wake();
  }
  /* Never leave the card without the person. Call this straight after draw(): if the portrait is not in
     the picture, begin again from the photo, and if that fails too, show the plain photo. */
  function check() {
    checked = performance.now();
    if (!ready || gl.isContextLost()) return;
    const face = drawn(0.487, 0.3);
    if (face[3] > 250 && face[0] > 60) return;           // neither see-through nor black
    shift = shiftTo = 0; speed.fill(0);
    ready = false;
    if (!takePhoto()) hero.classList.remove('glass-on');
    start(0);
  }
  addEventListener('resize', () => {
    if (ready) { layout(); still ? pose() : draw(); check(); }
    else if (gaveUp) start(0);
  });
  photo.decode().then(() => start(0)).catch(() => {});
  canvas.addEventListener('webglcontextlost', () => {    // phones take the graphics back from pages in the background
    ready = false; cancelAnimationFrame(raf); raf = 0; hero.classList.remove('glass-on');
  });

  // change the look while the page is open, e.g. heroLook({ bend: 0.5 })
  window.heroLook = next => {
    const was = count;
    Object.assign(look, next);
    if (ready) { layout(); if (count !== was) { for (let i = 0; i < count; i++) heights[i] = wants(i); speed.fill(0); } still ? pose() : draw(); wake(); }
    return { ...look };
  };

  if (still) { hero.classList.add('said-1', 'said-2'); return; }

  /* the opening: someone sighs, someone answers, and the wave speaks both lines */
  setTimeout(() => { hero.classList.add('said-1'); say(900, 0.7); }, 700);
  setTimeout(() => { hero.classList.add('said-2'); say(1300, 1); }, 2100);
  window.Type.ready.then(() => names.forEach(n => n.wave.swell()));

  const point = e => {
    const r = hero.getBoundingClientRect();
    if (!r.width || !W) return;                          // nothing to divide by while the window is collapsed
    hand.x = e.clientX - r.left; hand.to = 1;
    shiftTo = (0.5 - hand.x / W) * 18;                    // the head slides behind the glass
    for (const n of names) if (n.wave) n.wave.to(e.clientX);
    wake();
  };
  const leave = () => { hand.to = 0; shiftTo = 0; for (const n of names) if (n.wave) n.wave.swell(); };
  hero.addEventListener('pointermove', point);
  hero.addEventListener('pointerdown', e => { point(e); say(700, 1); });
  hero.addEventListener('pointerleave', leave);
  hero.addEventListener('pointerup', e => { if (e.pointerType === 'touch') setTimeout(leave, 700); });
  hero.addEventListener('pointercancel', leave);

  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) { wake(); names.forEach(n => n.wave && n.wave.swell()); }
    else names.forEach(n => n.wave && n.wave.rest());
  }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (ready && !document.hidden) { draw(); check(); } wake(); });
})();
