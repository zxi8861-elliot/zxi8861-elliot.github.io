import {
  useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type PointerEvent,
} from "react";
import { timelineProjects } from "./ProjectsPage";
import { CrystalTape } from "./CrystalTape";
import { TapeBand } from "./TapeBands";
import { TapeRibbon } from "./TapeRibbon";
import "../styles/tapeHome.css";

type HomeProps = { playing: boolean; onPlay: () => void; onPause: () => void };
type Transport = "idle" | "play" | "wind";

// The A-side owns the sequence. Only the copy printed on each band lives here.
const captions: Record<string, { line: string; medium: string }> = {
  "meeting-workflow": { line: "散会了，好点子别散。", medium: "MEETING AI" },
  avora: { line: "写一首歌，做自己 MV 的主角。", medium: "MUSIC VIDEO" },
  "ai-speed": { line: "让商品自己来段说唱。", medium: "VIDEO AI" },
  "ai-design": { line: "说个画面，挑张海报。", medium: "IMAGE AI" },
  "ai-ppt": { line: "丢进一份文档，翻出一场演讲。", medium: "SLIDE DESIGN" },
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

// The document is the playhead, including during playback. No wheel or
// touch interception, scroll locks, hash changes or mount-time scroll writes.
function useDeck({ playing, onPlay, onPause }: HomeProps) {
  const roll = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [transport, setTransport] = useState<Transport>("idle");
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  const frame = useRef(0);
  const dwell = useRef(0);
  const hold = useRef(0);
  const requestedY = useRef<number | null>(null);
  const selectedStop = useRef<number | null>(null);
  const winding = useRef(false);
  const consumed = useRef(false);

  function cancel() {
    window.cancelAnimationFrame(frame.current);
    window.clearTimeout(hold.current);
    window.clearTimeout(dwell.current);
    requestedY.current = null;
    selectedStop.current = null;
    winding.current = false;
    setTransport("idle");
  }

  function limits() {
    const { top, height } = roll.current!.getBoundingClientRect();
    const step = Math.max(1, (height - stage.current!.offsetHeight) / last);
    return { start: window.scrollY + top, step, width: window.innerWidth, at: last * clamp(-top / (step * last)) };
  }

  // The motor waits for the leader, and rests on the individual covers.
  // Pulling the page by hand always disengages it.
  function seek(to: number, mode: Transport = "idle") {
    cancel();
    const { start, step, at } = limits();
    const target = Math.max(0, Math.min(last, to));
    if (mode === "idle") selectedStop.current = target;
    const write = (value: number) => {
      requestedY.current = start + value * step;
      window.scrollTo({ top: requestedY.current, behavior: "instant" });
    };
    if (window.matchMedia(motionQuery).matches) {
      write(target);
      return;
    }
    const scanning = mode === "wind";
    winding.current = scanning;
    setTransport(mode);
    const travel = Math.abs(target - at);
    const duration = scanning ? 430 * travel : mode === "play" ? 1050 : Math.min(1150, 480 + travel * 200);
    const begin = performance.now() + (mode === "play" && at < 0.1 ? 450 : 0);
    function tick(now: number) {
      const t = duration ? clamp((now - begin) / duration) : 1;
      if (now >= begin) {
        write(at + (target - at) * (scanning ? t : smooth(t)));
      }
      if (t < 1) {
        frame.current = window.requestAnimationFrame(tick);
      } else if (mode === "play" && target < last) {
        // Keep the player interruptible without a render loop while reading.
        dwell.current = window.setTimeout(() => seek(target + 1, "play"), 3600);
      } else {
        setTransport("idle");
      }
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
    const blur = () => {
      if (selectedStop.current === null) cancel();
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
    window.addEventListener("blur", blur);
    media.addEventListener("change", changeMotion);
    return () => {
      window.cancelAnimationFrame(frame.current);
      window.clearTimeout(hold.current);
      window.clearTimeout(dwell.current);
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", blur);
      media.removeEventListener("change", changeMotion);
    };
  }, []);

  const active = Math.round(position);
  const canPause = transport === "play" || (reduced && playing);

  function press() {
    consumed.current = false;
    window.clearTimeout(hold.current);
    if (reduced || active === last) return;
    hold.current = window.setTimeout(() => {
      consumed.current = true;
      seek(last, "wind");
    }, 320);
  }

  function release() {
    window.clearTimeout(hold.current);
    if (winding.current) seek(Math.ceil(limits().at));
  }

  const controls = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      press();
    },
    onPointerUp: release,
    onPointerCancel: cancel,
    onClick() {
      if (consumed.current) {
        consumed.current = false;
        return;
      }
      if (canPause) {
        cancel();
        onPause();
      } else if (active === last) {
        seek(0);
      } else {
        onPlay();
        seek(active + 1, "play");
      }
    },
  };
  return { roll, stage, position, reduced, transport, active, canPause, playing, controls, press, release, seek, cancel };
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d={down ? "M12 2v19m-8-8 8 8 8-8" : "M4 20 20 4M5 4h15v15"} />
    </svg>
  );
}

function Cassette({ deck }: { deck: ReturnType<typeof useDeck> }) {
  const exit = deck.reduced ? Number(deck.active > 0) : smooth(clamp((deck.position - 0.06) / 0.72));
  return (
    <div className="th-intro" aria-hidden={deck.active !== 0} style={{ "--exit": exit } as CSSProperties}>
      <h1 className="th-word" data-hsin-wordmark="">HSIN</h1>
      {exit < 1 && (
        <div className="th-object" aria-hidden="true">
          <CrystalTape running={deck.transport !== "idle" || deck.playing} />
        </div>
      )}
      {/* The capture target outlives the canvas when a held gesture crosses a cut. */}
      <button className="th-shell" type="button" aria-hidden="true" tabIndex={-1}
        {...deck.controls} onContextMenu={event => event.preventDefault()} />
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

// Sixteen bevels share one light direction. The two planes of each cut
// catch different amounts of light and reveal the metal plate underneath.
const bevel = (
  <svg className="th-cut" viewBox="0 0 100 100" fill="none">
    {Array.from({ length: 16 }, (_, i) => {
      const angle = i * Math.PI / 8;
      const light = .5 + .5 * Math.cos(3 * angle + .8);
      return (
        <g key={i} transform={`rotate(${i * 22.5} 50 50)`}>
          <path d="M40.25 .96h19.5L59 4.6H41Z" fill="white" fillOpacity={.15 + .6 * light} />
          <path d="M40.25 .96 59 4.6H41Z" fill="#434e6b" fillOpacity={.04 + .22 * light} />
        </g>
      );
    })}
  </svg>
);

function TransportKey({ deck }: { deck: ReturnType<typeof useDeck> }) {
  const { active, transport } = deck;
  const rewind = active === last;
  const wind = transport === "wind";
  const play = deck.canPause;
  const label = wind ? "快进中" : play ? (deck.reduced ? "暂停音乐" : "暂停播放")
    : rewind ? "倒带回到首页" : deck.reduced ? "播放作品与音乐，前进一段" : "播放作品与音乐，长按快进";
  return (
    <button type="button" className="th-key" {...deck.controls} aria-label={label} title={label}
      onContextMenu={event => event.preventDefault()}
      onKeyDown={event => {
        if (event.key === " " && !event.repeat) deck.press();
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
      onKeyUp={event => { if (event.key === " ") deck.release(); }}>
      <span className="th-cap" aria-hidden="true">
        {bevel}
        <svg className="th-symbol" viewBox="0 0 32 32" width="32" height="32" fill="currentColor">
          {wind || rewind && !play ? (
            <path transform={wind ? undefined : "rotate(180 16 16)"} d="M2 6v20l14-10zm14 0v20l14-10z" />
          ) : play ? <path d="M8 6h6v20H8zM18 6h6v20h-6z" /> : <path d="M9 4.5v23l19-11.5z" />}
        </svg>
      </span>
    </button>
  );
}

export function TapeHome(props: HomeProps) {
  const deck = useDeck(props);
  const { position, active, reduced, transport, seek } = deck;
  const progress = position / last;
  const cursor = reduced ? active : position;
  const fade = smooth(clamp(Math.min(cursor, last - cursor)));
  const step = Math.floor(cursor);
  const eased = step + smooth(cursor - step);

  return (
    <div className="th-roll" ref={deck.roll} style={{ "--last-stop": last } as CSSProperties}>
      <div className="th-stage" ref={deck.stage} data-stop={active} data-motor={transport}
        onFocus={event => { if (event.target.closest("a")) deck.cancel(); }}>
        <PaperGrid progress={progress} />
        <Cassette deck={deck} />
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

        <TransportKey deck={deck} />
        <div className="th-credit">
          <svg width="28" height="22" viewBox="0 0 28 22" fill="currentColor" aria-hidden="true">
            <path d="M8 0h12v2H8zM4 2h4v2H4zm16 0h4v2h-4zM2 4h2v6H2zm22 0h2v6h-2zM0 10h6v10H0zm22 0h6v10h-6zM9 9h3v6H9zm7 0h3v6h-3zM8 17h3v2H8zm9 0h3v2h-3zm-6 2h6v2h-6z" />
          </svg>
          <strong>HSIN</strong><span>AI 产品与游戏</span>
        </div>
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
