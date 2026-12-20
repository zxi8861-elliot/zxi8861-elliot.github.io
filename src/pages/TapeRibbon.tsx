import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

type Three = typeof import("three");
type Knot = [x: number, y: number, depth: number, roll: number];

// Control cage in screen percentages, depth in hundredths of the short side.
// Keep the turns unwrapped in degrees so the same face travels through a cut.
const poses: Knot[][] = [
  // Leader coming out of the cassette
  [
    [-12, 70, -18, 95], [0, 55, -17, 47], [13, 56, -14, 1], [29, 69, -10, -47],
    [23, 82, -2, -64], [8, 84, 5, -96], [11, 69, 10, -125], [34, 63, 4, -211],
    [50, 54, -10, -299],
    [61, 46, -7, -407], [67, 31, 6, -480], [75, 19, 11, -537], [85, 17, 5, -585],
    [92, 24, -7, -645], [93, 37, -13, -718], [99, 43, -3, -766], [112, 36, 6, -803],
  ],
  // Heara — an inclined orbit, with the return above the far arc
  [
    [-12, 86, -16, 30], [8, 74, -12, -20], [32, 55, -11, -77], [61, 61, -7, -153],
    [85, 51, 1, -196], [99, 30, 7, -236], [89, 15, 1, -312], [69, 14, -10, -341],
    [49, 21, -17, -369],
    [27, 34, -11, -406], [8, 51, -2, -471], [2, 70, 9, -527], [22, 83, 14, -563],
    [45, 79, 8, -594], [66, 60, 3, -672], [87, 28, -7, -718], [113, 13, -12, -753],
  ],
  // Avora — a low attack, then progressively higher peaks
  [
    [-12, 64, -11, 55], [0, 52, -5, 15], [6, 32, 3, -54], [11, 35, 10, -106],
    [16, 95, 0, -206], [23, 68, -7, -185], [28, -7, -9, -231], [36, 50, 6, -321],
    [49, 67, 9, -378],
    [62, 55, -4, -419], [69, -4, -10, -473], [75, 32, -7, -521], [79, 96, 4, -602],
    [85, 66, 12, -653], [92, 18, 3, -724], [98, 44, -8, -757], [112, 56, -9, -779],
  ],
  // Three folded leaves
  [
    [-12, 28, -4, 65], [3, 15, 4, -9], [10, 15, 10, -60], [11, 17, 13, -121],
    [21, 76, -8, -159], [23, 80, -11, -236], [27, 80, -13, -302], [42, 24, 2, -343],
    [47, 15, 12, -400],
    [50, 16, 10, -480], [66, 75, -10, -529], [69, 77, -14, -576], [73, 77, -10, -674],
    [87, 20, 8, -700], [89, 16, 11, -768], [92, 19, 7, -806], [112, 47, -15, -849],
  ],
  // A winding road receding into the distance
  [
    [-12, 91, 34, -14], [5, 76, 29, -28], [28, 72, 23, -42], [58, 78, 19, -65],
    [86, 78, 13, -96], [103, 63, 9, -141], [77, 52, 5, -168], [49, 56, -2, -222],
    [24, 55, -4, -269],
    [1, 43, -7, -297], [15, 24, -9, -355], [41, 33, -12, -386], [69, 38, -15, -444],
    [76, 27, -18, -516], [52, 12, -22, -574], [91, 20, -24, -687], [112, 13, -25, -728],
  ],
  // Tail curling away from the centre
  [
    [-12, 36, -8, 70], [3, 24, 1, 28], [12, 18, 7, -7], [14, 25, 13, -55],
    [7, 49, 10, -120], [4, 68, -2, -173], [11, 81, -14, -250], [26, 74, -9, -318],
    [50, 75, -8, -367],
    [74, 76, -13, -420], [91, 71, -14, -488], [96, 54, -1, -529], [86, 27, 10, -582],
    [87, 17, 14, -630], [94, 15, 6, -697], [97, 23, -9, -748], [112, 38, -17, -786],
  ],
];

const spanCount = poses[0].length - 1;
const stepsPerSpan = 28;
const segments = spanCount * stepsPerSpan;
const lastPose = poses.length - 1;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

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
const widths = [1, 0.68, 0.7, 0.92, 0.77, 0.86];

function makeStrip() {
  const spine = new Float32Array((segments + 1) * 4);

  return (
    positions: Float32Array, crossSection: number[], w: number, h: number,
    progress: number, time = 0, tension = 0,
  ) => {
    const frame = clamp(progress) * lastPose;
    const key = Math.min(Math.floor(frame), lastPose - 1);
    const t = frame - key;
    const blend = t * t * (3 - 2 * t);
    const a = curves[key];
    const b = curves[key + 1];
    const unit = Math.min(w, h) / 100;
    const radius = 5 * unit * mix(widths[key], widths[key + 1], blend);
    const vertical = Math.min(h, h * 0.89 + 0.14 * w) / 100;
    for (let i = 0; i <= segments; i++) {
      const offset = i * 4;
      const phase = i / segments * Math.PI;
      const sway = Math.sin(phase * 5 - time * 0.74);
      const flutter = Math.sin(phase * 9 + time * 1.09);
      spine[offset] = (mix(a[offset], b[offset], blend) - 50) * w / 100;
      spine[offset + 1] = (50 - mix(a[offset + 1], b[offset + 1], blend)) * vertical +
        unit * (sway * 0.65 + flutter * (0.16 + tension * 2.4));
      spine[offset + 2] = unit * (mix(a[offset + 2], b[offset + 2], blend) + flutter * 0.75);
      spine[offset + 3] = mix(a[offset + 3], b[offset + 3], blend) * Math.PI / 180 +
        flutter * 0.052 + sway * (0.096 + tension * 0.28);
    }

    // Rotate a slightly cambered foil cross-section around the true 3D tangent.
    let cursor = 0;
    for (let i = 0; i <= segments; i++) {
      const p = i * 4;
      // The chord over six samples either side keeps the roll stable at a crease.
      const l = Math.max(0, i - 6) * 4;
      const r = Math.min(segments, i + 6) * 4;
      const dx = spine[r] - spine[l];
      const dy = spine[r + 1] - spine[l + 1];
      const dz = spine[r + 2] - spine[l + 2];
      const xy = Math.sqrt(dx * dx + dy * dy + (0.25 * unit) ** 2);
      const length = Math.sqrt(xy * xy + dz * dz);
      const cos = Math.cos(spine[p + 3]);
      const sin = Math.sin(spine[p + 3]);
      const width = radius * (1 + spine[p + 2] / unit * 0.014);
      // Ease the inner edge around a tight turn before it folds through itself.
      const ax = spine[p] - spine[l];
      const ay = spine[p + 1] - spine[l + 1];
      const bx = spine[r] - spine[p];
      const by = spine[r + 1] - spine[p + 1];
      const cross = ax * by - ay * bx;
      const curvatureSquared = 4 * cross * cross / ((ax * ax + ay * ay) * (bx * bx + by * by) * xy * xy + 1e-6);
      const half = width / Math.sqrt(1 + width * width * curvatureSquared);
      for (const v of crossSection) {
        const crown = 0.043 * (1 - v * v);
        const side = half * (v * cos - crown * sin);
        const lift = half * (v * sin + crown * cos);
        positions[cursor++] = spine[p] - (dy * side + dx * lift * dz / length) / xy;
        positions[cursor++] = spine[p + 1] + (dx * side - dy * lift * dz / length) / xy;
        positions[cursor++] = spine[p + 2] + xy * lift / length;
      }
    }
  };
}

const vertexShader = /* glsl */ `
  uniform float scale;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec2 vTape;

  void main() {
    vPoint = position * scale;
    vNormal = normal;
    vTape = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec2 vTape;

  float strip(float d, float radius, float blur) {
    return 1.0 - smoothstep(radius - blur, radius + blur, abs(d));
  }

  // An analytic studio reflected in the foil. Narrow cards, broad softboxes
  // and black flags share the same reflected direction; no texture fetches.
  float studio(vec3 ray) {
    float sky = ray.y + 0.23 * ray.x - 0.13 * ray.z;
    float side = ray.x - 0.38 * ray.y + 0.18 * ray.z;
    float light = 0.017 + 1.25 * strip(sky - 0.21, 0.34, 0.3)
                         + 0.70 * strip(sky + 0.78, 0.19, 0.18);
    light *= 1.0 - 0.96 * strip(side - 0.6, 0.12, 0.045);
    light += 2.8 * strip(side + 0.19, 0.13, 0.12);
    light += 7.5 * strip(sky - 0.67, 0.105, 0.055);
    light += 8.0 * strip(sky - 0.85, 0.018, 0.016);
    light += 9.0 * strip(side - 0.82, 0.038, 0.036);
    light += 3.5 * strip(side + 0.87, 0.077, 0.07);
    return light;
  }

  float grain(float n) {
    return fract(52.982 * fract(n * 0.06711 + 0.113 * floor(n * 0.13))) - 0.5;
  }

  void main() {
    vec3 eye = normalize(vec3(0.0, 0.0, 2.6) - vPoint);
    vec3 n = normalize(vNormal);
    n = faceforward(n, -eye, n);
    float nv = clamp(dot(n, eye), 0.001, 1.0);
    float v = vTape.y;
    float px = max(fwidth(v), 0.0001);
    float brush = grain(floor(v * 32.0)) * (1.0 - smoothstep(0.028, 0.092, px));
    brush += grain(floor(v * 73.0)) * (1.0 - smoothstep(0.012, 0.052, px));
    vec3 reflected = reflect(-eye, n);
    vec3 ray = normalize(reflected + vPoint * 0.32);
    ray.y += brush * 0.009;
    float radiance = studio(ray);

    // Cobalt conductor with a dielectric top film. Schlick Fresnel and a
    // GGX key light give fast, white grazing highlights on the rolled face.
    float grazing = pow(1.0 - nv, 5.0);
    vec3 f0 = vec3(0.003, 0.027, 0.98);
    vec3 metal = mix(f0, vec3(1.0), grazing);
    float coat = 0.009 + 0.991 * grazing;
    vec3 light = normalize(vec3(-0.44, 0.73, 0.72));
    vec3 halfway = normalize(eye + light);
    float nh = max(0.0, dot(n, halfway));
    float nl = max(0.0, dot(n, light));
    float a2 = 0.008;
    float denom = nh * nh * (a2 - 1.0) + 1.0;
    float D = a2 / (3.141593 * denom * denom);
    float visibility = 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2)
                              + nv * sqrt(nl * nl * (1.0 - a2) + a2), 0.001);
    vec3 color = radiance * (metal + coat * vec3(0.64, 0.84, 1.0));
    color += vec3(0.90, 0.95, 1.0) * smoothstep(7.1, 11.0, radiance) * 0.65;
    color += vec3(0.84, 0.9, 1.0) * D * visibility * nl;
    color += vec3(0.14, 0.33, 1.3) * strip(v - 0.68, 0.018, 0.13);
    color += vec3(0.45, 0.61, 1.0) * strip(v + 0.81, 0.026, 0.1);
    color *= (0.84 + vPoint.z * 1.4) * (1.0 + brush * 0.24);

    // Fine-cut edge, a polished lip and one recessed track on each face.
    float d = 1.0 - abs(v);
    float aa = px * 0.65;
    float rim = max(0.05, px * 1.65);
    color *= 0.07 + 0.93 * smoothstep(rim - aa, rim + aa, d);
    color += vec3(0.59, 0.74, 1.0) * (0.34 + 0.32 * radiance)
           * strip(d - rim, 0.018, aa);
    color *= 1.0 - 0.55 * strip(d - 0.096, 0.011, aa);
    color += vec3(0.13, 0.2, 0.4) * strip(d - 0.122, 0.007, aa);

    color = color / (1.02 + 0.69 * color);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const section = [-1, -0.96, -0.8, -0.5, 0, 0.5, 0.8, 0.96, 1];

function createFoil(THREE: Three) {
  const geometry = new THREE.BufferGeometry();
  const count = (segments + 1) * section.length;
  const positions = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j < section.length; j++) {
      const k = i * section.length + j;
      uv[k * 2] = i / segments;
      uv[k * 2 + 1] = section[j];
      if (i && j) {
        const prev = k - section.length;
        indices.push(prev - 1, k - 1, k, k, prev, prev - 1);
      }
    }
  }
  const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(count * 3), 3)
    .setUsage(THREE.DynamicDrawUsage));

  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, side: THREE.DoubleSide,
    uniforms: { scale: { value: 1 } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const sweep = makeStrip();
  return {
    mesh,
    update(w: number, h: number, progress: number, time: number, tension: number) {
      material.uniforms.scale.value = 1 / Math.min(w, h);
      sweep(positions, section, w, h, progress, time, tension);
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
    dispose() {
      geometry.dispose();
      material.dispose();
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
  const foil = createFoil(THREE);
  scene.add(foil.mesh);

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
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width && height) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2_500_000 / (width * height)));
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
    velocity += Math.max(-0.04, Math.min(0.04, value - previous)) * 135;
    velocity -= dt * (120 * tension + 15 * velocity);
    tension = Math.max(-1, Math.min(1, tension + velocity * dt));
    previous = value;
    foil.update(width, height, value, time, tension);
    try {
      renderer.render(scene, camera);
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
    foil.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}

const layer = {
  position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none",
} as const;

const reflections = [
  "#060a24", "#1d37b0", "#3c67ff", "#c9e3ff", "#536ffc", "#0b25cf", "#03092d", "#111e5b",
  "#1b3fff", "#537dfa", "#faffff", "#1629a4", "#060a24",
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

  const rails = [-1, -0.93, -0.79, 0.93, 1];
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
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x2={w * 0.24} y2={h * 0.09} spreadMethod="reflect">
          {reflections.map((color, i) => (
            <stop key={i} offset={i / (reflections.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      {spans.sort((a, b) => a.depth - b.depth).map(({ paths, i }) => (
        <g key={i} fill="none" strokeLinejoin="round">
          <path d={`M${paths[0]} L${paths[4]} Z`} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth=".7" />
          <path d={`M${paths[0]} M${paths[4]}`} stroke="#03072b" />
          <path d={`M${paths[1]} M${paths[3]}`} stroke="#e4f5ff" strokeOpacity=".85" strokeWidth=".8" />
          <path d={`M${paths[2]}`} stroke="#93beff" strokeOpacity=".48" strokeWidth="1.5" />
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

  const pose = reduced ? Math.round(progress * lastPose) / lastPose : progress;
  return (
    <>
      {!reduced && (
        <canvas ref={canvas} style={{ ...layer, visibility: ready ? "visible" : "hidden" }} aria-hidden="true" />
      )}
      {!ready && <RibbonPrint progress={pose} />}
    </>
  );
}
