// Only this document's first home render has a cover. Returning from a case
// or mounting a second time in StrictMode must not replay its milestones.
export function signalOpening(step: "mounted" | "frame") {
  document.getElementById("hsin-opening")?.dispatchEvent(new Event(step));
}

export function startOpening() {
  const cover = document.getElementById("hsin-opening");
  if (!cover) return;

  const meter = cover.querySelector<SVGCircleElement>(".op-meter")!;
  const counter = cover.querySelector<HTMLElement>(".op-progress")!;
  const digits = counter.querySelector("span")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let returning = false;
  try {
    returning = sessionStorage.getItem("hsin:opening") === "seen";
    sessionStorage.setItem("hsin:opening", "seen");
  } catch { /* Storage is optional. */ }
  cover.toggleAttribute("data-short", returning);
  const finish = () => cover.dispatchEvent(new Event("finish"));

  // Only interpolate up to completed work. Sleep between milestones on
  // slow connections, and never wait on galleries, audio or all web fonts.
  let target = 0;
  let progress = 0;
  let last = 0;
  let raf = 0;
  function advance(points: number) {
    if (!cover?.isConnected) return;
    target += points;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(paint);
    }
  }
  function paint(now: number) {
    raf = 0;
    if (!cover?.isConnected) return;
    const elapsed = Math.max(0, now - last);
    last = now;
    progress = reduced.matches ? target : Math.min(target, progress + elapsed / (returning ? 1.5 : 11.5));
    const value = String(Math.floor(progress));
    digits.textContent = value;
    counter.setAttribute("aria-valuenow", value);
    meter.style.strokeDashoffset = String(100 - progress);
    if (progress < target) raf = requestAnimationFrame(paint);
    if (progress < 100) return;

    if (reduced.matches) return finish();
    const safety = window.setTimeout(finish, returning ? 250 : 850);
    cover.addEventListener("animationend", event => {
      if (event.target !== cover) return;
      clearTimeout(safety);
      finish();
    });
    cover.setAttribute("data-open", "");
  }

  advance(16); // The HTML, critical CSS and entry module are available.
  const font = document.fonts?.load('16px "HSIN Counter"', "0123456789%");
  const fallback = new Promise<void>(resolve => setTimeout(resolve, returning ? 200 : 900));
  void Promise.race([font, fallback]).then(() => advance(18), () => advance(18));

  cover.addEventListener("mounted", () => {
    if (reduced.matches || cover.hasAttribute("data-skip")) return finish();
    advance(20);
    // The inline SVG is already mounted. Give WebGL a bounded head start.
    const still = window.setTimeout(() => signalOpening("frame"), returning ? 180 : 950);
    cover.addEventListener("frame", () => {
      clearTimeout(still);
      advance(26);
    }, { once: true });
  }, { once: true });
  return () => advance(20);
}
