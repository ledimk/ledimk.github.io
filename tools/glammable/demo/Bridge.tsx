// Connects the app to the portfolio page: the steps beside the phone open a screen, and follow the visitor's taps.
import { router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { api } from "@/api";
import { useApp } from "@/state/AppStore";
import { firstSlot } from "./slots";

const step = (path: string) =>
  path === "/" ? "find" : path.startsWith("/master/") ? "look" : path === "/book" ? "time"
    : path === "/summary" || path === "/sign-in" ? "confirm" : path.startsWith("/confirmation/") || path.startsWith("/booking") ? "manage" : "";

export function Bridge() {
  const app = useApp();
  const path = usePathname();
  const now = useRef(app);
  now.current = app;

  useEffect(() => { if (parent !== window) parent.postMessage({ screen: step(path) }, location.origin); }, [path]);

  useEffect(() => {
    const soon = async () => (await firstSlot("lena", 60)).toISOString();
    (window as any).openScreen = async (id: string) => {
      for (let i = 0; i < 40 && now.current.mastersStatus !== "ready"; i++) await new Promise((r) => setTimeout(r, 50));
      const { setDraft, refreshBookings } = now.current;
      if (id === "manage") {
        const user = (await api.getUser()) ?? (await api.verifyCode("emma@example.com", "12345678"));
        const mine = user && (await api.listMyBookings()).some((b) => b.status === "upcoming");
        if (!mine) await api.createBooking({ masterId: "lena", serviceId: "l1", startsAt: new Date(await soon()), note: "" });
        await refreshBookings();
      }
      const draft = { masterId: "lena", serviceId: "l1" };
      setDraft(id === "confirm" ? { ...draft, startsAt: await soon() } : id === "time" ? draft : null);
      if (router.canDismiss()) router.dismissAll();
      router.navigate(id === "manage" ? "/bookings" : "/");
      if (id === "look" || id === "time" || id === "confirm") router.push("/master/lena");
      if (id === "time" || id === "confirm") router.push("/book");
      if (id === "confirm") router.push("/summary");
    };
  }, []);
  return null;
}
