import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Project } from "./HomePage";
import { Stamp } from "./TapeCaseMedia";

type Label = { project: Project; medium: string; line: string; number: number; count: number };
type BandProps = Label & { offset: number; angle: number; current: boolean };
type Context = CanvasRenderingContext2D;

const ink = "#15161c";
const pixelFont = '"Departure Mono", "IBM Plex Sans SC", "PingFang SC", monospace';
const serial = (n: number) => String(n).padStart(2, "0");
const perspective = 0.19; // radius / camera distance

function titleParts({ project, medium }: Label): [string, string] {
  const [first, ...rest] = project.title.split("/").map(part => part.trim()).filter(Boolean);
  const primary = first || project.id.replaceAll("-", " ") || medium;
  const subtitle = rest.join(" / ");
  const detail = subtitle || project.tags.find(tag => tag && !primary.includes(tag) && tag !== medium) || project.status || medium;
  if (project.id === "meeting-workflow" || project.id === "avora") return [primary, detail];
  if (project.id === "furry-miles" && subtitle) return [subtitle.toUpperCase(), primary];
  // Let the longer product qualifier occupy the second line on narrow bands.
  const split = primary.match(/^(.+? AI)\s+(.{6,})$/u);
  if (split && !subtitle) return [split[1], split[2]];
  return [primary.toUpperCase(), detail];
}

function sheet(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = Math.ceil(w);
  el.height = Math.ceil(h);
  return el.getContext("2d")!;
}

// The emulsion occupies the right arc of the print. Slide the exposures
// *before* projecting the wall so the image and lettering share its curvature.
function film(ctx: Context, w: number, h: number, photos: HTMLImageElement[]) {
  const left = Math.round(.49 * w);
  const top = Math.round(.018 * h);
  const width = Math.round(.66 * w);
  const height = Math.round(.65 * h);
  const strip = sheet(width * 2, height);
  strip.imageSmoothingQuality = "high";
  function add(photo: HTMLImageElement, i: number) {
    // Allow for the foreshortening at the right shoulder of the cylinder.
    const scale = Math.max(.8 * width / photo.naturalWidth, height / photo.naturalHeight);
    const sw = .8 * width / scale;
    const sh = height / scale;
    strip.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2,
      sw, sh, i * width, 0, width, height);
  }
  add(photos[0], 0);
  const mask = ctx.createLinearGradient(left, 0, left + width, 0);
  mask.addColorStop(0, "#fff0");
  mask.addColorStop(.17, "#fffffff5");
  mask.addColorStop(.8, "#fffffff5");
  mask.addColorStop(1, "#fff0");
  const light = ctx.createLinearGradient(0, top, 0, top + height);
  light.addColorStop(0, "#ffffffb0");
  light.addColorStop(.09, "#c0d8ff14");
  light.addColorStop(.84, "#fff0");
  light.addColorStop(1, "#dbdffc80");
  let last = -1;
  let secondReady = false;
  return (progress: number) => {
    if (progress > 0 && !secondReady && photos[1]) {
      add(photos[1], 1);
      secondReady = true;
    }
    const x = secondReady ? Math.round(progress * width) : 0;
    if (last === x) return;
    last = x;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    ctx.clearRect(left, top, width, height);
    ctx.drawImage(strip.canvas, x, 0, width, height, left, top, width, height);
    ctx.fillStyle = light;
    ctx.fillRect(left, top, width, height);
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = mask;
    ctx.fillRect(left, top, width, height);
    ctx.restore();
  };
}

function printLabel(label: Label, w: number, h: number, short: boolean, mark: Path2D, photos: HTMLImageElement[]) {
  const ctx = sheet(w * 2, h);
  const mono = pixelFont;
  const expose = photos.length ? film(ctx, w, h, photos) : null;
  const [title, translation] = titleParts(label);
  const chinese = /\p{Script=Han}/u.test(title);
  const compact = h > w * .46;
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  const lines = expose && title.length > 9 ? title.split(/\s+/) : [title];
  const longest = lines.reduce((a, b) => a.length > b.length ? a : b);
  ctx.font = "400 100px " + mono;
  const metrics = ctx.measureText(longest);
  const cap = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || 72;
  const maxSize = h * (lines.length > 1 ? 25 : short || compact ? 51 : 55) / cap;
  const naturalWidth = metrics.width * maxSize / 100;
  const repeats = Math.min(4, Math.max(2, Math.round(2 * w / (naturalWidth + .085 * w))));
  const interval = 2 * w / repeats;
  const maxWidth = expose ? .45 * w : Math.min(interval - .076 * w, w * .78);
  const size = Math.min(maxSize, maxWidth * (chinese ? 114 : 126) / metrics.width);
  ctx.font = "400 " + size + "px " + mono;
  const box = ctx.measureText(longest);
  const baseline = h * (short || expose ? .345 : .36) + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) * .5;
  const metal = ctx.createLinearGradient(0, 0, 0, h * .68);
  metal.addColorStop(0, "#444b5f");
  metal.addColorStop(.44, ink);
  metal.addColorStop(.49, "#42495e");
  metal.addColorStop(.57, "#20212c");
  metal.addColorStop(1, ink);
  ctx.fillStyle = ctx.strokeStyle = metal;
  ctx.lineJoin = "round";
  ctx.lineWidth = size * (chinese ? .008 : .014);
  const centers = expose ? [.26 * w, 1.54 * w]
    : Array.from({ length: repeats + 2 }, (_, i) => w / 2 + (i - 1) * interval);
  for (const x of centers) {
    lines.forEach((line, i) => {
      const y = baseline + (i - (lines.length - 1) / 2) * Math.min(.31 * h, size);
      ctx.strokeText(line, x, y, maxWidth);
      ctx.fillText(line, x, y, maxWidth);
    });
  }

  const unit = Math.min(h * (short ? .081 : .069), w * .043);
  const y = h * (short ? .794 : .818);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const text = (str: string, x: number, cy: number, sz: number, face: string, max: number) => {
    ctx.font = "400 " + sz + "px " + face;
    ctx.fillText(str, w * x, cy, w * max);
  };
  const pixel = unit * (compact ? .115 : .132);
  const serialX = compact ? .17 : .21;
  const textX = compact ? .415 : .455;
  for (let k = 0; k < 2; k++) {
    ctx.save();
    ctx.translate(k * w, 0);
    // Registration ticks and a hairline seam between the two prints.
    ctx.fillStyle = "#131928a6";
    ctx.fillRect(0, h * .69, Math.max(1, w * .001), h * .31);
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(w * .012, y + (i - 4) * unit * .31, w * (i % 4 ? .009 : .019), Math.max(1, unit * .064));
    }
    ctx.fillStyle = ink;
    ctx.save();
    ctx.translate(w * (compact ? .058 : .09), y - 8 * pixel);
    ctx.scale(pixel, pixel);
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "miter";
    ctx.stroke(mark);
    ctx.restore();
    text(serial(label.number) + " / " + serial(label.count), serialX, y - unit * .76, unit * 1.09, mono, .205);
    text(label.medium, serialX, y + unit * .76, unit * .87, mono, .222);
    text(translation, textX, y - unit * .76, unit * 1.04, mono, .41);
    text(label.line, textX, y + unit * .76, unit * .96, mono, compact ? .458 : .41);

    ctx.translate((compact ? .933 : .915) * w, y);
    ctx.strokeStyle = ink;
    ctx.lineWidth = unit * .085;
    ctx.beginPath();
    ctx.arc(0, 0, unit * 1.16, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    const d = unit * .43;
    ctx.moveTo(-d, d); ctx.lineTo(d, -d); ctx.lineTo(-d, -d);
    ctx.moveTo(d, -d); ctx.lineTo(d, d);
    ctx.stroke();
    ctx.restore();
  }

  // Diffuse the far print before projection. Downsampling also keeps the
  // rear surface soft on engines without CanvasRenderingContext2D.filter.
  const rear = sheet(ctx.canvas.width / 4, h / 4);
  const spread = Math.max(.64, w / 1170);
  rear.filter = "blur(" + spread + "px)";
  for (const sign of [-1, 1]) {
    rear.shadowColor = sign < 0 ? "#2472dba1" : "#ed864a8c";
    rear.shadowOffsetX = sign * spread * 1.45;
    rear.globalAlpha = sign < 0 ? .56 : .94;
    rear.drawImage(ctx.canvas, 0, 0, rear.canvas.width, rear.canvas.height);
  }
  // A soft, inverted return at the bottom lip. Attenuate it behind the
  // small type and let it build towards the rim.
  const echo = sheet(rear.canvas.width, rear.canvas.height * .67);
  echo.translate(0, echo.canvas.height);
  echo.scale(1, -1);
  echo.drawImage(rear.canvas, 0, 0);
  const falloff = echo.createLinearGradient(0, 0, 0, echo.canvas.height);
  falloff.addColorStop(0, "#fff");
  falloff.addColorStop(.48, "#ffffff42");
  falloff.addColorStop(1, "#fff0");
  echo.globalCompositeOperation = "destination-in";
  echo.fillStyle = falloff;
  echo.fillRect(0, 0, echo.canvas.width, echo.canvas.height);
  return { front: ctx.canvas, back: rear.canvas, echo: echo.canvas, expose };
}

// Local scattering is baked once per resize. The two faces see the same
// mineral grain through different angles, without moving noise on the type.
function frost(ctx: Context, w: number, h: number) {
  const tile = sheet(109, 113);
  const image = tile.createImageData(109, 113);
  let seed = 725;
  const colors = [[249, 253, 255], [20, 30, 57], [49, 92, 170], [212, 152, 116]];
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const channel = seed % 10;
    image.data.set(colors[channel < 8 ? channel % 2 : channel - 6], i);
    image.data[i + 3] = seed % 192;
  }
  tile.putImageData(image, 0, 0);
  const noise = ctx.createPattern(tile.canvas, "repeat")!;
  const mist = sheet(w, h);
  // Narrow, overlapping caustics, strongest near the tangent lines.
  for (const [x, y, rx, ry, tilt] of [
    [.09, .48, .096, .47, -.23], [.19, .63, .095, .28, -.48],
    [.42, .29, .19, .17, .85], [.55, .47, .09, .29, -.35],
    [.77, .58, .2, .22, -.62], [.94, .45, .078, .48, .22],
  ]) {
    mist.save();
    mist.translate(w * x, h * y);
    mist.rotate(tilt);
    mist.scale(w * rx, h * ry);
    const caustic = mist.createRadialGradient(0, 0, 0, 0, 0, 1);
    caustic.addColorStop(0, "#fff0");
    caustic.addColorStop(.5, "#fff4");
    caustic.addColorStop(.68, "#fffc");
    caustic.addColorStop(1, "#fff0");
    mist.fillStyle = caustic;
    mist.fillRect(-1, -1, 2, 2);
    mist.restore();
  }
  mist.globalCompositeOperation = "source-in";
  mist.fillStyle = noise;
  mist.fillRect(0, 0, w, h);
  return { noise, mist: mist.canvas };
}

// Intersect one camera ray per screen column with a vertical cylinder.
// sin(theta) / (1 - perspective * cos(theta)) gives the screen abscissa.
// The two roots give the near and far walls, meeting at the same tangent.
function wall(width: number, back: boolean) {
  const p = perspective;
  const side = Math.sqrt(1 - p * p);
  const theta = new Float32Array(width);
  const scale = new Float32Array(width);
  for (let i = 0; i < width; i++) {
    const x = (i + .5) * 2 / width - 1;
    const ray = Math.asin(x / Math.hypot(side, p * x));
    const a = (back ? Math.PI - ray : ray) - Math.atan2(p * x, side);
    theta[i] = a;
    scale[i] = (1 - p) / (1 - p * Math.cos(a));
  }
  return { theta, scale };
}

function cylinder(ctx: Context, label: Label, width: number, height: number, mark: Path2D, photos: HTMLImageElement[]) {
  const pixelRatio = Math.min(2, Math.max(1.3, window.devicePixelRatio), 1850 / width);
  const w = ctx.canvas.width = Math.round(width * pixelRatio);
  const h = Math.round(height * pixelRatio);
  const canvasHeight = ctx.canvas.height = Math.ceil(h + w * .35);
  ctx.canvas.style.height = canvasHeight / pixelRatio + "px";
  const makePrint = () => printLabel(label, w * .95, h, height < 190 && width > 2 * height, mark, photos);
  let paper = makePrint();
  const { noise, mist } = frost(ctx, w, canvasHeight);
  const surfaces = [wall(w, true), wall(w, false)];
  const glaze = ctx.createLinearGradient(0, 0, w, 0);
  const stops: [number, string][] = [
    [0, "#262c49bd"], [.005, "#edf4fff2"], [.013, "#6e81adb3"], [.029, "#eff9ffca"],
    [.048, "#859bc666"], [.115, "#fbfcffab"], [.185, "#c6d9fa83"], [.33, "#fff2ea73"],
    [.53, "#f3f3fd9c"], [.74, "#cad7ee80"], [.86, "#ffffffa8"], [.936, "#dfccc781"],
    [.97, "#f7fdffe3"], [.985, "#758ab4a8"], [.995, "#f7faffed"], [1, "#364160c4"],
  ];
  stops.forEach(([at, color]) => glaze.addColorStop(at, color));
  const rim = ctx.createLinearGradient(0, 0, w, 0);
  rim.addColorStop(0, "#34344f88");
  rim.addColorStop(.14, "#fff");
  rim.addColorStop(.41, "#565e798b");
  rim.addColorStop(.66, "#343953b8");
  rim.addColorStop(.87, "#fff");
  rim.addColorStop(1, "#53526795");

  function paint(offset: number, angle: number, preview: number) {
    // Fade the preview out before the deck hands control to another band.
    preview *= Math.max(0, 1 - 2 * Math.abs(offset));
    const turn = angle + preview * .16;
    paper.expose?.(preview);
    ctx.clearRect(0, 0, w, canvasHeight);
    // The opening reverses when a ring rises past eye level.
    const rest = h > w * .44 ? .24 : .202;
    const gap = w * (rest * Math.max(0, 1 - Math.abs(offset)) + .292 * offset);
    const mid = canvasHeight / 2;
    const farScale = (1 - perspective) / (1 + perspective);
    for (const [index, { theta, scale }] of surfaces.entries()) {
      const back = index === 0;
      const print = back ? paper.back : paper.front;
      const y = (x: number, sign: number) =>
        mid + gap * (.5 - (1 - scale[x]) / (1 - farScale)) + sign * h * scale[x] / 2;
      const glass = new Path2D();
      glass.moveTo(0, y(0, -1));
      for (let i = 0; i < w; i += 3) glass.lineTo(i + .5, y(i, -1));
      glass.lineTo(w, y(w - 1, -1));
      glass.lineTo(w, y(w - 1, 1));
      for (let i = w - 1; i >= 0; i -= 3) glass.lineTo(i + .5, y(i, 1));
      glass.lineTo(0, y(0, 1));
      glass.closePath();

      ctx.globalAlpha = back ? .9 : .88;
      ctx.fillStyle = back ? "#b7c7e466" : glaze;
      ctx.fill(glass);
      ctx.globalAlpha = back ? .09 : .065;
      ctx.fillStyle = noise;
      ctx.fill(glass);
      ctx.save();
      ctx.clip(glass);
      ctx.globalAlpha = back ? .64 : .46;
      ctx.drawImage(mist, (back ? 1 : -1) * turn * w * .09, 0);
      if (!back) {
        const far = surfaces[0];
        const echo = paper.echo;
        ctx.globalAlpha = .19;
        for (let x = 0; x < w; x++) {
          const u = (far.theta[x] + turn) / Math.PI + .32;
          const source = Math.floor((u - Math.floor(u)) * echo.width);
          const depth = h * scale[x] * .49;
          ctx.drawImage(echo, source, 0, 1, echo.height, x, y(x, 1) - depth, 1, depth);
        }
      }
      ctx.globalAlpha = back ? .88 : 1;
      for (let x = 0; x < w; x++) {
        const u = (theta[x] + turn) / Math.PI + .25;
        const slice = Math.max(1, Math.abs(theta[Math.min(x + 1, w - 1)] - theta[x]) * print.width / Math.PI);
        const sx = Math.max(0, Math.min(print.width - slice, (u - Math.floor(u)) * print.width - slice * .5));
        ctx.drawImage(print, sx, 0, slice, print.height, x, y(x, -1), 1, h * scale[x]);
      }
      if (!back && preview > 0 && preview < 1) {
        const x = w * (1.16 - preview * 1.32);
        const gleam = ctx.createLinearGradient(x - .13 * w, mid, x + .13 * w, mid + .07 * w);
        gleam.addColorStop(0, "#fff0");
        gleam.addColorStop(.44, "#c9eaff57");
        gleam.addColorStop(.50, "#ffffff99");
        gleam.addColorStop(.63, "#ffe4db38");
        gleam.addColorStop(1, "#fff0");
        ctx.fillStyle = gleam;
        ctx.globalAlpha = .68 * Math.sin(Math.PI * preview);
        ctx.fill(glass);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.clip(glass);
      ctx.strokeStyle = "#ffffffb0";
      ctx.lineWidth = pixelRatio * (back ? 1.8 : 3.5);
      ctx.stroke(glass);
      ctx.restore();
      ctx.strokeStyle = back ? "#5866867a" : rim;
      ctx.lineWidth = pixelRatio * (back ? .75 : 1.12);
      ctx.stroke(glass);
    }
  }
  return { paint, reprint: () => { paper = makePrint(); } };
}

export function TapeBand(props: BandProps) {
  const { project, number, count, medium = project.category.toUpperCase(), line = project.short, offset, angle, current } = props;
  const anchor = useRef<HTMLAnchorElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<ReturnType<typeof cylinder> | null>(null);
  const pose = useRef({ offset, angle, preview: 0 });

  function repaint() {
    const { offset, angle, preview } = pose.current;
    draw.current?.paint(offset, angle, preview);
  }

  useLayoutEffect(() => {
    pose.current.offset = offset;
    pose.current.angle = angle;
    if (!current) pose.current.preview = 0;
    repaint();
  }, [offset, angle, current]);

  useLayoutEffect(() => {
    const node = anchor.current!;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || typeof Path2D === "undefined" || typeof ResizeObserver === "undefined") return;
    // Reuse the archive's 16 × 16 stamp. New projects without a stamp get a diamond.
    const path = node.querySelector(".tw-stamp path")?.getAttribute("d");
    const mark = new Path2D(path || "M8 1L15 8 8 15 1 8Z");
    let disposed = false;
    const photos: HTMLImageElement[] = [];
    function resize() {
      if (disposed || !ctx || !node.clientWidth || !node.clientHeight) return;
      draw.current = cylinder(ctx, { project, number, count, medium, line }, node.clientWidth, node.clientHeight, mark, photos);
      repaint();
      node.dataset.printed = "";
    }
    const observer = new ResizeObserver(resize);
    observer.observe(node);

    function reprint() {
      if (disposed || !draw.current) return;
      draw.current.reprint();
      repaint();
    }
    const font = '400 48px "Departure Mono"';
    if (document.fonts && !document.fonts.check(font)) {
      void document.fonts.load(font).then(reprint, () => {});
    }
    // Gallery and cover URLs already include Vite's base in the shared data.
    const sources = new Set(project.gallery?.map(image => image.src));
    if (project.cover) sources.add(project.cover);
    async function loadFrames() {
      const limit = window.matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)").matches ? 2 : 1;
      for (const src of sources) {
        if (disposed || photos.length >= limit) break;
        const photo = new Image();
        photo.src = src;
        try {
          await photo.decode();
        } catch {
          continue;
        }
        if (disposed) return;
        photos.push(photo);
        // The second exposure shares the existing print and is only sampled
        // when the pointer or keyboard actually requests a transition.
        if (photos.length === 1) reprint();
        else if (pose.current.preview > 0) repaint();
      }
    }
    void loadFrames();
    return () => {
      disposed = true;
      observer.disconnect();
      draw.current = null;
      delete node.dataset.printed;
    };
  }, [project, number, count, medium, line]);

  useLayoutEffect(() => {
    if (!current) return;
    const node = anchor.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let hovering = false;
    let focused = false;
    function update() {
      cancelAnimationFrame(frame);
      const start = pose.current.preview;
      const end = !reduced.matches && (hovering || focused) ? 1 : 0;
      if (start === end) return;
      if (reduced.matches) {
        pose.current.preview = 0;
        repaint();
        return;
      }
      const begin = performance.now();
      const duration = (end ? 700 : 520) * Math.abs(end - start);
      function tick(now: number) {
        const t = Math.max(0, Math.min(1, (now - begin) / duration));
        pose.current.preview = start + (end - start) * t * t * (3 - 2 * t);
        repaint();
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    function enter(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      hovering = true;
      update();
    }
    function leave() { hovering = false; update(); }
    function focus() { focused = node.matches(":focus-visible"); update(); }
    function blur() { focused = false; update(); }
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("pointercancel", leave);
    node.addEventListener("focus", focus);
    node.addEventListener("blur", blur);
    reduced.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("pointercancel", leave);
      node.removeEventListener("focus", focus);
      node.removeEventListener("blur", blur);
      reduced.removeEventListener("change", update);
    };
  }, [current]);

  const style = { "--offset": offset, "--distance": Math.abs(offset), "--mono": "var(--hs-pixel)" } as CSSProperties;
  return (
    <a ref={anchor} className="th-track" href={"#projects/" + project.id} data-project={project.id}
      style={style} aria-label={serial(number) + " / " + serial(count) + " " + project.title + "，查看项目"}
      inert={!current}>
      <canvas ref={canvas} aria-hidden="true" />
      <span className="th-type">
        <span>{serial(number)} / {serial(count)}　{medium}</span>
        <Stamp id={project.id} />
        <strong style={{ fontFamily: pixelFont }}>{project.title}</strong>
        <span>{line} ↗</span>
      </span>
    </a>
  );
}
