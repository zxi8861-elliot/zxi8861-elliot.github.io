import {
  useEffect, useId, useLayoutEffect, useRef, useState,
  type CSSProperties, type PointerEvent,
} from "react";
import { projects, type Project } from "./HomePage";
import { TapeRibbon } from "./TapeRibbon";
import "../styles/tapeHome.css";

type HomeProps = { sound: boolean; onCue: () => void };
type Transport = "idle" | "play" | "wind";

// Only the sequence, cuts and short lines belong to this mix. The names,
// pictures and destinations come from the same collection as the case pages.
const mix = [
  { id: "heara", line: "闭上眼，听卡伦堡的浪。", frames: [0] },
  { id: "avora", line: "写一首歌，做自己 MV 的主角。", frames: [1, 0, 3] },
  { id: "meeting-workflow", line: "散会了，好点子别散。", frames: [4, 5, 6] },
  { id: "furry-miles", line: "下个弯，抄近路还是看风景？", frames: [2] },
].map(cut => ({ ...cut, project: projects.find(p => p.id === cut.id)! }));

const stops = ["HSIN", ...mix.map(cut => cut.project.title), "作品与笔记"];
const last = stops.length - 1;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const motionQuery = "(prefers-reduced-motion: reduce)";

// The document is the playhead, including during playback. No wheel or
// touch interception, scroll locks, hash changes or mount-time scroll writes.
function useDeck({ sound, onCue }: HomeProps) {
  const roll = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [transport, setTransport] = useState<Transport>("idle");
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  const frame = useRef(0);
  const dwell = useRef(0);
  const hold = useRef(0);
  const requestedY = useRef<number | null>(null);
  const winding = useRef(false);
  const consumed = useRef(false);

  function cancel() {
    window.cancelAnimationFrame(frame.current);
    window.clearTimeout(hold.current);
    window.clearTimeout(dwell.current);
    requestedY.current = null;
    winding.current = false;
    setTransport("idle");
  }

  function limits() {
    const { top, height } = roll.current!.getBoundingClientRect();
    const step = Math.max(1, (height - stage.current!.offsetHeight) / last);
    return { start: window.scrollY + top, step, at: last * clamp(-top / (step * last)) };
  }

  // The motor waits for the leader, and rests on the individual covers.
  // Pulling the page by hand always disengages it.
  function seek(to: number, mode: Transport = "idle") {
    cancel();
    const { start, step, at } = limits();
    const target = Math.max(0, Math.min(last, to));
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
    const duration = scanning ? 670 * travel : mode === "play" ? 1350 : Math.min(1150, 480 + travel * 200);
    const begin = performance.now() + (mode === "play" && at < 0.1 ? 600 : 0);
    function tick(now: number) {
      const t = duration ? clamp((now - begin) / duration) : 1;
      if (now >= begin) {
        write(at + (target - at) * (scanning ? t : smooth(t)));
      }
      if (t < 1) {
        frame.current = window.requestAnimationFrame(tick);
      } else if (mode === "play" && target < last) {
        // Keep the player interruptible without a render loop while reading.
        dwell.current = window.setTimeout(() => seek(target + 1, "play"), 6400);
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
      // Preserve the selected cut on rotation or zoom. Browser chrome may
      // change dvh on scroll without changing the distance between cuts.
      if (Math.abs(before.step - next.step) > 1) {
        cancel();
        next.at = before.at;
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
    window.addEventListener("blur", cancel);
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
      window.removeEventListener("blur", cancel);
      media.removeEventListener("change", changeMotion);
    };
  }, []);

  const active = Math.round(position);
  const previous = useRef(active);
  useEffect(() => {
    if (active !== previous.current && sound) onCue();
    previous.current = active;
  }, [active, onCue, sound]);

  function press() {
    consumed.current = false;
    window.clearTimeout(hold.current);
    if (reduced || active === last) return;
    hold.current = window.setTimeout(() => {
      consumed.current = true;
      if (sound) onCue();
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
      if (sound) onCue();
      if (transport !== "idle") cancel();
      else if (active === last) seek(0);
      else seek(active + 1, "play");
    },
  };
  return { roll, stage, position, reduced, transport, active, controls, press, release, seek, cancel };
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d={down ? "M12 2v19m-8-8 8 8 8-8" : "M4 20 20 4M5 4h15v15"} />
    </svg>
  );
}

function Cassette({ deck }: { deck: ReturnType<typeof useDeck> }) {
  const tape = useRef<HTMLButtonElement>(null);
  const visible = deck.position < 1;
  const exit = deck.reduced ? Number(deck.active > 0) : smooth(clamp((deck.position - 0.045) / 0.83));

  function point(x: number, y: number) {
    tape.current?.style.setProperty("--mx", String(x));
    tape.current?.style.setProperty("--my", String(y));
  }

  return (
    <div className="th-intro" aria-hidden={deck.active !== 0}
      style={{ "--exit": exit, "--turn": (deck.position * 510) + "deg", visibility: visible ? "visible" : "hidden" } as CSSProperties}>
      <h1 className="th-word" aria-label="HSIN">
        {/* Anton's 2048-unit em has a cap height of 1760. Align the ink,
            rather than the line box, with the two edges of the stage. */}
        <svg viewBox="0 0 3223 1760" preserveAspectRatio="none" aria-hidden="true">
          <text x="-78" y="1760" fontSize="2048" letterSpacing="-24" textLength="3355" lengthAdjust="spacingAndGlyphs">HSIN</text>
        </svg>
      </h1>
      <div className="th-object" onPointerMove={event => {
        if (deck.reduced || event.pointerType === "touch") return;
        point(event.clientX / window.innerWidth * 2 - 1, event.clientY / window.innerHeight * 2 - 1);
      }} onPointerLeave={() => point(0, 0)}>
        <div className="th-hang">
          <button ref={tape} type="button" className="th-shell" tabIndex={-1} aria-hidden="true"
            {...deck.controls} onContextMenu={event => event.preventDefault()}>
            <img src="/tape/hsin.webp" width="1536" height="1024" fetchPriority="high" alt="" draggable="false" />
            {/* Pivot and clip share one coordinate system with the shell. */}
            <img className="th-reel th-left" src="/tape/hsin.webp" alt="" draggable="false" />
            <img className="th-reel th-right" src="/tape/hsin.webp" alt="" draggable="false" />
          </button>
        </div>
      </div>
    </div>
  );
}

type Cut = typeof mix[number];

function Cover({ project, frames }: { project: Project; frames: number[] }) {
  const [errors, setErrors] = useState<string[]>([]);
  const images = frames.map(i => project.gallery?.[i]).filter(
    (img): img is NonNullable<typeof img> => !!img && !errors.includes(img.src),
  );
  const phones = frames.length > 1 && images.length > 0;
  const fallback = project.gallery?.find(img => img.src.startsWith("/") && !errors.includes(img.src));
  if (!images.length && fallback) images.push(fallback);
  return (
    <span className={phones ? "th-photos th-phones" : "th-photos"}>
      {images.map(img => (
        <span key={img.src} className="th-print">
          <img src={img.src} alt={img.alt} draggable="false" decoding="async"
            onError={() => setErrors(prev => [...prev, img.src])} />
        </span>
      ))}
      {!images.length && <span className="th-vinyl">{project.title.split(" / ")[0]}</span>}
    </span>
  );
}

function titleParts(project: Project) {
  const [first, second] = project.title.split(" / ");
  if (project.id === "avora") return first.split(" ").reverse();
  if (project.id === "furry-miles") return [second, first];
  return [first, second];
}

function Track({ cut, index, offset, current }: { cut: Cut; index: number; offset: number; current: boolean }) {
  const curve = useId();
  const [title, sub] = titleParts(cut.project);
  const chinese = cut.id === "meeting-workflow";
  const width = cut.id === "furry-miles" ? 1480 : 800;
  return (
    <div className="th-scene" style={{ "--offset": offset } as CSSProperties} inert={!current}>
      <a className="th-track" data-project={cut.id} href={"#projects/" + cut.id} aria-label={cut.project.title}>
        <div className="th-sleeve">
          <div className="th-index"><span>0{index} / 0{mix.length}</span>{sub}</div>
          <h2 className="th-title" aria-label={title}>
            <svg viewBox={"0 0 " + width + " 310"} preserveAspectRatio="none" aria-hidden="true">
              <defs><path id={curve} d={"M-50 261 Q" + width / 2 + " 314 " + (width + 50) + " 261"} /></defs>
              <text fontSize={chinese ? 264 : 293} textAnchor="middle">
                <textPath href={"#" + curve} startOffset="50%" textLength={chinese ? 596 : width - 36} lengthAdjust="spacingAndGlyphs">
                  {title.toUpperCase()}
                </textPath>
              </text>
            </svg>
          </h2>
          <div className="th-line">{cut.line}<span><Arrow /></span></div>
        </div>
        <Cover project={cut.project} frames={cut.frames} />
      </a>
    </div>
  );
}

function Outro({ offset, current }: { offset: number; current: boolean }) {
  return (
    <div className="th-scene" style={{ "--offset": offset } as CSSProperties} inert={!current}>
      <div className="th-outro">
        <a href="#projects"><span>A</span><strong>WORKS</strong><span>全部 {projects.length} 件作品 <Arrow /></span></a>
        <a href="#notes"><span>B</span><strong>NOTES</strong><span>我的笔记 <Arrow /></span></a>
      </div>
    </div>
  );
}

function TransportKey({ deck }: { deck: ReturnType<typeof useDeck> }) {
  const { active, transport } = deck;
  const rewind = active === last;
  const wind = transport === "wind";
  const play = transport === "play";
  const label = wind ? "快进中" : play ? "暂停播放" : rewind ? "倒带回到首页" : deck.reduced ? "下一段" : "播放精选，长按快进";
  return (
    <button type="button" className="th-key" {...deck.controls} aria-label={label} title={label}
      onContextMenu={event => event.preventDefault()}
      onKeyDown={event => {
        if (event.key === " " && !event.repeat) deck.press();
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
      onKeyUp={event => { if (event.key === " ") deck.release(); }}>
      <span>
        <svg viewBox="0 0 32 32" width="32" height="32" fill="currentColor" aria-hidden="true">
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
  // Ease the cuts, leaving a small plateau around each exact reel position.
  const lift = (index: number) => reduced ? index - active :
    Math.sign(index - position) * smooth(clamp((Math.abs(index - position) - 0.12) / 0.76));

  return (
    <div className="th-roll" ref={deck.roll}>
      <div className="th-stage" ref={deck.stage} data-stop={active} data-motor={transport}
        onFocus={event => { if (event.target.closest("a")) deck.cancel(); }}>
        <Cassette deck={deck} />
        <div className="th-ribbon" aria-hidden="true">
          <TapeRibbon progress={reduced ? active / last : progress} />
        </div>
        {mix.map((cut, i) => Math.abs(position - i - 1) < 1.2 && (
          <Track key={cut.id} cut={cut} index={i + 1} offset={lift(i + 1)} current={active === i + 1} />
        ))}
        {position > last - 1 && <Outro offset={lift(last)} current={active === last} />}

        <div className="th-edges" aria-hidden="true" style={{ opacity: reduced ? 0 : smooth(clamp((Math.abs(position - active) - 0.12) / 0.3)) }} />
        <TransportKey deck={deck} />
        <div className="th-credit">
          <svg width="28" height="22" viewBox="0 0 28 22" fill="currentColor" aria-hidden="true">
            <path d="M8 0h12v2H8zM4 2h4v2H4zm16 0h4v2h-4zM2 4h2v6H2zm22 0h2v6h-2zM0 10h6v10H0zm22 0h6v10h-6zM9 9h3v6H9zm7 0h3v6h-3zM8 17h3v2H8zm9 0h3v2h-3zm-6 2h6v2h-6z" />
          </svg>
          <strong>张新宇</strong><span>AI 产品与游戏</span>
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
