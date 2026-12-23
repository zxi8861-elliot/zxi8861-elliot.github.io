import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

type Point = [number, number];
const { PI, sin, cos } = Math;

// Profiles run up the outside and return through the bore. The optical axis
// stays at local x = y = 0 for both the glass and the aperture shaders.
function turn(profile: Point[], segments = 112) {
  return new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), segments)
    .rotateX(PI / 2);
}

function join(parts: THREE.BufferGeometry[]) {
  const result = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return result;
}

function focusGrip() {
  // Cut the grooves into the sleeve itself. Taper both ends of each flute
  // into a smooth shoulder instead of attaching individual teeth.
  const cuts = [0, .006, .036, .043, .036, .006];
  const profile: Point[] = [
    [1.58, 1.075], [1.625, 1.105], [1.64, 1.14], [1.64, 1.18],
    [1.64, 1.51], [1.64, 1.55], [1.625, 1.585], [1.58, 1.61],
  ];
  const grip = turn(profile, 96 * cuts.length);
  const p = grip.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const row = i % profile.length;
    if (row < 2 || row > 5) continue;
    const cut = cuts[Math.floor(i / profile.length) % cuts.length];
    const scale = 1 - cut * (row === 2 || row === 5 ? .3 : 1) / 1.64;
    p.setXY(i, p.getX(i) * scale, p.getY(i) * scale);
  }
  grip.computeVertexNormals();
  return grip;
}

function irisLeaf() {
  // The trailing fifth slips underneath the next blade, including at the
  // last seam. The curved cutting edges form a slightly rounded octagon.
  const leaf = new THREE.PlaneGeometry(1, 1, 18, 14);
  const p = leaf.getAttribute("position");
  const uv = leaf.getAttribute("uv");
  for (let j = 0; j < p.count; j++) {
    const u = uv.getX(j), t = 1 - uv.getY(j);
    const sweep = u * 1.21;
    const angle = PI / 4 * sweep - t * (1.52 - .66 * t);
    const opening = .405 / cos((sweep - .5) * PI / 4 * .87);
    const r = opening + (.966 - opening) * t;
    const edge = (u === 0 ? .012 : 0) + (t === 0 ? .009 : 0);
    const z = 1.728 - .065 * u + .014 * sin(PI * t) - edge;
    p.setXYZ(j, r * cos(angle), r * sin(angle), z);
  }
  leaf.computeVertexNormals();
  return leaf;
}

function frontElement() {
  // Positive meniscus with a short ground edge and a shallower rear curve.
  const profile: Point[] = [];
  for (let i = 0; i <= 10; i++) {
    const r = i * .103;
    profile.push([r, 1.996 - .08 * r * r]);
  }
  profile.push([1.04, 1.922], [1.04, 1.949]);
  for (let i = 22; i >= 0; i--) {
    const r = 1.032 * i / 22;
    profile.push([r, .13 + Math.sqrt(2.1 ** 2 - r * r)]);
  }
  return turn(profile);
}

// Single-line cuts in the flat black retaining ring, in sixths of cap height.
const glyphs: Record<string, string> = {
  "0": "103041453616050110",
  "1": "042620 1030",
  "2": "05163645440040",
  "3": "05163645443323 334241301001",
  "5": "460603334241301001",
  "8": "13040516364544331302011030414233",
  "m": "0004 03142320 23344340",
  ".": "2021",
  ":": "2122 2425",
  "∞": "030415254352627374655533221203",
};

function engravings() {
  const positions: number[] = [];
  const indices: number[] = [];
  // Flush narrow strips keep all the type and graduations in one draw.
  function stroke(a: number, r: number, x: number, y: number, X: number, Y: number, width: number) {
    const offset = positions.length / 3;
    const half = .5 * width / Math.hypot(X - x, Y - y);
    const dx = (X - x) * half, dy = (Y - y) * half;
    function vertex(s: number, t: number) {
      positions.push(s * cos(a) - (r + t) * sin(a), s * sin(a) + (r + t) * cos(a), 2.037);
    }
    vertex(x - dx + dy, y - dy - dx);
    vertex(X + dx + dy, Y + dy - dx);
    vertex(X + dx - dy, Y + dy + dx);
    vertex(x - dx - dy, y - dy + dx);
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
  }
  function label(text: string, angle: number, radius: number, unit: number) {
    const advance: number[] = [...text].map(c => c === "." || c === ":" ? 3 : c === " " ? 4 : 6.5);
    let x = -advance.reduce((a, b) => a + b) / 2;
    for (const [i, c] of [...text].entries()) {
      const a = angle - (x + advance[i] / 2) * unit / radius;
      x += advance[i];
      if (c === " ") continue;
      for (const path of glyphs[c].split(" ")) {
        const center = c === "∞" ? 3.5 : 2;
        const v = [...path].map((n, j) => (+n - (j % 2 ? 3 : center)) * unit);
        for (let j = 0; j < v.length - 2; j += 2) {
          stroke(a, radius, v[j], v[j + 1], v[j + 2], v[j + 3], unit * .92);
        }
      }
    }
  }
  label("35 mm  1:2.8", 0, 1.282, .026);
  const scale = ["∞", "5", "3", "2", "1.5", "1", "0.8"];
  for (let i = -15; i <= 15; i++) {
    const a = PI + i * .064;
    const major = i % 5 === 0;
    stroke(a, 1.399, 0, 0, 0, major ? -.079 : -.036, major ? .022 : .012);
    if (major) label(scale[3 + i / 5], a - PI, -1.222, .018);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Two split screw heads. The gap between the halves exposes the black seat.
  const caps = [geometry];
  for (const side of [-1, 1]) {
    for (const angle of [0, PI]) {
      const cap = new THREE.Shape();
      cap.absarc(0, 0, .055, .19, PI - .19, false);
      caps.push(new THREE.ShapeGeometry(cap, 8).rotateZ(angle + side * .61)
        .translate(side * 1.283, 0, 2.042));
    }
  }
  return join(caps);
}

export function addLens(k: CameraKit): void {
  const lens = new THREE.Group();
  lens.position.set(.45, -.30, 0);
  k.root.add(lens);

  // Bayonet foot, clear spacer and inset glass between the two controls.
  k.add(join([
    turn([[1.69,.47],[1.747,.49],[1.77,.53],[1.77,.625],[1.75,.656],[1.70,.68],
      [1.535,.68],[1.517,.64],[1.517,.47],[1.69,.47]]),
    turn([[1.565,.72],[1.688,.75],[1.71,.78],[1.71,.888],[1.69,.913],
      [1.56,.93],[1.56,.74],[1.565,.72]]),
    turn([[1.502,1.651],[1.573,1.66],[1.59,1.675],[1.59,1.732],
      [1.563,1.756],[1.502,1.756],[1.502,1.651]]),
  ]), "clear", 0, 0, 0, lens);

  k.add(join([
    turn([[1.50,.47],[1.50,.69],[1.55,.72],[1.55,.94],[1.613,.957],[1.62,1.02],
      [1.595,1.047],[1.565,1.052],[1.565,1.623],[1.486,1.65],[1.486,1.764],
      [1.535,1.78],[1.535,1.947],[1.47,1.981],[1.443,2.016],[1.42,2.032],
      [1.138,2.032],[1.114,2.01],[1.10,1.962],[1.10,1.851],[.974,1.79],
      [.974,1.548],[1.39,1.42],[1.39,.47],[1.50,.47]]),
    turn([[.971,1.776],[.92,1.776],[.898,1.754],[.971,1.75],[.971,1.776]]),
    turn([[.971,1.55],[.971,1.61],[.59,1.61],[.59,1.57],[.971,1.55]]),
  ]), "ink", 0, 0, 0, lens);

  k.add(join([
    focusGrip(),
    ...[-1, 1].map(side => turn([[.077,2.033],[.074,2.045],[.064,2.05],[.058,2.04]], 32)
      .translate(side * 1.283, 0, 0)),
    turn([[1.552,.685],[1.713,.688],[1.713,.715],[1.552,.715],[1.552,.685]]),
    turn([[1.54,1.797],[1.57,1.817],[1.57,1.93],[1.543,1.958],[1.54,1.797]]),
    turn([[1.09,1.86],[1.09,1.993],[1.078,2.022],[1.054,2.022],[1.046,1.997],
      [1.046,1.898],[1.018,1.89],[1.018,1.862],[.97,1.862],[.97,1.834],
      [.924,1.834],[.908,1.803],[.968,1.8],[1.09,1.86]]),
  ]), "smoke", 0, 0, 0, lens);

  k.add(engravings(), "alloy", 0, 0, 0, lens);
  k.add(turn([[.69,1.48],[.69,1.56],[.55,1.536],[.39,1.504],[.2,1.484],[0,1.478]]),
    "pupil", 0, 0, 0, lens);
  // Preserve the per-blade UVs for the anisotropic grain in a single draw.
  const blade = irisLeaf();
  const blades = Array.from({ length: 8 }, (_, i) => i ? blade.clone().rotateZ(i * PI / 4) : blade);
  k.add(join(blades), "iris", 0, 0, 0, lens);

  // Only this narrow lip and the objective sample the internal render.
  k.add(turn([[1.552,1.959],[1.551,1.992],[1.524,2.028],[1.487,2.04],
    [1.465,2.025],[1.465,1.997],[1.552,1.959]]), "rim", 0, 0, 0, lens);
  k.add(frontElement(), "optic", 0, 0, 0, lens);
}
