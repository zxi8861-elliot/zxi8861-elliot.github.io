import ToolWorld from "./ToolWorld";
import { useLayoutEffect, useRef, useState } from "react";
import { Stamp } from "../TapeCaseMedia";
import type { WorldProps } from "./types";
import { race, rush } from "./otherGames";
import { cube, lingua, room } from "./otherModels";
import { clamp, glow, type Frame } from "./otherPaint";

const scenes: Record<string, { paint: (frame: Frame) => void; photo?: number; hint: string }> = {
  "mainline-rush": { paint: rush, photo: 1, hint: "轻触瞄准，发射光弹" },
  "furry-miles": { paint: race, photo: 2, hint: "轻触加速，点亮尾迹" },
  "home-anywhere": { paint: room, photo: 0, hint: "轻触拆分或合拢房间" },
  "lingua-float": { paint: lingua, hint: "轻触互换中英文" },
  muldo: { paint: cube, hint: "轻触展开或收拢节点" },
};

export default function OtherWorld(props: WorldProps) {
  if (["ai-ppt-lab", "isnap", "ipaste"].includes(props.project.id)) return <ToolWorld {...props}/>;
  return <Artwork key={props.project.id} {...props}/>;
}

function Artwork(props: WorldProps) {
  const { project, active } = props;
  const { paint, photo, hint } = scenes[project.id];
  const src = photo === undefined ? undefined : project.gallery?.[photo]?.src;
  const surface = useRef<HTMLCanvasElement>(null);
  const current = useRef(props);
  const action = useRef({ x: 0, y: 0, open: false, fired: -Infinity, redraw: () => {} });
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    current.current = props;
    action.current.redraw();
  }, [props]);

  useLayoutEffect(() => {
    if (failed) return;
    const canvas = surface.current!;
    let ctx: CanvasRenderingContext2D | null;
    try { ctx = canvas.getContext("2d"); }
    catch { setFailed(true); return; }
    if (!ctx || typeof Path2D === "undefined") { setFailed(true); return; }

    const input = action.current;
    let visible = true;
    let request = 0;
    let last = 0;
    let dirty = true;
    const frame: Frame = { ctx, t:0, x:0, y:0, toggle:0, pulse:0, playing:false };

    function redraw() {
      dirty = true;
      if (!request && visible && !document.hidden && Math.abs(current.current.progress)<.75)
        request = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      request = 0;
      const { active, progress, reduced, playing } = current.current;
      if (!visible || document.hidden || Math.abs(progress)>=.75) return;
      const age = now-input.fired;
      const live = active && !reduced;
      if (live) request = requestAnimationFrame(draw);
      if (!dirty && now-last<30) return;
      dirty = false;
      const dt = Math.min(.055,(now-last)/1000);
      last = now;
      const follow = reduced || (age < 80 && paint === rush) ? 1 : 1-Math.exp(-dt*11);
      frame.t = reduced ? 0 : frame.t+dt;
      frame.x += (input.x-frame.x)*follow;
      frame.y += (input.y-frame.y)*follow;
      frame.toggle += (+input.open-frame.toggle)*follow;
      frame.pulse = reduced ? +input.open : clamp(1-age/760)**2;
      frame.playing = playing;
      const c = frame.ctx;
      const scale = canvas.width/1000;
      c.setTransform(scale,0,0,scale,0,0);
      c.clearRect(0,0,1000,1000);
      glow(c,552,843,338,"#203c7b50",.135);
      c.save();
      canvas.style.opacity = reduced ? "" : String(clamp((.68 - Math.abs(progress)) / .41));
      paint(frame);
      c.restore();
    }

    function resize() {
      const side = Math.min(1440,Math.round(canvas.clientWidth*Math.min(2,window.devicePixelRatio || 1)));
      if (side && canvas.width !== side) canvas.width = canvas.height = side;
      redraw();
    }
    const image = new Image();
    if (src) {
      image.onload = () => { frame.image = image; redraw(); };
      image.src = src;
    }
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) redraw();
    }) : null;
    observer?.observe(canvas);
    const size = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    size?.observe(canvas);
    if (!size) window.addEventListener("resize",resize);
    const onLost = () => setFailed(true);
    canvas.addEventListener("contextlost",onLost);
    document.addEventListener("visibilitychange",redraw);
    input.redraw = redraw;
    resize();
    return () => {
      input.redraw = () => {};
      cancelAnimationFrame(request);
      image.onload = null;
      observer?.disconnect();
      size?.disconnect();
      window.removeEventListener("resize",resize);
      canvas.removeEventListener("contextlost",onLost);
      document.removeEventListener("visibilitychange",redraw);
    };
  }, [src, paint, failed]);

  if (failed) return <div className="ws-still">{src ? <img src={src} alt={project.title}/> : <Stamp id={project.id}/>}</div>;
  function aim(clientX: number, clientY: number) {
    const rect = surface.current!.getBoundingClientRect();
    action.current.x = clamp((clientX-rect.left)/rect.width)*2-1;
    action.current.y = clamp((clientY-rect.top)/rect.height)*2-1;
    action.current.redraw();
  }
  return <button type="button" aria-label={hint} disabled={!active}
    style={{ position:"absolute", inset:0, width:"100%", height:"100%", touchAction:"pan-y pinch-zoom" }}
    onPointerMove={e => { if (!props.reduced) aim(e.clientX,e.clientY); }}
    onPointerLeave={e => { if (!props.reduced && e.pointerType === "mouse") action.current.x = action.current.y = 0; }}
    onClick={e => {
      if (e.detail) aim(e.clientX,e.clientY);
      action.current.open = !action.current.open;
      action.current.fired = performance.now();
      action.current.redraw();
    }}>
    <canvas ref={surface} width={1000} height={1000} aria-hidden style={{display:"block",width:"100%",height:"100%"}}/>
  </button>;
}
