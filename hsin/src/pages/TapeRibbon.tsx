import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { timelineProjects } from "./ProjectsPage";
import { createSplice } from "./glassSplice";
import { createRibbonGlass } from "./ribbonGlass";

type Three = typeof import("three");
type Knot = [x: number, y: number, depth: number, roll: number];

// Control cage in screen percentages, depth in hundredths of the short side.
// Keep the turns unwrapped in degrees so the same face travels through a cut.
const poses: Knot[][] = [
  // Leader rising from the left, with a slack fold just below the reel.
  [
    [-40, 86, -12, 32], [-3, 43, -12, 23], [12, 43, -8, -13], [27, 67, -6, -34],
    [23, 81, 2, -46], [6, 82, 7, -126], [13, 62, 10, -174], [30, 55, 5, -199],
    [50, 49, -7, -241],
    [65, 46, -9, -302], [72, 38, -5, -345], [78, 20, 5, -372], [88, 16, 10, -396],
    [92, 32, 12, -362], [98, 44, 4, -467], [109, 46, -4, -551], [140, 0, -8, -563],
  ],
  // The same strip feeds upward, orbiting the exhibit.
  [
    [24, 146, -10, 54], [21, 105, -8, 17], [27, 84, -6, -11], [49, 76, -3, -37],
    [69, 70, 4, -114], [70, 61, 10, -159], [61, 55, 9, -188], [44, 52, 3, -229],
    [32, 45, -5, -263],
    [31, 33, -11, -298], [39, 19, -13, -351], [57, 17, -7, -377], [69, 25, 3, -415],
    [73, 14, 6, -479], [65, 5, 4, -511], [56, -7, 0, -535], [55, -52, -7, -565],
  ],
  // A travelling wave with alternating crests above and below the label.
  [
    [35, 148, -8, 82], [61, 106, -7, 42], [68, 92, 0, 16], [62, 76, 5, -31],
    [38, 73, 8, -80], [29, 66, 7, -125], [31, 54, 2, -160], [46, 49, -4, -211],
    [62, 45, -8, -259],
    [73, 37, -9, -307], [70, 27, -6, -343], [58, 23, 5, -386], [40, 26, 9, -437],
    [32, 16, 14, -481], [37, 5, 10, -508], [50, -9, 2, -535], [62, -49, -5, -559],
  ],
  // A loose pleat on the return.
  [
    [60, 145, -9, 42], [70, 104, -8, 11], [70, 83, -5, -26], [48, 73, 0, -57],
    [33, 87, 8, -105], [29, 77, 12, -164], [36, 66, 6, -201], [49, 54, -2, -236],
    [61, 44, -7, -273],
    [66, 28, -11, -315], [61, 18, -9, -344], [44, 18, -2, -359], [36, 31, 5, -395],
    [30, 27, 11, -443], [34, 9, 12, -494], [43, -9, 6, -529], [47, -48, -6, -585],
  ],
  // The strip opens out and recedes into the upper bend.
  [
    [15, 150, 14, 35], [18, 105, 12, 12], [31, 78, 9, -42], [53, 76, 6, -76],
    [76, 81, 2, -127], [82, 69, 0, -168], [72, 59, -2, -198], [49, 57, -5, -235],
    [27, 48, -8, -277],
    [22, 36, -10, -310], [32, 28, -12, -341], [56, 29, -13, -393], [65, 20, -16, -457],
    [60, 10, -16, -492], [48, 6, -18, -530], [43, -8, -19, -559], [65, -47, -20, -585],
  ],
  // Unspool around the closing links.
  [
    [-35, 105, -9, 65], [-2, 68, -7, 14], [6, 33, -4, -6], [17, 21, 0, -55],
    [21, 33, 7, -105], [8, 58, 10, -136], [13, 75, 11, -192], [28, 75, 4, -220],
    [50, 73, -6, -256],
    [72, 78, -11, -287], [88, 66, -9, -333], [91, 42, -3, -375], [81, 21, 8, -421],
    [83, 13, 12, -462], [91, 11, 9, -493], [106, 25, 2, -540], [148, -21, -7, -570],
  ],
];

const spanCount = poses[0].length - 1;
const stepsPerSpan = 24;
const segments = spanCount * stepsPerSpan;
const lastPose = poses.length - 1;
const ringCount = timelineProjects.length;
const intervals = ringCount + 1;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

// The first and last cuts each get a full transition. Between them, traverse
// the middle curves forward, back and forward. The spline blend eases to a
// stop at each reversal, while the roll keeps travelling with the playhead.
function poseAt(cut: number) {
  if (cut <= 1) return cut;
  if (cut >= ringCount) return lastPose - (intervals - cut);
  const pass = 3 * (cut - 1) / (ringCount - 1);
  return 1 + (lastPose - 2) * (1 - Math.abs(pass % 2 - 1));
}

// Sample the uniform cubic B-splines just once. The two offscreen handles
// on each end let us interpolate the tangents as well as the positions.
function sample(knots: Knot[]) {
  const points = new Float32Array((segments + 1) * 4);
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * (knots.length - 3);
    const k = Math.min(Math.floor(u), knots.length - 4);
    const t = u - k;
    const s = 1 - t;
    for (let j = 0; j < 4; j++) {
      points[4 * i + j] = (
        s ** 3 * knots[k][j] + (4 - 6 * t * t + 3 * t ** 3) * knots[k + 1][j] +
        (4 - 6 * s * s + 3 * s ** 3) * knots[k + 2][j] + t ** 3 * knots[k + 3][j]
      ) / 6;
    }
  }
  return points;
}

const curves = poses.map((knots) => sample([knots[0], ...knots, knots[knots.length - 1]]));
const widths = [1, 1.25, 1.2, 1.26, 1.25, 0.8];
type Section = readonly [across: number, rise: number][];

// A compact, smooth bulge with a flat join at both ends.
const lobe = (s: number) => Math.max(0, 1 - s * s) ** 3;

function makeStrip() {
  const spine = new Float32Array((segments + 1) * 5);

  return (
    positions: Float32Array, section: Section, w: number, h: number,
    progress: number, time = 0, tension = 0, optics?: Float32Array,
  ) => {
    const cut = clamp(progress) * intervals;
    const frame = poseAt(cut);
    const key = Math.min(Math.floor(frame), lastPose - 1);
    const t = frame - key;
    const blend = smooth(t);
    // Feed the slack sideways while the winding reverses.
    const feed = Math.sin(Math.PI * blend) * (key === 1 ? 1 : key === 3 ? -1 : 0);
    const pull = Math.abs(feed) * (2 - Math.abs(feed));
    const a = curves[key];
    const b = curves[key + 1];
    const unit = Math.max(1, Math.min(w, h)) / 100;
    const opening = key === 0 ? 1 - blend : 0;
    const unwind = key === 0 ? Math.sin(Math.PI * blend) : 0;
    const portrait = clamp((1.14 - w / h) * 1.7) * opening;
    const exhibit = smooth(clamp(Math.min(cut, intervals-cut) * 1.32));
    const tall = w <= h;
    const orbit = cut * 1.32;
    const radius = (1 - .51 * exhibit) * (3.42 + 0.56 * portrait) * unit * mix(widths[key], widths[key + 1], blend);
    const vertical = Math.min(h, h * 0.89 + 0.14 * w) / 100;
    const turn = Math.sin(Math.PI * cut);
    const driftPhase = (cut - 1 + opening) * 0.62;
    for (let i = 0; i <= segments; i++) {
      const p = i * 5;
      const offset = i * 4;
      const s = i / stepsPerSpan;
      const phase = i / segments * Math.PI;
      // A swell travels out from each reel. Depth and roll lag the lift,
      // so a loose end keeps turning after the crest has passed through it.
      const distance = Math.abs(s - spanCount / 2);
      const slack = 1 - lobe(distance / 4);
      const wave = distance * 1.24 - time * 0.78 + driftPhase;
      const wake = Math.sin(distance * 2.32 - time * 1.13 + 0.6);
      const drift = Math.sin(wave - 0.94);
      const surge = tension * Math.sin(phase * 7 - time * 1.45);
      // Open up the bends on tall screens before they pinch at the crest.
      const leftArch = lobe((s - 1.67) / 1.84) * portrait;
      const rightArch = lobe((s - 11.65) / 1.85) * portrait;
      const widen = leftArch * (s - 1.67) * 0.094 + rightArch * (s - 11.65) * 0.062;
      // On the first turn the two ends reverse direction. Carry the loop
      // down and the free end out in an arc instead of folding them in place.
      const release = 1 - lobe(Math.max(0, s - 11.6) / 4.25);
      const lead = unwind * (0.28 * release + 0.116 * lobe((s - 6) / 4));
      const lift = unwind * (0.205 * release - 0.27 * lobe((s - 4.3) / 4));
      spine[p] = (mix(a[offset], b[offset], blend) - 50 + feed * 13 * Math.sin(phase * 3.65 - 0.6)) * w / 100 +
        w * (widen + lead) + unit * slack * (1.03 * drift + 0.33 * wake);
      spine[p + 1] = mix(
        50 - mix(a[offset + 1], b[offset + 1], blend), 126 * (i / segments - 0.5), pull,
      ) * vertical + h * (lift + portrait * 0.16 * lobe((s - 1.81) / 2.3) - 0.035 * rightArch) +
        unit * slack * (1.78 * Math.sin(wave) + 0.49 * wake + 2.85 * surge);
      spine[p + 2] = unit * (mix(a[offset + 2], b[offset + 2], blend) +
        slack * (2.65 * drift + 0.75 * wake + surge * 2.5));
      spine[p + 3] = mix(a[offset + 3], b[offset + 3], blend) * Math.PI / 180 -
        Math.PI * cut + turn * 0.87 * Math.cos(phase * 3.4 - 0.62) +
        slack * (0.29 * Math.sin(wave - 1.62) + 0.11 * wake + 0.48 * surge);
      // Curl the leader around the model, leaving the title and controls
      // on the clear side of the arc. Reuse the same centreline for shards.
      if (exhibit > 0) {
        const u = i / segments - .5;
        const angle = u * Math.PI * 2.54 + orbit * .48;
        const reach = Math.min(w * (tall ? .435 : .285), h * (tall ? .29 : .47));
        const x = w * (tall ? 0 : .15) + reach * (Math.cos(angle) + .12 * Math.sin(2 * angle + orbit) + u * .52);
        const y = (tall ? .157 : .005) * h + reach * (.52 * Math.sin(angle) + u * 1.1 + .12 * Math.cos(angle * 2 + orbit));
        const tail = smooth(clamp((Math.abs(u)-.32)/.18));
        spine[p] = mix(spine[p], x + w * tail * u * 1.96 + unit * (drift + surge), exhibit);
        spine[p+1] = mix(spine[p+1], y + h * tail * u * .58 + unit * (1.26*wake + surge), exhibit);
      }
      // Broader lenses on the two passes over the H and either side of
      // the high fold over the N. Keep the connecting runs thin.
      const u = s + 0.12 * drift;
      spine[p + 4] = (0.45 + opening * 0.55) * (
        lobe((u - 1.85) / 1.13) + lobe((u - 6.68) / 1.13) +
        lobe((u - 10.45) / 1.26) + 0.86 * lobe((u - 13) / 1.14)
      );
    }

    // Sweep a closed, flattened section around the 3D tangent. Both faces
    // and the narrow side are part of the same uninterrupted surface.
    let cursor = 0;
    let optical = 0;
    for (let i = 0; i <= segments; i++) {
      const p = i * 5;
      // The chord over six samples either side keeps the roll stable at a crease.
      const l = Math.max(0, i - 6) * 5;
      const r = Math.min(segments, i + 6) * 5;
      const dx = spine[r] - spine[l];
      const dy = spine[r + 1] - spine[l + 1];
      const dz = spine[r + 2] - spine[l + 2];
      const xy = Math.sqrt(dx * dx + dy * dy + (0.25 * unit) ** 2);
      const length = Math.sqrt(xy * xy + dz * dz);
      const cos = Math.cos(spine[p + 3]);
      const sin = Math.sin(spine[p + 3]);
      const swell = spine[p + 4];
      const width = radius * (1 + spine[p + 2] / unit * 0.013) * (1 + 0.66 * swell);
      // Ease the inner edge around a tight turn before it folds through itself.
      const ax = spine[p] - spine[l];
      const ay = spine[p + 1] - spine[l + 1];
      const bx = spine[r] - spine[p];
      const by = spine[r + 1] - spine[p + 1];
      const cross = ax * by - ay * bx;
      const curvatureSquared = 4 * cross * cross / ((ax * ax + ay * ay) * (bx * bx + by * by) * xy * xy + 1e-6);
      const half = width / Math.sqrt(1 + width * width * curvatureSquared);
      const aspect = 0.125 + 0.31 * swell + 0.10 * Math.abs(sin);
      // The print only needs the projected silhouette, including edge-on turns.
      const extent = optics ? 0 : Math.hypot(cos, aspect * sin);
      for (let j = 0; j < section.length; j++) {
        const v = section[j][0];
        const crown = aspect * section[j][1];
        const side = half * (optics ? v * cos - crown * sin : v * extent);
        const lift = optics ? half * (v * sin + crown * cos) : 0;
        if (optics) {
          optics[optical++] = half;
          optics[optical++] = swell;
          optics[optical++] = dx / xy;
          optics[optical++] = dy / xy;
        }
        positions[cursor++] = spine[p] - (dy * side + dx * lift * dz / length) / xy;
        positions[cursor++] = spine[p + 1] + (dx * side - dy * lift * dz / length) / xy;
        positions[cursor++] = spine[p + 2] + xy * lift / length;
      }
    }
  };
}

const section: Section = Array.from({ length: 32 }, (_, j) => {
  const a = j * Math.PI / 16;
  return [Math.sin(a), Math.cos(a)];
});

function createFoil(THREE: Three, canvas: HTMLCanvasElement) {
  const glass = createRibbonGlass(THREE, canvas);
  const geometry = new THREE.BufferGeometry();
  const count = (segments + 1) * section.length;
  const positions = new Float32Array(count * 3);
  const optics = new Float32Array(count * 4);
  const uv = new Float32Array(count * 2);
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j < section.length; j++) {
      const k = i * section.length + j;
      uv[k * 2] = section[j][0];
      uv[k * 2 + 1] = section[j][1];
      if (i) {
        const next = i * section.length + (j + 1) % section.length;
        const prev = k - section.length;
        indices.push(prev, k, next, next, next - section.length, prev);
      }
    }
  }
  const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  const profile = new THREE.BufferAttribute(optics, 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute("position", position);
  geometry.setAttribute("profile", profile);
  geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(count * 3), 3)
    .setUsage(THREE.DynamicDrawUsage));

  const mesh = new THREE.Mesh(geometry, glass.material);
  mesh.frustumCulled = false;
  const sweep = makeStrip();
  return {
    mesh, positions,
    update(w: number, h: number, progress: number, time: number, tension: number) {
      const focus = smooth(clamp(Math.min(progress, 1 - progress) * intervals));
      glass.align(w, h, focus);
      sweep(positions, section, w, h, progress, time, tension, optics);
      position.needsUpdate = true;
      profile.needsUpdate = true;
      geometry.computeVertexNormals();
    },
    dispose() {
      geometry.dispose();
      glass.dispose();
    },
  };
}

function mountRibbon(
  THREE: Three, canvas: HTMLCanvasElement, progress: () => number, show: (ready: boolean) => void,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  const foil = createFoil(THREE, canvas);
  const stage = canvas.closest<HTMLElement>(".th-stage")!;
  const splice = createSplice(THREE, stage, renderer);
  scene.add(foil.mesh, splice.mesh);

  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let time = 0;
  let previous = progress();
  let tension = 0;
  let velocity = 0;
  let inView = true;
  let ready = false;
  let failed = false;

  function resize() {
    splice.clear();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width && height) {
      const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1.35), 2, Math.sqrt(2_750_000 / (width * height)));
      renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.position.z = Math.min(width, height);
      camera.far = camera.position.z * 2;
      camera.updateProjectionMatrix();
    }
    resume();
  }

  function resume() {
    cancelAnimationFrame(frame);
    last = 0;
    if (width && height && inView && !failed && !document.hidden && !context?.isContextLost()) {
      frame = requestAnimationFrame(draw);
    }
  }

  function draw(now: number) {
    const value = progress();
    const elapsed = now - last;
    // Spend less on the slow idle motion, but never drop a scroll update.
    if (last && elapsed < 30 && value === previous && Math.abs(velocity) < 0.05) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = last ? Math.min(elapsed / 1000, 0.05) : 0;
    last = now;
    time += dt;
    // Only the flutter has inertia. The path itself follows the playhead exactly.
    const travel = (value - previous) * intervals;
    velocity += Math.max(-0.2, Math.min(0.2, travel)) * 27;
    velocity -= dt * (120 * tension + 15 * velocity);
    tension = Math.max(-1, Math.min(1, tension + velocity * dt));
    previous = value;
    try {
      foil.update(width, height, value, time, tension);
      splice.update(value * intervals, ringCount, foil.positions, section.length * 3);
      foil.mesh.material.depthWrite = !splice.mesh.visible;
      renderer.render(scene, camera);
      if (!failed && splice.mesh.visible && !stage.hasAttribute("data-splicing")) stage.dataset.splicing = "";
    } catch {
      fail();
    }
    if (failed) return;
    if (!ready) {
      ready = true;
      show(true);
    }
    frame = requestAnimationFrame(draw);
  }

  function lost() {
    cancelAnimationFrame(frame);
    splice.clear();
    ready = false;
    show(false);
  }

  function fail() {
    failed = true;
    lost();
  }
  renderer.debug.onShaderError = fail;
  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    resume();
  });
  size.observe(canvas);
  visibility.observe(canvas);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", resume);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", resize);
  resize();

  return () => {
    inView = false;
    cancelAnimationFrame(frame);
    size.disconnect();
    visibility.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", resume);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", resize);
    splice.dispose();
    foil.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}

const layer = {
  position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none",
} as const;

const reflections: [offset: number, tint: string, opacity: number][] = [
  [0, "#96b5d6", 0.47], [0.09, "#d2f3ff", 0.33], [0.156, "#b4a3d8", 0.49],
  [0.19, "#5e507c", 0.52], [0.217, "#e3ecff", 0.53], [0.224, "#ffffff", 0.94],
  [0.249, "#edd4f0", 0.42], [0.34, "#a3d6e7", 0.47], [0.46, "#99a3c9", 0.31],
  [0.52, "#eeedf9", 0.48], [0.59, "#c4c8e8", 0.37], [0.65, "#81759e", 0.51],
  [0.674, "#eccfee", 0.43], [0.71, "#accde3", 0.41], [0.81, "#f3eef8", 0.53],
  [0.822, "#ffffff", 0.91], [0.86, "#988fb9", 0.59], [0.98, "#bef1f3", 0.42],
];

// Reuse the rolled tape's projected edges for the initial print, reduced motion
// and WebGL loss. Paint short spans back to front so the loops can cross.
const RibbonPrint = memo(function RibbonPrint({ progress }: { progress: number }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [[w, h], setSize] = useState(() => [window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const parent = svg.current?.parentElement;
    if (!parent || !window.ResizeObserver) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width && contentRect.height) setSize([contentRect.width, contentRect.height]);
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, []);

  const rails: Section = [[-1, 0], [-0.92, 0], [-0.82, 0], [0.92, 0], [1, 0]];
  const stride = rails.length * 3;
  const points = new Float32Array((segments + 1) * stride);
  makeStrip()(points, rails, w, h, progress);
  const spans = Array.from({ length: spanCount }, (_, i) => {
    const start = i * stepsPerSpan;
    const end = start + stepsPerSpan;
    const paths = rails.map((_, j) => {
      const line = [];
      for (let row = start; row <= end; row += 2) {
        const k = row * stride + j * 3;
        line.push(`${(w / 2 + points[k]).toFixed(1)},${(h / 2 - points[k + 1]).toFixed(1)}`);
      }
      return j === rails.length - 1 ? line.reverse().join(" ") : line.join(" ");
    });
    const mid = (start + end) / 2 * stride;
    const depth = (points[mid + 2] + points[mid + stride - 1]) / 2;
    return { paths, depth, i };
  });
  return (
    <svg ref={svg} style={layer} aria-hidden="true" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={w * 0.12} y1={h * 0.97} x2={w * 0.91} y2={h * 0.11}>
          {reflections.map(([offset, tint, alpha]) => (
            <stop key={offset} offset={offset} stopColor={tint} stopOpacity={alpha} />
          ))}
        </linearGradient>
      </defs>
      {spans.sort((a, b) => a.depth - b.depth).map(({ paths, i }) => (
        <g key={i} fill="none" strokeLinejoin="round">
          <path d={`M${paths[0]} L${paths[4]} Z`} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth=".7" />
          <path d={`M${paths[0]} M${paths[4]}`} stroke="#746891" strokeOpacity=".58" strokeWidth=".85" />
          <path d={`M${paths[1]} M${paths[3]}`} stroke="#fff" strokeOpacity=".93" strokeWidth="1" />
          <path d={`M${paths[2]}`} stroke="#ca9fcd" strokeOpacity=".34" strokeWidth="1.15" />
        </g>
      ))}
    </svg>
  );
});

const motionQuery = "(prefers-reduced-motion: reduce)";

export function TapeRibbon({ progress }: { progress: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const value = useRef(progress);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);

  useLayoutEffect(() => { value.current = progress; }, [progress]);

  useEffect(() => {
    const media = window.matchMedia(motionQuery);
    const change = () => {
      setReady(false);
      setReduced(media.matches);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced || !window.WebGL2RenderingContext || !window.ResizeObserver || !window.IntersectionObserver) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    import("three").then(THREE => {
      if (!disposed) stop = mountRibbon(THREE, el, () => value.current, setReady);
    }).catch(() => {
      if (!disposed) setReady(false);
    });
    return () => {
      disposed = true;
      stop?.();
    };
  }, [reduced]);

  const pose = reduced ? Math.round(progress * intervals) / intervals : progress;
  return (
    <>
      {!reduced && (
        <canvas ref={canvas} style={{ ...layer, visibility: ready ? "visible" : "hidden" }} aria-hidden="true" />
      )}
      {!ready && <RibbonPrint progress={pose} />}
    </>
  );
}
