import {
  useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties,
} from "react";
import { timelineProjects } from "./ProjectsPage";
import { CrystalTape } from "./CrystalTape";
import { Stamp } from "./TapeCaseMedia";
import { captions, WorldStage } from "./worlds/WorldStage";
import { TapeRibbon } from "./TapeRibbon";
import "../styles/tapeHome.css";

const stops = ["HSIN", ...timelineProjects.map(project => project.title), "作品与笔记"];
const last = stops.length - 1;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const motionQuery = "(prefers-reduced-motion: reduce)";

// Project the four corners of each dot onto one curved sheet. Rasterise only
// on resize so scrolling translates the entire sheet without resampling its grid.
function paintGrid(canvas: HTMLCanvasElement) {
  let ctx: CanvasRenderingContext2D | null;
  try { ctx = canvas.getContext("2d"); } catch { return; }
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!ctx || !w || !h) return;
  const scale = Math.min(2, Math.sqrt(6_000_000 / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = "white";

  const pitch = Math.max(5.6, Math.min(7.5, w / 210), w / 280, h / 180);
  const r = pitch * .215;
  const bend = Math.min(w, h) * .5;
  const corner = (x: number, y: number, first = false) => {
    const u = 2 * x / w;
    const v = 2 * y / h;
    const px = x * (1 + .045 * u * u) + bend * v * v * (.13 * u + .045);
    const py = y * (1 + .04 * v * v) + bend * u * u * (.14 * v - .06);
    if (first) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  };
  const rows = Math.ceil(h / (2 * pitch));
  const cols = Math.ceil(w / (2 * pitch));
  for (let row = -rows; row <= rows; row++) {
    ctx.beginPath();
    for (let col = -cols; col <= cols; col++) {
      const x = col * pitch;
      const y = row * pitch;
      corner(x - r, y - r, true);
      corner(x + r, y - r);
      corner(x + r, y + r);
      corner(x - r, y + r);
      ctx.closePath();
    }
    ctx.fill();
  }
}

export function PaperGrid({ progress = 0 }: { progress?: number }) {
  const surface = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = surface.current!;
    const paint = () => paintGrid(canvas);
    if (typeof ResizeObserver === "undefined") {
      paint();
      window.addEventListener("resize", paint);
      return () => window.removeEventListener("resize", paint);
    }
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas className="studio-grid" ref={surface} aria-hidden="true"
    style={{ "--grid-progress": progress } as CSSProperties} />;
}

// Native scrolling owns the playhead until it rests inside a transition.
function useDeck(hash: string, stop: number) {
  const roll = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(stop);
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  const frame = useRef(0);
  const settleTimer = useRef(0);
  const requestedY = useRef<number | null>(null);
  const selectedStop = useRef<number | null>(null);
  const landing = useRef<number | null>(null);

  function cancel() {
    window.clearTimeout(settleTimer.current);
    window.cancelAnimationFrame(frame.current);
    requestedY.current = null;
    selectedStop.current = null;
    landing.current = null;
  }

  function limits() {
    const { top, height } = roll.current!.getBoundingClientRect();
    const step = Math.max(1, (height - stage.current!.offsetHeight) / last);
    return { start: window.scrollY + top, step, width: window.innerWidth, at: last * clamp(-top / (step * last)) };
  }

  function seek(to: number, settling = false) {
    cancel();
    const { start, step, at } = limits();
    const target = Math.max(0, Math.min(last, to));
    selectedStop.current = target;
    if (settling) landing.current = target;
    const write = (value: number) => {
      requestedY.current = start + value * step;
      window.scrollTo({ top: requestedY.current, behavior: "instant" });
    };
    if (window.matchMedia(motionQuery).matches) {
      write(target);
      return;
    }
    const duration = settling ? 230 + 610 * Math.abs(target - at) : Math.min(1440, 740 + Math.abs(target - at) * 280);
    const begin = performance.now();
    function tick(now: number) {
      const t = clamp((now - begin) / duration);
      write(at + (target - at) * (.62 * t + .38 * smooth(t)));
      if (t < 1) frame.current = window.requestAnimationFrame(tick);
      else landing.current = null;
    }
    frame.current = window.requestAnimationFrame(tick);
  }

  useLayoutEffect(() => {
    const media = window.matchMedia(motionQuery);
    cancel();
    let previous = limits();
    if (stop && !history.state?.tapePosition) {
      window.scrollTo({ top: previous.start + previous.step * stop, behavior: "instant" });
    }
    // Ignore the parent route's layout-time restoration, including fractional stops.
    let restoring = true;
    const ready = window.requestAnimationFrame(() => { restoring = false; });
    let pressed = false;
    let touching = false;
    let movedWhileHeld = false;
    let anchor = previous.at;
    let lastInput = -Infinity;
    function wheel(event: WheelEvent) {
      if (!event.deltaY || event.ctrlKey) return;
      if (landing.current !== null) anchor = previous.at;
      cancel();
    }
    function settle() {
      window.clearTimeout(settleTimer.current);
      if (restoring || media.matches || selectedStop.current !== null) return;
      movedWhileHeld = pressed || touching;
      if (movedWhileHeld) return;
      const { at } = previous;
      const nearest = Math.round(at);
      const delta = at - anchor;
      let destination = nearest;
      // A short deliberate flick from rest can complete one full cut.
      // After passing a stop, always favour the closest assembled object.
      if (Math.abs(anchor - nearest) <= .13 && Math.abs(delta) >= .105 && Math.abs(at-nearest) >= .105) {
        destination += Math.sign(delta);
      }
      if (Math.abs(at - destination) <= .13) return;
      settleTimer.current = window.setTimeout(() => {
        if (!document.hidden && !media.matches && selectedStop.current === null &&
          Math.abs(limits().at - at) < .001) seek(destination, true);
      }, 260);
    }
    function pointer(event: PointerEvent) {
      // Touch scrolling emits pointercancel long before the finger lifts.
      if (event.pointerType === "touch" || !event.isPrimary) return;
      pressed = event.type === "pointerdown";
      if (pressed) cancel();
      else if (movedWhileHeld) settle();
    }
    function touch(event: TouchEvent) {
      touching = event.touches.length > 0;
      if (touching) { anchor = limits().at; cancel(); }
      else if (movedWhileHeld) settle();
    }
    const read = () => {
      const before = previous;
      const next = limits();
      previous = next;
      // A resize during a ruler jump should land on the chosen tick, even
      // if the last rendered frame was halfway through the previous cut.
      if (Math.abs(before.step - next.step) > 1 || (before.width !== next.width && selectedStop.current !== null)) {
        next.at = selectedStop.current ?? before.at;
        cancel();
        window.scrollTo({ top: next.start + next.at * next.step, behavior: "instant" });
      } else if (requestedY.current !== null && Math.abs(requestedY.current - window.scrollY) > 2) {
        cancel();
      }
      setPosition(next.at);
    };
    const scroll = () => {
      // Measure the last presented stop, not scrollY in the wheel handler.
      // The compositor may have scrolled before the main thread sees a wheel.
      const now = performance.now();
      if (now - lastInput > 255 && !touching && !pressed) anchor = previous.at;
      lastInput = now;
      read();
      settle();
    };
    const changeMotion = () => {
      cancel();
      setReduced(media.matches);
    };
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const target = event.target;
      const inside = target instanceof Node && (stage.current?.contains(target) || target.contains(stage.current));
      if (!inside) return;
      if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) {
        event.preventDefault();
        if (event.repeat) return;
        const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
        seek(Math.round(limits().at) + (forward ? 1 : -1));
      } else if (["Escape", "PageDown", "PageUp", "Home", "End"].includes(event.key) ||
        (event.key === " " && target.contains(stage.current))) {
        cancel();
      }
    }
    read();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointerdown", pointer, { passive: true });
    window.addEventListener("pointerup", pointer, { passive: true });
    window.addEventListener("pointercancel", pointer, { passive: true });
    window.addEventListener("touchstart", touch, { passive: true });
    window.addEventListener("touchend", touch, { passive: true });
    window.addEventListener("touchcancel", touch, { passive: true });
    window.addEventListener("resize", read);
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchmove", cancel, { passive: true });
    window.addEventListener("keydown", key);
    media.addEventListener("change", changeMotion);
    return () => {
      cancel();
      window.cancelAnimationFrame(ready);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointerdown", pointer);
      window.removeEventListener("pointerup", pointer);
      window.removeEventListener("pointercancel", pointer);
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchend", touch);
      window.removeEventListener("touchcancel", touch);
      window.removeEventListener("resize", read);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchmove", cancel);
      window.removeEventListener("keydown", key);
      media.removeEventListener("change", changeMotion);
    };
  }, [hash, stop]);

  return { roll, stage, position, reduced, active: Math.round(position), seek, cancel };
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d={down ? "M12 2v19m-8-8 8 8 8-8" : "M4 20 20 4M5 4h15v15"} />
    </svg>
  );
}

function RulerLabel({ index }: { index: number }) {
  const project = timelineProjects[index - 1];
  const title = project ? captions[project.id].name : index === 0 ? "HSIN" : "A / B";
  const [first, second] = stops[index].split(" / ");
  const label = index === 0 ? "首页" : /\p{Script=Han}/u.test(first) ? first : second;
  return (
    <span className="th-tip" aria-hidden="true">
      <span className="th-code">{project ? String(index).padStart(2, "0") : index === 0 ? "IN" : "OUT"}</span>
      {project && <Stamp id={project.id} />}
      <span className="th-tip-title">{title}<span>{label}</span></span>
    </span>
  );
}

function Cassette({ deck, playing }: { deck: ReturnType<typeof useDeck>; playing: boolean }) {
  const exit = deck.reduced ? Number(deck.active > 0) : smooth(clamp((deck.position - 0.06) / 0.72));
  return (
    <div className="th-intro" aria-hidden={deck.active !== 0} style={{ "--exit": exit } as CSSProperties}>
      <h1 className="th-word" data-hsin-wordmark="">HSIN</h1>
      {deck.position < .94 && (
        <div className="th-object" aria-hidden="true">
          <CrystalTape running={playing} />
        </div>
      )}
    </div>
  );
}

function Outro({ offset, current }: { offset: number; current: boolean }) {
  return (
    <div className="th-scene" style={{ "--offset": offset } as CSSProperties} inert={!current}>
      <div className="th-outro">
        <a href="#projects"><span>A</span><strong>WORKS</strong><span>全部 {timelineProjects.length} 件作品 <Arrow /></span></a>
        <a href="#notes"><span>B</span><strong>NOTES</strong><span>我的笔记 <Arrow /></span></a>
      </div>
    </div>
  );
}

export function TapeHome({ playing, hash, stop }: { playing: boolean; hash: string; stop: number }) {
  const deck = useDeck(hash, stop);
  const { position, active, reduced, seek } = deck;
  const progress = position / last;
  const cursor = reduced ? active : position;

  const step = Math.floor(cursor);
  const eased = step + smooth(cursor - step);

  return (
    <div className="th-roll" ref={deck.roll} style={{ "--last-stop": last } as CSSProperties}>
      <div className="th-stage" ref={deck.stage} data-stop={active}
        onFocus={event => { if (event.target.closest("a")) deck.cancel(); }}>
        <PaperGrid progress={progress} />
        <Cassette deck={deck} playing={playing} />
        <div className="th-ribbon" aria-hidden="true">
          <TapeRibbon progress={cursor / last} />
        </div>
        {timelineProjects.map((project, index) => {
          const distance = cursor - (index + 1);
          return Math.abs(distance) < .94 && (
            <WorldStage key={project.id} project={project} progress={distance} active={active === index + 1}
              index={index} count={timelineProjects.length} reduced={reduced} playing={playing} />
          );
        })}
        {cursor > last - 1 && <Outro offset={last - eased} current={active === last} />}

        <nav className="th-ruler" aria-label="磁带进度">
          {stops.map((name, i) => (
            <button key={name} type="button" style={{ top: (i / last * 100) + "%" }}
              aria-label={name} aria-current={active === i ? "step" : undefined}
              onClick={() => seek(i)}><RulerLabel index={i} /></button>
          ))}
          <span aria-hidden="true" style={{ top: (progress * 100) + "%" }}>{Math.round(progress * 100)}%</span>
        </nav>
        {active === last
          ? <a className="th-next" href="#contact">联系我 <Arrow /></a>
          : <button className="th-next" type="button" onClick={() => seek(active + 1)} aria-label={"下一段 " + stops[active + 1]}>
              SCROLL <span className="th-drop" aria-hidden="true"><Arrow down /><Arrow down /></span>
            </button>}
      </div>
    </div>
  );
}
