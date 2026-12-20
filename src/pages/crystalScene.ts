import {
  CanvasTexture, LinearFilter, LinearSRGBColorSpace, PerspectiveCamera, Scene,
  ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { buildCartridge } from "./crystalModel";
import { crystalFragment, crystalVertex } from "./crystalGlass";

function mask(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return { ctx, texture };
}

function silkScreen(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, 1600, 128);
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.letterSpacing = "0px";
  ctx.font = '500 65px "Inter Tight Variable", sans-serif';
  ctx.fillText("A", 194, 64);
  ctx.font = '550 54px "Inter Tight Variable", sans-serif';
  ctx.letterSpacing = "8px";
  ctx.fillText("HSIN", 804, 64, 208);
  ctx.letterSpacing = "2px";
  ctx.font = '500 45px "Inter Tight Variable", sans-serif';
  ctx.fillText("C-90", 1360, 64);
}

// Rasterise the heading only at layout/font changes. Its screen rectangle
// moves independently while the cover is being lifted out of the page.
function drawWord(ctx: CanvasRenderingContext2D, heading: HTMLElement, ink: Vector4) {
  const style = getComputedStyle(heading);
  const w = heading.offsetWidth, h = heading.offsetHeight;
  const text = heading.textContent?.trim();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (!text || !w || !h) return;
  const rgb = style.color.match(/[\d.]+/g)?.map(Number);
  if (rgb) ink.set(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, 1);
  ctx.save();
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
  const metrics = ctx.measureText(text);
  // .th-word is max-content. Match its actual advance even when canvas
  // rounds the variable font's tracking differently from the DOM.
  ctx.scale(ctx.canvas.width / (metrics.width || w), ctx.canvas.height / h);
  const baseline = (h + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
  ctx.fillText(text, 0, baseline);
  ctx.restore();
}

export function mountCrystal(host: HTMLDivElement, running: () => boolean) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const small = matchMedia("(pointer: coarse)");
  const word = small.matches ? mask(1152, 512) : mask(1792, 768);
  const print = mask(1600, 128);
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  const target = new WebGLRenderTarget(1, 1, { samples: small.matches ? 0 : 2 });
  const back = new Scene(), face = new Scene();
  face.background = target.texture;
  const camera = new PerspectiveCamera(360 / Math.PI * Math.atan(53 / 240), 132 / 106, 150, 320);
  camera.position.z = 240;
  const ink = new Vector4(.14, .137, .17, 0);
  const wordRect = new Vector4(0, 0, 1, 1);
  const size = new Vector2();
  function material(cover: boolean) {
    return new ShaderMaterial({
      uniforms: {
        uWord: { value: word.texture }, uInside: { value: cover ? target.texture : null },
        uPrint: { value: print.texture }, uSize: { value: size },
        uWordRect: { value: wordRect }, uInk: { value: ink },
      },
      vertexShader: crystalVertex, fragmentShader: crystalFragment,
    });
  }
  const inside = material(false), outside = material(true);
  const { body, reels, cover } = buildCartridge(inside, outside);
  back.add(body, ...reels);
  face.add(cover);
  const intro = host.closest<HTMLElement>(".th-intro");
  const heading = intro?.querySelector<HTMLElement>(".th-word");
  const fallback = host.querySelector("svg");
  const readExit = () => Number(intro?.style.getPropertyValue("--exit")) || 0;
  // Initialise at the current cut when returning from a detail page.
  const input = new Vector3(0, 0, readExit()), lead = input.clone(), pose = input.clone();
  let alive = true, frame = 0, last = 0, time = 0, speed = 0, rotation = 0, failed = false;
  renderer.debug.onShaderError = () => { failed = true; };

  function point(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    input.x = 2 * event.clientX / window.innerWidth - 1;
    input.y = 1 - 2 * event.clientY / window.innerHeight;
  }
  function reset() { input.x = input.y = 0; }

  function resize() {
    if (!alive) return;
    const ratio = Math.min(2, Math.max(1.45, devicePixelRatio));
    const width = Math.max(1, Math.round(Math.min(host.clientWidth * ratio, small.matches ? 900 : 1536)));
    if (width !== size.x) {
      size.set(width, Math.round(width * 106 / 132));
      renderer.setSize(size.x, size.y, false);
      target.setSize(size.x, size.y);
    }
    if (heading) drawWord(word.ctx, heading, ink);
    word.texture.needsUpdate = true;
  }

  function alignWord() {
    if (!heading) return;
    const mark = heading.getBoundingClientRect(), crop = host.getBoundingClientRect();
    ink.w = Number(getComputedStyle(heading).opacity);
    if (!crop.width || !crop.height || !mark.width || !mark.height) {
      ink.w = 0;
      return;
    }
    wordRect.set(
      (mark.left - crop.left) / crop.width, (crop.bottom - mark.bottom) / crop.height,
      mark.width / crop.width, mark.height / crop.height,
    );
  }

  function render(now: number) {
    if (!alive) return;
    frame = requestAnimationFrame(render);
    if (now - last < (small.matches ? 32 : 16) && last) return;
    const dt = last ? Math.min(.075, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    // Two damped stages give the case inertia without overshooting its hit
    // area. CSS carries the page lift, the model turns about its own centre.
    input.z = readExit();
    lead.lerp(input, 1 - Math.exp(-dt * 16));
    pose.lerp(lead, 1 - Math.exp(-dt * 8));
    const { x, y, z: lift } = pose;
    const phase = time * .98;
    const heave = Math.sin(phase) + .16 * Math.sin(2 * phase - .6);
    const roll = Math.sin(phase - 1.18);
    back.rotation.set(
      -.383 - y * .102 + .042 * Math.sin(phase - .58) - 1.02 * lift,
      .305 + x * .135 + .047 * Math.sin(phase * .63 + .38) - .22 * lift,
      .337 + x * .025 + .019 * roll - .115 * lift, "ZXY",
    );
    back.position.set(
      .7 + x * .84 + .4 * roll,
      1.1 + 1.58 * heave + .54 * y,
      1.6 * Math.sin(phase - .85),
    );
    face.position.copy(back.position);
    face.quaternion.copy(back.quaternion);
    speed += ((running() ? 3.7 : 0) - speed) * (1 - Math.exp(-dt * 6));
    rotation += speed * dt;
    const wind = rotation + 2.1 * lift + .13 * x + .046 * Math.sin(phase - 1.55);
    reels[0].rotation.z = -wind;
    reels[1].rotation.z = .51 - wind * 18.52 / 16.12;
    try {
      alignWord();
      renderer.setRenderTarget(target);
      renderer.render(back, camera);
      renderer.setRenderTarget(null);
      renderer.render(face, camera);
      if (failed || gl?.isContextLost()) dispose();
    } catch {
      dispose();
    }
  }

  const observer = new ResizeObserver(resize);
  function dispose() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("pointermove", point);
    window.removeEventListener("blur", reset);
    document.removeEventListener("pointerleave", reset);
    canvas.removeEventListener("webglcontextlost", dispose);
    for (const mesh of [body, ...reels, cover]) mesh.geometry.dispose();
    for (const resource of [inside, outside, target, word.texture, print.texture, renderer]) resource.dispose();
    canvas.remove();
    if (fallback) fallback.style.visibility = "";
    if (!gl?.isContextLost()) renderer.forceContextLoss();
  }
  try {
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    canvas.addEventListener("webglcontextlost", dispose);
    host.append(canvas);
    silkScreen(print.ctx);
    resize();
    observer.observe(host);
    if (heading) observer.observe(heading);
    void document.fonts.ready.then(() => {
      if (!alive) return;
      silkScreen(print.ctx);
      print.texture.needsUpdate = true;
      resize();
    });
    window.addEventListener("pointermove", point, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("pointerleave", reset);
    if (fallback) fallback.style.visibility = "hidden";
    render(performance.now());
  } catch {
    dispose();
  }
  return dispose;
}
