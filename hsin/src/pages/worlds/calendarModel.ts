import * as THREE from "three";
import type { CameraKit } from "./cameraGlass";

const { PI, sin, cos, sqrt, SQRT1_2 } = Math;
const turn = PI * 2;
const hinge = 2.18, lean = .29, radius = .61, pitch = .49;
const banks = [-2.07, 2.07];
const holes = banks.flatMap(bank => [-1.5, -.5, .5, 1.5].map(i => bank + pitch * i));
const wire = .056;
const right = 3.46, bottom = -4.38, fold = 1.76, thickness = .032;

// Both easel faces use the binding axis as their local origin. The bottom
// of a circular turn meets sheets at different heights through the stack.
function punch(shape: THREE.Shape, z: number, bore: number) {
  const y = -sqrt(radius * radius - z * z);
  for (const x of holes) {
    shape.holes.push(new THREE.Path().absarc(x, y, bore, 0, turn, true));
  }
  return shape;
}

function outline(x: number, low: number, high: number, r: number, cut = 0) {
  const s = new THREE.Shape();
  s.absarc(x - r, high - r, r, 0, PI / 2);
  s.absarc(r - x, high - r, r, PI / 2, PI);
  s.absarc(r - x, low + r, r, PI, 1.5 * PI);
  if (cut) s.lineTo(x - cut, low).lineTo(x, low + cut);
  else s.absarc(x - r, low + r, r, 1.5 * PI, turn);
  s.closePath();
  return s;
}

function casting(shape: THREE.Shape, d: number, lip: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: d - 2 * lip, bevelSize: lip, bevelThickness: lip,
    bevelSegments: lip > .02 ? 4 : 2, curveSegments: 10,
  }).translate(0, 0, lip - d / 2);
}

// Advance the wire on the exposed crown only, leaving a circular return
// through both boards. Each free end terminates in a rounded cut.
class Coil extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number, point = new THREE.Vector3()) {
    const u = 4 * t;
    const top = Math.round(u);
    const step = THREE.MathUtils.smoothstep(u - top, -.175, .175);
    return point.set(pitch * (top + step - 2.5), radius * cos(turn * u), radius * sin(turn * u));
  }
}

function binding(k: CameraKit) {
  const path = new Coil();
  const spiral = new THREE.TubeGeometry(path, 288, wire, 14, false);
  const end = new THREE.SphereGeometry(wire, 14, 10);
  for (const x of banks) {
    k.add(spiral, "ink", x, hinge);
    for (const t of [0, 1]) {
      const p = path.getPoint(t);
      k.add(end, "ink", x + p.x, hinge + p.y, p.z);
    }
  }
}

function easel(k: CameraKit) {
  const depth = .19, length = 4.96, lip = .045;
  const panel = casting(punch(outline(3.64, lip - length, .235, .13), depth, .203), .17, lip);
  // Mill both feet flat where the inclined stock seats on the plinth.
  const p = panel.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < -length + .24) p.setY(i, p.getY(i) - p.getZ(i) * Math.tan(lean));
  }
  panel.computeVertexNormals();
  const front = new THREE.Group();
  for (const rear of [true, false]) {
    const side = rear ? new THREE.Group() : front;
    side.position.y = hinge;
    side.rotation.set(-lean, rear ? PI : 0, 0, "YXZ");
    k.root.add(side);
    k.add(panel, "clear", 0, 0, depth, side).renderOrder = rear ? -6 : -4;
  }

  const seat = hinge - length * cos(lean) + depth * sin(lean);
  const spread = length * sin(lean) + depth * cos(lean);
  const plinth = k.plate(7.54, 3.77, .245, .24, .068).rotateX(-PI / 2);
  k.add(plinth, "shell", 0, seat - .1225);
  const shoe = k.plate(.78, .45, .063, .17, .023).rotateX(-PI / 2);
  const pad = k.plate(.69, .36, .058, .14, .018).rotateX(-PI / 2);
  const stud = new THREE.CylinderGeometry(.092, .092, .216, 32);
  const gasket = new THREE.TorusGeometry(.118, .024, 10, 36).rotateX(PI / 2);
  const channel = k.plate(7.16, .236, .052, .094, .019).rotateX(-PI / 2);
  for (const s of [-1, 1]) {
    k.add(channel, "etched", 0, seat + .009, spread * s);
    for (const x of [-3.09, 3.09]) {
      const z = spread * s;
      k.add(shoe, "etched", x, seat - .276, z);
      k.add(pad, "smoke", x, seat - .336, z);
      k.add(stud, "alloy", x, seat - .14, z);
      k.add(gasket, "smoke", x, seat - .043, z);
    }
  }
  return front;
}

// Sweep the dog-ear along its diagonal. Each section spans the two free
// edges of the sheet, with a quarter circle trimming the very last tip.
function curledCorner(k: CameraKit, face: THREE.Group, z: number) {
  const bend = .425, tip = .13, span = fold * SQRT1_2;
  const cx = right - fold / 2, cy = bottom + fold / 2;
  const steps = 48;
  const points: number[] = [], indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const distance = (span - tip * Math.SQRT2 + tip) * i / steps;
    const theta = distance / bend;
    const offset = distance - span + tip * Math.SQRT2;
    const half = offset < tip * SQRT1_2 ? span - distance : sqrt(Math.max(0, tip ** 2 - offset ** 2));
    for (const h of [-thickness / 2, thickness / 2]) {
      const radial = bend - h;
      const across = radial * sin(theta);
      for (const along of [-half, half]) {
        points.push(cx + (across + along) * SQRT1_2, cy + (along - across) * SQRT1_2,
          bend - radial * cos(theta));
      }
    }
    if (!i) continue;
    const n = i * 4;
    for (const [a, b] of [[2, 3], [1, 0], [0, 2], [3, 1]]) {
      indices.push(n - 4 + a, n + a, n - 4 + b, n + a, n + b, n - 4 + b);
    }
  }
  const curl = new THREE.BufferGeometry();
  curl.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  curl.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  curl.setIndex(indices);
  curl.computeVertexNormals();
  k.add(curl, "etched", 0, 0, z, face).renderOrder = 2;
}

function leaves(k: CameraKit, face: THREE.Group) {
  // Only the exposed margins of the buried leaves contribute reflections.
  for (let i = 0; i < 3; i++) {
    const z = .31 + i * .049;
    const w = right + .065 - i * .025, low = bottom - .198 + i * .068;
    const page = punch(outline(w, low, .153, .116), z, .157);
    if (i < 2) page.holes.push(outline(w - .128, low + .16, -.82, .09));
    const leaf = k.add(casting(page, .034, .007), i === 0 ? "etched" : "clear", 0, 0, z, face);
    leaf.renderOrder = -3 + i;
  }
  const z = .457;
  const page = punch(outline(right, bottom, .15, .13, fold), z, .155);
  const flat = new THREE.ExtrudeGeometry(page, { depth: thickness, bevelEnabled: false, curveSegments: 14 });
  k.add(flat, "clear", 0, 0, z - thickness / 2, face);
  curledCorner(k, face, z);
  const surface = z + thickness / 2;
  // Reinforce the working edge of each punch with a translucent annulus.
  const washer = new THREE.RingGeometry(.155, .208, 48);
  const bead = new THREE.TorusGeometry(.164, .011, 8, 48);
  const y = -sqrt(radius * radius - z * z);
  for (const x of holes) {
    k.add(washer, "etched", x, y, surface + .002, face).renderOrder = 1;
    k.add(bead, "smoke", x, y, surface + .009, face).renderOrder = 2;
  }
  return surface;
}

// High-contrast lining figures. The oval counter is deliberately narrower
// at the shoulders, paired with a swept seven and a bracketed flag.
function figures() {
  const zero = new THREE.Shape();
  zero.moveTo(-1.12, 1.5)
    .bezierCurveTo(-1.78, 1.5, -2.25, .88, -2.25, 0)
    .bezierCurveTo(-2.25, -.91, -1.77, -1.5, -1.12, -1.5)
    .bezierCurveTo(-.46, -1.5, .01, -.9, .01, 0)
    .bezierCurveTo(.01, .91, -.46, 1.5, -1.12, 1.5);
  zero.holes.push(new THREE.Path().moveTo(-1.12, 1.36)
    .bezierCurveTo(-.745, 1.36, -.635, .94, -.635, 0)
    .bezierCurveTo(-.635, -.94, -.745, -1.36, -1.12, -1.36)
    .bezierCurveTo(-1.495, -1.36, -1.605, -.94, -1.605, 0)
    .bezierCurveTo(-1.605, .94, -1.495, 1.36, -1.12, 1.36));
  const seven = new THREE.Shape();
  seven.moveTo(.32, 1.49).lineTo(.43, 1.49)
    .quadraticCurveTo(.46, 1.412, .62, 1.412).lineTo(2.31, 1.412).lineTo(2.31, 1.274)
    .bezierCurveTo(1.68, .3, 1.43, -.33, 1.395, -1.119)
    .bezierCurveTo(1.383, -1.653, .716, -1.625, .716, -1.203)
    .bezierCurveTo(.716, -.593, 1.507, .25, 1.934, .908)
    .lineTo(.893, .908).bezierCurveTo(.56, .908, .48, .834, .372, .54)
    .lineTo(.231, .54).closePath();
  return new THREE.ShapeGeometry([zero, seven], 32);
}

function month() {
  const j = new THREE.Shape();
  j.moveTo(0, .31).lineTo(.071, .31).lineTo(.071, .108)
    .bezierCurveTo(.071, -.047, -.144, -.047, -.144, .095)
    .lineTo(-.078, .095).bezierCurveTo(-.078, .036, 0, .036, 0, .108);
  const u = new THREE.Shape();
  u.moveTo(.164, .31).lineTo(.234, .31).lineTo(.234, .116)
    .bezierCurveTo(.234, .033, .359, .033, .359, .116)
    .lineTo(.359, .31).lineTo(.429, .31).lineTo(.429, .116)
    .bezierCurveTo(.429, -.046, .164, -.046, .164, .116);
  const l = new THREE.Shape();
  l.moveTo(.528, .31).lineTo(.599, .31).lineTo(.599, .06)
    .lineTo(.732, .06).lineTo(.732, 0).lineTo(.528, 0);
  return new THREE.ShapeGeometry([j, u, l], 12).translate(-.294, 0, 0);
}

export function deskCalendar(k: CameraKit): void {
  k.root.rotation.set(.355, -.42, .105, "ZXY");
  const face = easel(k);
  binding(k);
  const surface = leaves(k, face);
  k.add(figures(), "ink", -.056, -2.504, surface + .004, face);
  k.add(month(), "ink", 0, -.654, surface + .004, face);
}
