/* A tiny player for the consent prototype.
   The screens are HTML with {{ holes }}, <sc-if> and <sc-for>. The logic is one class with state.
   When the state changes, only the parts of the page that differ are updated. */
(() => {
  const SVG = 'http://www.w3.org/2000/svg', HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const get = (path, scope) => {
    if (path === 'true') return true; if (path === 'false') return false; if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    let v = scope; for (const k of path.split('.')) { if (v == null) return undefined; v = v[k]; }
    return v;
  };
  /* read the template once, so each update only fills the holes */
  const prep = s => {
    const parts = []; let last = 0;
    s.replace(HOLE, (m, path, at) => { if (at > last) parts.push(s.slice(last, at)); parts.push({ path }); last = at + m.length; return m; });
    if (last < s.length) parts.push(s.slice(last));
    return parts.every(p => typeof p === 'string') ? s : parts;
  };
  const fill = (p, scope) => typeof p === 'string' ? p
    : p.length === 1 ? get(p[0].path, scope)
    : p.map(x => typeof x === 'string' ? x : (v => v == null || v === false ? '' : v)(get(x.path, scope))).join('');
  const read = n => {
    if (n.nodeType === 3) { const t = prep(n.data); return { text: t, still: typeof t === 'string', node: n }; }
    if (n.nodeType !== 1) return null;
    const tag = n.localName, kids = [...n.childNodes].map(read).filter(Boolean), attrs = [], on = [];
    for (const a of n.attributes) {
      if (a.name.startsWith('hint-')) continue;
      const v = prep(a.value);
      if (/^on[a-z]/.test(a.name)) on.push([a.name === 'onchange' ? 'input' : a.name.slice(2), v]); else attrs.push([a.name, v]);
    }
    const flow = tag === 'sc-if' || tag === 'sc-for';
    return { tag, svg: n.namespaceURI === SVG, kids, attrs, on, flow, node: n, as: n.getAttribute('as'), still: !flow && !on.length && attrs.every(a => typeof a[1] === 'string') && kids.every(k => k.still) };
  };
  const expand = (kids, scope, key, out) => {
    kids.forEach((t, i) => {
      const k = key + i;
      if (t.still) out.push({ k, t });
      else if (t.text !== undefined) { const v = fill(t.text, scope); out.push({ k, t, s: v == null || v === false || v === true ? '' : String(v) }); }
      else if (t.tag === 'sc-if') { if (fill(t.attrs.find(a => a[0] === 'value')[1], scope)) expand(t.kids, scope, k + '.', out); }
      else if (t.tag === 'sc-for') (fill(t.attrs.find(a => a[0] === 'list')[1], scope) || []).forEach((item, n) => expand(t.kids, Object.assign(Object.create(scope), { [t.as]: item, $index: n }), k + '.' + n + '.', out));
      else { const v = { k, t, a: t.attrs.map(([n, p]) => [n, fill(p, scope)]), h: t.on.map(([n, p]) => [n, fill(p, scope)]), c: [] }; expand(t.kids, scope, '', v.c); out.push(v); }
    });
    return out;
  };
  const set = (el, n, v) => {
    if (n === 'value' && 'value' in el) { if (el.value !== String(v ?? '')) el.value = v ?? ''; return; }
    if (v == null || v === false) el.removeAttribute(n);
    else { const s = v === true ? '' : String(v); if (el.getAttribute(n) !== s) el.setAttribute(n, s); }
  };
  const make = v => {
    if (v.t.still) return v.el = document.importNode(v.t.node, true);
    if (v.s !== undefined) return v.el = document.createTextNode(v.s);
    const el = v.el = v.t.svg ? document.createElementNS(SVG, v.t.tag) : document.createElement(v.t.tag);
    el._on = {};
    for (const [n, f] of v.h) { el._on[n] = f; el.addEventListener(n, e => el._on[n] && el._on[n](e)); }
    v.a.forEach(([n, x]) => set(el, n, x));
    v.c.forEach(c => el.append(make(c)));
    return el;
  };
  const patch = (el, was, now) => {
    const old = new Map(was.map(v => [v.k, v])), keep = new Set();
    for (const v of now) {
      const o = old.get(v.k);
      if (o && o.t === v.t) {
        keep.add(o); v.el = o.el;
        if (v.s !== undefined) { if (v.s !== o.s) v.el.data = v.s; }
        else if (!v.t.still) { v.h.forEach(([n, f]) => { v.el._on[n] = f; }); v.a.forEach(([n, x], i) => { if (x !== o.a[i][1] || n === 'value') set(v.el, n, x); }); patch(v.el, o.c, v.c); }
      }
    }
    for (const o of was) if (!keep.has(o)) o.el.remove();
    let at = el.firstChild;
    for (const v of now) { if (!v.el) make(v); if (v.el === at) at = at.nextSibling; else el.insertBefore(v.el, at); }
  };

  window.DCLogic = class {
    constructor(props) { this.props = props || {}; this.state = {}; this._next = []; }
    setState(p) { this._next.push(p); if (this._next.length === 1) queueMicrotask(() => this._flush()); }
    forceUpdate() { this.setState({}); }
    _flush() { let s = this.state; for (const p of this._next.splice(0)) s = Object.assign({}, s, typeof p === 'function' ? p(s, this.props) : p); this.state = s; this._draw(); }
    _draw() { const now = expand(this._t, this.renderVals(), '', []); patch(this._root, this._was || [], now); this._was = now; if (this.onDraw) this.onDraw(); }
  };
  window.play = (Logic, template, root) => {
    const app = new Logic({}); app._t = [...template.content.childNodes].map(read).filter(Boolean); app._root = root;
    app._draw(); if (app.componentDidMount) app.componentDidMount();
    return app;
  };
})();
