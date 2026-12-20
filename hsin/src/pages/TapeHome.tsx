import {
  useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties,
} from "react";
import { timelineProjects } from "./ProjectsPage";
import { CrystalTape } from "./CrystalTape";
import { TapeBand } from "./TapeBands";
import { TapeRibbon } from "./TapeRibbon";
import "../styles/tapeHome.css";

// The A-side owns the sequence. Only the copy printed on each band lives here.
const captions: Record<string, { line: string; medium: string }> = {
  isnap: { line: "截一块，贴在手边。", medium: "SNAP & PIN" },
  ipaste: { line: "刚才复制的那句，还在。", medium: "CLIPBOARD" },
  "penguin-todo": { line: "明天再拖，今天先勾一项。", medium: "TO-DO LIST" },
  "ai-ppt-lab": { line: "这道题，拖一拖就懂了。", medium: "EDUCATION" },
  heara: { line: "闭上眼，听卡伦堡的浪。", medium: "SOUND MAP" },
  baoda: { line: "这一拳，送给周一。", medium: "PIXEL PET" },
  "mainline-rush": { line: "先躲一炮，再还两炮。", medium: "SHOOTER" },
  "furry-miles": { line: "下个弯，抄近路还是看风景？", medium: "RACING GAME" },
  "home-anywhere": { line: "把沙发挪到中央公园旁。", medium: "3D INTERIOR" },
  "lingua-float": { line: "没听清？字幕替你留了一份。", medium: "LIVE CAPTIONS" },
  muldo: { line: "给任务找几个搭档。", medium: "TEAM AGENTS" },
};
const mix = timelineProjects.map(project => ({ project, ...captions[project.id] }));

const stops = ["HSIN", ...mix.map(cut => cut.project.title), "作品与笔记"];
const last = stops.length - 1;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const motionQuery = "(prefers-reduced-motion: reduce)";

// Project the four corners of each dot onto one curved sheet. Rasterise only
// on resize so scrolling translates the entire sheet without resampling its grid.
function paintGrid(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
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

// Native scrolling sets the playhead. Only explicit navigation animates it.
function useDeck() {
  const roll = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  const frame = useRef(0);
  const requestedY = useRef<number | null>(null);
  const selectedStop = useRef<number | null>(null);

  function cancel() {
    window.cancelAnimationFrame(frame.current);
    requestedY.current = null;
    selectedStop.current = null;
  }

  function limits() {
    const { top, height } = roll.current!.getBoundingClientRect();
    const step = Math.max(1, (height - stage.current!.offsetHeight) / last);
    return { start: window.scrollY + top, step, width: window.innerWidth, at: last * clamp(-top / (step * last)) };
  }

  function seek(to: number) {
    cancel();
    const { start, step, at } = limits();
    const target = Math.max(0, Math.min(last, to));
    selectedStop.current = target;
    const write = (value: number) => {
      requestedY.current = start + value * step;
      window.scrollTo({ top: requestedY.current, behavior: "instant" });
    };
    if (window.matchMedia(motionQuery).matches) {
      write(target);
      return;
    }
    const duration = Math.min(1150, 480 + Math.abs(target - at) * 200);
    const begin = performance.now();
    function tick(now: number) {
      const t = clamp((now - begin) / duration);
      write(at + (target - at) * smooth(t));
      if (t < 1) frame.current = window.requestAnimationFrame(tick);
    }
    frame.current = window.requestAnimationFrame(tick);
  }

  useLayoutEffect(() => {
    const media = window.matchMedia(motionQuery);
    let previous = limits();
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
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchmove", cancel, { passive: true });
    window.addEventListener("keydown", key);
    media.addEventListener("change", changeMotion);
    return () => {
      window.cancelAnimationFrame(frame.current);
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
      window.removeEventListener("keydown", key);
      media.removeEventListener("change", changeMotion);
    };
  }, []);

  return { roll, stage, position, reduced, active: Math.round(position), seek, cancel };
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d={down ? "M12 2v19m-8-8 8 8 8-8" : "M4 20 20 4M5 4h15v15"} />
    </svg>
  );
}

function Cassette({ deck, playing }: { deck: ReturnType<typeof useDeck>; playing: boolean }) {
  const exit = deck.reduced ? Number(deck.active > 0) : smooth(clamp((deck.position - 0.06) / 0.72));
  return (
    <div className="th-intro" aria-hidden={deck.active !== 0} style={{ "--exit": exit } as CSSProperties}>
      <h1 className="th-word" data-hsin-wordmark="">HSIN</h1>
      {exit < 1 && (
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
        <a href="#projects"><span>A</span><strong>WORKS</strong><span>全部 {mix.length} 件作品 <Arrow /></span></a>
        <a href="#notes"><span>B</span><strong>NOTES</strong><span>我的笔记 <Arrow /></span></a>
      </div>
    </div>
  );
}

export function TapeHome({ playing }: { playing: boolean }) {
  const deck = useDeck();
  const { position, active, reduced, seek } = deck;
  const progress = position / last;
  const cursor = reduced ? active : position;
  const fade = smooth(clamp(Math.min(cursor, last - cursor)));
  const step = Math.floor(cursor);
  const eased = step + smooth(cursor - step);

  return (
    <div className="th-roll" ref={deck.roll} style={{ "--last-stop": last } as CSSProperties}>
      <div className="th-stage" ref={deck.stage} data-stop={active}
        onFocus={event => { if (event.target.closest("a")) deck.cancel(); }}>
        <PaperGrid progress={progress} />
        <Cassette deck={deck} playing={playing} />
        <div className="th-ribbon" aria-hidden="true" style={{ opacity: 1 - fade * .58 }}>
          <TapeRibbon progress={cursor / last} />
        </div>
        <div className="th-stack" style={{ opacity: fade }}>
          {mix.map((cut, i) => Math.abs(cursor - i - 1) < 1.45 && fade > 0 && (
            <TapeBand key={cut.project.id} project={cut.project} medium={cut.medium} line={cut.line}
              number={i + 1} count={mix.length} offset={i + 1 - eased} angle={(cursor - i - 1) * .68}
              current={active === i + 1} />
          ))}
        </div>
        {cursor > last - 1 && <Outro offset={last - eased} current={active === last} />}

        <nav className="th-ruler" aria-label="磁带进度">
          {stops.map((name, i) => (
            <button key={name} type="button" style={{ top: (i / last * 100) + "%" }}
              aria-label={name} title={name} aria-current={active === i ? "step" : undefined}
              onClick={() => seek(i)} />
          ))}
          <span aria-hidden="true" style={{ top: (progress * 100) + "%" }}>{Math.round(progress * 100)}%</span>
        </nav>
        {active === last
          ? <a className="th-next" href="#contact">联系我 <Arrow /></a>
          : <button className="th-next" type="button" onClick={() => seek(active + 1)} aria-label={"下一段 " + stops[active + 1]}>
              SCROLL <Arrow down />
            </button>}
      </div>
    </div>
  );
}
