// The browser version of the map: one picture of London that you can drag and zoom, with live pins on top.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Master } from "@/domain/types";
import type { MastersMapProps } from "./MastersMap";

const PIC = { src: "/play/glammable/london.webp", w: 1300, h: 1700, lat: 51.501, lng: -0.1368 };
const WORLD = 512 * 2 ** 12;
const mercY = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
const at = (lat: number, lng: number) => ({ x: ((lng - PIC.lng) / 360) * WORLD + PIC.w / 2, y: (mercY(lat) - mercY(PIC.lat)) * WORLD + PIC.h / 2 });
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
const TOP = 120; // search bar and filters

type View = { x: number; y: number; z: number; glide: boolean };

export function MastersMap({ masters, center, recenterKey, showUser, selectedId, onSelect, bottomInset }: MastersMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ ...at(center.lat, center.lng), z: 1, glide: false });
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const me = at(center.lat, center.lng);

  // The middle of the part of the map you can see, between the search bar and the card.
  const mid = { x: size.w / 2, y: (TOP + size.h - bottomInset) / 2 };
  const keep = (v: View): View => {
    const z = clamp(v.z, 0.6, 2.4);
    return { ...v, z, x: clamp(v.x, mid.x / z, PIC.w - (size.w - mid.x) / z), y: clamp(v.y, mid.y / z, PIC.h - (size.h - mid.y) / z) };
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    // Zoom with a trackpad pinch or Ctrl and the wheel. A plain scroll stays with the page.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setView((v) => ({ ...v, z: clamp(v.z * Math.exp(-e.deltaY / 120), 0.6, 2.4), glide: false }));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { watch.disconnect(); el.removeEventListener("wheel", wheel); };
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setView({ ...at(center.lat, center.lng), z: 1.25, glide: true });
  }, [center.lat, center.lng, recenterKey]);

  useEffect(() => {
    const m = masters.find((x) => x.id === selectedId);
    if (m) setView((v) => ({ ...v, ...at(m.lat, m.lng), glide: true }));
  }, [selectedId, masters]);

  const down = (e: PointerEvent) => { touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.current.size === 1) moved.current = false; };
  const move = (e: PointerEvent) => {
    const was = touches.current.get(e.pointerId);
    if (!was) return;
    const dx = e.clientX - was.x, dy = e.clientY - was.y;
    if (!moved.current && Math.hypot(dx, dy) < 4) return;
    if (!moved.current) { moved.current = true; box.current?.setPointerCapture(e.pointerId); }
    const other = [...touches.current].find(([id]) => id !== e.pointerId)?.[1];
    const pinch = other ? Math.hypot(e.clientX - other.x, e.clientY - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y)) : 1;
    const share = other ? 2 : 1;
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setView((v) => keep({ x: v.x - dx / share / v.z, y: v.y - dy / share / v.z, z: v.z * pinch, glide: false }));
  };
  const up = (e: PointerEvent) => { touches.current.delete(e.pointerId); };

  const v = size.w ? keep(view) : view;
  const inPage = typeof window !== "undefined" && window.parent !== window;

  return (
    <div
      ref={box}
      className="map"
      style={{ touchAction: inPage ? "pan-y" : "none" }} // inside the page, an up or down swipe still scrolls the page
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClick={() => { if (!moved.current) onSelect(null); }}
      onDoubleClick={() => setView((x) => ({ ...x, z: clamp(x.z * 1.5, 0.6, 2.4), glide: true }))}
    >
      {size.w > 0 && (
        <div className={v.glide ? "map__in glide" : "map__in"} style={{ width: PIC.w, height: PIC.h, transform: `translate(${mid.x - v.x * v.z}px, ${mid.y - v.y * v.z}px) scale(${v.z})`, "--back": 1 / v.z } as CSSProperties}>
          <img src={PIC.src} width={PIC.w} height={PIC.h} alt="" draggable={false} />
          {showUser && <span className="me" style={{ left: me.x, top: me.y }} />}
          {masters.map((m, i) => <Pin key={m.id} master={m} index={i} active={m.id === selectedId} onPress={() => { if (!moved.current) onSelect(m.id); }} />)}
        </div>
      )}
      <span className="map__by" style={{ bottom: bottomInset - 14 }}>© OpenFreeMap © OpenMapTiles © OpenStreetMap contributors</span>
    </div>
  );
}

function Pin({ master, index, active, onPress }: { master: Master; index: number; active: boolean; onPress: () => void }) {
  const p = at(master.lat, master.lng);
  return (
    <button type="button" className={active ? "pin pin--on" : "pin"} style={{ left: p.x, top: p.y }} aria-label={`${master.name}, rated ${master.rating}`} aria-pressed={active}
      onClick={(e) => { e.stopPropagation(); onPress(); }}>
      {active ? <span className="pin__card"><img src={master.avatarUrl} alt="" />★ {master.rating.toFixed(1)}</span> : <span className="pin__dot" style={{ animationDelay: `${index * 40}ms` }} />}
    </button>
  );
}
