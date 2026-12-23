import { useEffect, useRef } from "react";
import "../styles/caseCursor.css";

// A single lens outside the rotating cards keeps the backdrop in screen space.
export function CaseCursor() {
  const lens = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = lens.current!;
    const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let current: Element | null = null;
    function hide() {
      current?.removeAttribute("data-lens");
      current = null;
      node.removeAttribute("data-visible");
    }
    function follow(event: PointerEvent) {
      const link = event.target instanceof Element && event.pointerType === "mouse" && enabled.matches
        ? event.target.closest(".ws-model, .ws-still, .tw-card") : null;
      if (link !== current) {
        hide();
        current = link;
        current?.setAttribute("data-lens", "");
      }
      if (!current) return;
      node.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
      node.setAttribute("data-visible", "");
    }
    function leave(event: PointerEvent) {
      if (!(event.relatedTarget instanceof Node && current?.contains(event.relatedTarget))) hide();
    }
    document.addEventListener("pointerover", follow);
    document.addEventListener("pointermove", follow, { passive: true });
    document.addEventListener("pointerout", leave);
    document.addEventListener("pointercancel", hide);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", hide);
    enabled.addEventListener("change", hide);
    return () => {
      hide();
      document.removeEventListener("pointerover", follow);
      document.removeEventListener("pointermove", follow);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("pointercancel", hide);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", hide);
      enabled.removeEventListener("change", hide);
    };
  }, []);
  return <div className="case-cursor" ref={lens} aria-hidden="true"><span>VIEW<br />CASE</span></div>;
}
