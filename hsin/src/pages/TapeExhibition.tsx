import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Project } from "./HomePage";
import { Arrow, Concept, isPortrait, Stamp, track, type Still } from "./TapeCaseMedia";

type Frames = { images: Still[]; index: number; change: (i: number) => void };

export function FrameControls({ images, index, change }: Frames) {
  if (images.length < 2) return null;
  return (
    <div className="tw-frames">
      <button type="button" onClick={() => change(index - 1)} aria-label="上一张"><Arrow direction="left" /></button>
      <span aria-live="polite">{track(index)} / {track(images.length - 1)}</span>
      <button type="button" onClick={() => change(index + 1)} aria-label="下一张"><Arrow /></button>
    </div>
  );
}

type Context = CanvasRenderingContext2D;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas.getContext("2d")!;
}

// Build a contact sheet once per image or size change. Keep phone captures
// side by side at their own aspect ratio before cropping the outermost panel.
function paintSide(ctx: Context, images: HTMLImageElement[], left: boolean, space: number) {
  const { width, height } = ctx.canvas;
  let room = space;
  images.forEach((image, i) => {
    if (room <= 0) return;
    const ratio = image.naturalWidth / image.naturalHeight;
    const frame = ratio < 1 && i < images.length - 1 ? Math.min(room, height * ratio) : room;
    const w = Math.max(frame, height * ratio);
    const h = w / ratio;
    const x = left ? room - frame : width - room;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, frame, height);
    ctx.clip();
    ctx.drawImage(image, x + (frame - w) / 2, (height - h) / 2, w, h);
    ctx.restore();
    room -= frame;
  });
}

function softened(source: HTMLCanvasElement, divisor: number, blur: number, reflect = false) {
  const ctx = surface(source.width / divisor, source.height / divisor);
  const { width, height } = ctx.canvas;
  if (reflect) ctx.setTransform(1, 0, 0, -1, 0, height);
  ctx.filter = "blur(" + blur + "px)";
  ctx.drawImage(source, 0, 0, width, height);
  if (reflect) {
    ctx.resetTransform();
    ctx.filter = "none";
    ctx.globalCompositeOperation = "destination-in";
    const fade = ctx.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0, "#ffffffa8");
    fade.addColorStop(.18, "#ffffff55");
    fade.addColorStop(.58, "#ffffff17");
    fade.addColorStop(1, "#fff0");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  }
  return ctx.canvas;
}

function projectWall(rail: HTMLElement, title: string) {
  const canvas = rail.querySelector("canvas")!;
  const focus = rail.querySelector<HTMLElement>(".te-focus")!;
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.clientWidth || !focus.offsetHeight) return;
  const scale = Math.min(devicePixelRatio, 1.5, 2200 / canvas.clientWidth);
  const w = canvas.width = Math.round(canvas.clientWidth * scale);
  const total = canvas.height = Math.round(canvas.clientHeight * scale);
  const h = Math.round(focus.offsetHeight * scale);
  const rise = Math.round(focus.offsetTop * scale);
  const side = Math.max(1, Math.round((w - focus.offsetWidth * scale) / 2));
  const plate = surface(w, h);
  const light = plate.createRadialGradient(w / 2, h * .6, 0, w / 2, h * .6, w * .56);
  light.addColorStop(0, "#191c2b");
  light.addColorStop(.72, "#545f86");
  light.addColorStop(1, "#1d243a");
  plate.fillStyle = light;
  plate.fillRect(0, 0, w, h);

  const loaded = (selector: string) => Array.from(rail.querySelectorAll<HTMLImageElement>(selector))
    .filter(image => image.complete && image.naturalWidth > 0);
  const center = loaded(".te-focus img")[0];
  if (center) plate.drawImage(center, side, 0, w - side * 2, h);
  else {
    // Typographic wings for the original concept covers. No synthetic screenshots.
    plate.fillStyle = "#d5e0ff98";
    const pixel = getComputedStyle(rail).getPropertyValue("--hs-pixel").trim();
    plate.font = `400 ${h * .48}px ${pixel}`;
    plate.textAlign = "center";
    for (const x of [side / 2, w - side / 2]) plate.fillText(title, x, h * .65, side * 1.48);
  }
  for (const direction of ["left", "right"]) {
    const frames = loaded(".te-" + direction + " img");
    paintSide(plate, frames.length || !center ? frames : [center], direction === "left", side);
  }
  const edges = plate.createLinearGradient(0, 0, w, 0);
  edges.addColorStop(0, "#1326435c");
  edges.addColorStop(side / w, "#1f325a14");
  edges.addColorStop(.5, "transparent");
  edges.addColorStop(1 - side / w, "#1f325a14");
  edges.addColorStop(1, "#1326435c");
  plate.fillStyle = edges;
  plate.fillRect(0, 0, w, h);

  // Two focal planes. The sharp DOM image remains untouched, including
  // remote store screenshots. No canvas pixels need to be read back.
  const sharp = softened(plate.canvas, 1.5, .55);
  const soft = softened(plate.canvas, 5, 1.65);
  const mirror = softened(plate.canvas, 4, 1.1, true);
  const depth = total - rise - h;

  // Each column meets its own reflection at the foot of the curved wall.
  // The faster vertical falloff and widening of the edge pixels suggest depth.
  for (let x = 0; x < w; x++) {
    const distance = side - Math.min(x, w - 1 - x);
    const t = Math.max(0, distance) / side;
    const top = Math.round(rise * (1 - t * t));
    const foot = rise + h + Math.round(rise * .38 * t * t);
    const sample = (x + .5 + (x < side ? -1 : 1) * side * t * .18 * (1 - t * t)) / w;
    ctx.drawImage(mirror, sample * (mirror.width - 1), 0, 1, mirror.height, x, foot, 1, depth);
    if (distance < -2) continue;
    ctx.drawImage(sharp, sample * (sharp.width - 1), 0, 1, sharp.height, x, top, 1, foot - top);
    ctx.globalAlpha = Math.min(1, t * t * 1.7);
    ctx.drawImage(soft, sample * (soft.width - 1), 0, 1, soft.height, x, top, 1, foot - top);
    ctx.globalAlpha = 1;
  }
  rail.dataset.painted = "";
}

export function TapeExhibition({ project, open }: { project: Project; open: (i: number) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const [selected, select] = useState(0);
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const images = project.gallery ?? [];
  const available = images.map((_, i) => i).filter(i => !failed.has(i));
  const position = Math.max(0, available.indexOf(selected));
  const at = (delta: number) => available[(position + delta + available.length) % available.length];
  const index = available[position];
  const image = images[index];
  const portrait = !!image && isPortrait(project, index);
  const ratio = portrait ? (project.id === "meeting-workflow" ? 9 / 16 : 9 / 19.5)
    : image && /\/(ai-design|ai-ppt-lab|meeting-workflow-|ai-ppt-company\/01)/.test(image.src) ? 2.02 : 16 / 9;
  const hasSides = available.length > 1;

  useLayoutEffect(() => {
    const node = rail.current!;
    if (!window.ResizeObserver) return;
    let frame = 0;
    const paint = () => projectWall(node, project.title.split(" / ")[0]);
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); });
    };
    const photos = node.querySelectorAll("img");
    if (!photos.length) document.fonts.addEventListener("loadingdone", schedule);
    photos.forEach(photo => photo.addEventListener("load", schedule));
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    observer.observe(node.querySelector(".te-focus")!);
    return () => {
      document.fonts.removeEventListener("loadingdone", schedule);
      photos.forEach(photo => photo.removeEventListener("load", schedule));
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [project, index, failed]);

  function side(step: number) {
    if (!hasSides) return null;
    const near = at(step);
    const group = isPortrait(project, near) && available.length >= 4 ? [near, at(2 * step)] : [near];
    return (
      <button type="button" className={step < 0 ? "te-left" : "te-right"} tabIndex={-1}
        onClick={() => select(near)} aria-label={images[near].label ?? images[near].alt}>
        {group.map(i => <img key={images[i].src} src={images[i].src} alt="" decoding="async"
          onError={() => setFailed(old => new Set(old).add(i))} />)}
      </button>
    );
  }

  return (
    <div className="te-hall" style={{ "--te-ratio": ratio } as CSSProperties} data-portrait={portrait}
      onKeyDown={event => {
        if (!hasSides || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          select(at(event.key === "ArrowLeft" ? -1 : 1));
        }
      }}
      onPointerMove={event => {
        if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const box = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - .5;
        const y = (event.clientY - box.top) / box.height - .5;
        rail.current!.style.transform = `perspective(1800px) translateX(${x * -1.6}%) rotateY(${x * -2}deg) rotateX(${y * 1.2}deg)`;
      }}
      onPointerLeave={() => rail.current?.style.removeProperty("transform")}>
      <div className="te-rail" ref={rail}>
        <canvas aria-hidden="true" />
        {side(-1)}
        {image ? (
          <button type="button" className="te-focus" aria-label={"放大查看" + (image.label ?? image.alt)} onClick={() => open(index)}>
            <img key={image.src} src={image.src} alt={image.alt} fetchPriority="high" decoding="async"
              onError={() => setFailed(old => new Set(old).add(index))} />
          </button>
        ) : (
          <div className="te-focus">
            {images.length
              ? <span className="tw-unavailable"><Stamp id={project.id} />图片暂时无法加载</span>
              : <Concept project={project} />}
          </div>
        )}
        {side(1)}
      </div>
      {hasSides && <FrameControls images={images} index={index} change={i => select(at(i - index))} />}
    </div>
  );
}
