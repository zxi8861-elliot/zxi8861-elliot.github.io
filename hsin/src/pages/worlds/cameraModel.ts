import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";
import { addLens } from "./cameraLens";

const { PI, sin, cos } = Math;
const turn = 2 * PI;
const sides = [-1, 1];

function rounded(w: number, h: number, r: number) {
  const x = w / 2 - r, y = h / 2 - r;
  const shape = new THREE.Shape();
  shape.absarc(x, y, r, 0, PI / 2);
  shape.absarc(-x, y, r, PI / 2, PI);
  shape.absarc(-x, -y, r, PI, 1.5 * PI);
  shape.absarc(x, -y, r, 1.5 * PI, turn);
  shape.closePath();
  return shape;
}

function cast(shape: THREE.Shape, depth: number, bevel: number, segments = 4) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: segments, curveSegments: 8,
  }).translate(0, 0, bevel - depth / 2);
}

function join(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

function drum(radius: number, height: number) {
  return new THREE.CylinderGeometry(radius, radius, height, 48);
}

function collar(radius: number, wire: number) {
  return new THREE.TorusGeometry(radius, wire, 8, 48).rotateX(PI / 2);
}

function housing(k: CameraKit) {
  // The front is a thin casting. A deep bore on the outer pass would put
  // its far wall in front of the lens mechanism at oblique angles.
  const face = rounded(7.4, 4.4, .32);
  const bore = new THREE.Path();
  for (let i = 0; i < 96; i++) {
    const a = i * turn / 96;
    const x = .45 + 1.622 * cos(a), y = -.3 + 1.622 * sin(a);
    if (i === 0) bore.moveTo(x, y);
    else bore.lineTo(x, y);
  }
  bore.closePath();
  face.holes.push(bore);
  k.add(cast(face, .24, .1), "shell", 0, 0, .34);

  const chassis = rounded(7.44, 4.44, .34);
  chassis.holes.push(rounded(7.24, 4.24, .24));
  k.add(cast(chassis, 1.39, .08), "clear", 0, 0, -.475);
  const back = rounded(7.45, 4.45, .345);
  back.holes.push(rounded(7.31, 4.31, .275));
  k.add(cast(back, .09, .03), "clear", 0, 0, -1.215);

  // Split the shoulder at the lens mount. Keep the empty film gate open.
  for (const [x, width] of [[-2.19, 2.91], [2.64, 2.01]]) {
    k.add(k.plate(width, 1.29, .074, .18, .024).rotateX(PI / 2), "clear", x, .975, -.45);
  }
  const screws = [], slots = [], washers = [];
  for (const side of sides) {
    for (const y of [-1.96, 1.95]) {
      const x = side * 3.46;
      screws.push(drum(.089, .044).rotateX(PI / 2).translate(x, y, .202));
      slots.push(new THREE.BoxGeometry(.127, .024, .009).rotateZ(side * y * .34).translate(x, y, .228));
      washers.push(new THREE.TorusGeometry(.102, .017, 8, 32).translate(x, y, .205));
    }
  }
  k.add(join(screws), "alloy");
  k.add(join(slots), "ink");
  k.add(join(washers), "smoke");
}

function viewfinder(k: CameraKit) {
  const x = -2.51, y = 1.54;
  const bezel = rounded(1.39, .78, .131);
  bezel.holes.push(rounded(1.17, .56, .07));
  k.add(cast(bezel, .25, .035), "ink", x, y, .261);
  k.add(k.plate(1.14, .545, .17, .078), "smoke", x, y, .18);
  k.add(k.plate(1.52, .914, .145, .193, .066), "pane", x, y, .479);
  // Four fine bright-line corners float just inside the finder.
  const lines = [];
  for (const sx of sides) for (const sy of sides) {
    lines.push(new THREE.BoxGeometry(.139, .022, .01).translate(sx * .34, sy * .17, 0));
    lines.push(new THREE.BoxGeometry(.022, .085, .01).translate(sx * .3985, sy * .1165, 0));
  }
  k.add(join(lines), "alloy", x, y, .276);
  // The second optical window is the rangefinder's short baseline.
  k.add(k.plate(.64, .51, .09, .086), "smoke", -1.22, y, .32);
  k.add(drum(.177, .047).rotateX(PI / 2), "ink", -1.22, y, .373);
  k.add(new THREE.TorusGeometry(.144, .015, 8, 32), "alloy", -1.22, y, .401);
  k.add(k.plate(.699, .566, .112, .106), "pane", -1.22, y, .48);
}

// One continuous toothed contour keeps even the finest knurling in one draw.
function teeth(r: number, cut: number, count: number) {
  const points = [];
  for (let i = 0; i < count; i++) {
    for (const t of [0, .18, .51, .69]) {
      const a = (i + t) * turn / count;
      const radius = t === 0 || t === .69 ? r - cut : r;
      points.push(new THREE.Vector2(radius * cos(a), radius * sin(a)));
    }
  }
  return new THREE.Shape(points);
}

function gear(k: CameraKit, x: number, y: number, r: number, count: number) {
  const wheel = teeth(r, .061, count);
  for (let i = 0; i < 6; i++) {
    const a = turn * i / 6;
    wheel.holes.push(new THREE.Path().absarc(.53 * r * cos(a), .53 * r * sin(a), r * .183, 0, turn));
  }
  k.add(cast(wheel, .073, .006, 2), "smoke", x, y, .105);
  k.add(new THREE.TorusGeometry(.76 * r, .012, 6, 48), "alloy", x, y, .144);
  k.add(drum(.245 * r, .095).rotateX(PI / 2), "alloy", x, y, .132);
  k.add(drum(.12 * r, .028).rotateX(PI / 2), "ink", x, y, .183);
}

function filmTransport(k: CameraKit) {
  const z = -.492;
  const flanges = [], rims = [], pins = [];
  for (const side of sides) {
    const x = side * 2.91;
    // Wound film on the supply side, slotted clear take-up drum opposite.
    k.add(drum(.158, 2.94), "smoke", x, -.54, z);
    k.add(drum(side < 0 ? .465 : .353, 2.19), side < 0 ? "clear" : "smoke", x, -.415, z);
    if (side > 0) {
      k.add(k.box(.078, 1.91, .03, .014), "ink", x, -.415, z + .35);
      k.add(k.box(.021, 1.92, .032, .009), "alloy", x + .056, -.415, z + .345);
    }
    for (const sign of sides) {
      const y = -.415 + sign * 1.17;
      flanges.push(drum(.525, .13).translate(x, y, z));
      rims.push(collar(.511, .024).translate(x, y + sign * .054, z));
      rims.push(collar(.317, .033).translate(x, y + sign * .106, z));
      pins.push(drum(.263, .157).translate(x, y + sign * .122, z));
    }
  }
  // A single negative spans the film gate, tangent to both reel diameters.
  const width = 5.82;
  const strip = rounded(width, 2.06, .04);
  for (let i = -14; i <= 14; i++) {
    const u = width * i / 29;
    for (const v of [-.886, .886]) {
      const hole = new THREE.Path();
      hole.moveTo(u - .062, v - .046);
      hole.lineTo(u + .062, v - .046);
      hole.lineTo(u + .062, v + .046);
      hole.lineTo(u - .062, v + .046);
      hole.closePath();
      strip.holes.push(hole);
    }
  }
  const film = k.add(cast(strip, .029, .008, 1), "film", 0, -.415, z - .424);
  film.rotation.y = -Math.asin((.465 - .353) / width);
  film.renderOrder = -1;
  k.add(join(flanges), "clear");
  k.add(join(rims), "smoke");
  k.add(join(pins), "alloy");
  gear(k, -2.43, -.98, .47, 24);
  gear(k, -1.908, -1.502, .301, 15);
}

function controls(k: CameraKit) {
  const z = -.44;
  const bases = [], rings = [], caps = [];
  for (const side of sides) {
    const x = side * 2.82;
    const r = side < 0 ? .49 : .606;
    bases.push(drum(r + .018, .082).translate(x, 2.328, z));
    rings.push(collar(r - .026, .028).translate(x, 2.384, z));
    caps.push(drum(r - .015, .041).translate(x, 2.604, z));
    const knurl = cast(teeth(r, .027, side < 0 ? 48 : 64), .21, .005, 1);
    k.add(knurl.rotateX(PI / 2), side < 0 ? "clear" : "smoke", x, 2.481, z);
  }
  k.add(join(bases), "smoke");
  k.add(join(rings), "ink");
  k.add(join(caps), "alloy");

  // Rewind crank tucked into its recess.
  k.add(drum(.379, .027), "smoke", -2.82, 2.637, z);
  k.add(k.box(.639, .068, .144, .029), "alloy", -2.82, 2.667, z).rotation.y = .32;
  k.add(drum(.071, .058), "ink", -3.042, 2.706, z + .074);

  // The shutter speed scale stays flush with the upper disc.
  const stops = [];
  for (let i = 0; i < 36; i++) {
    const major = i % 3 === 0;
    const length = major ? .118 : .052;
    stops.push(new THREE.BoxGeometry(major ? .031 : .017, .008, length)
      .translate(0, 0, .536 - length / 2).rotateY(i * turn / 36));
  }
  k.add(join(stops), "ink", 2.82, 2.629, z);
  k.add(collar(.341, .018), "smoke", 2.82, 2.63, z);
  k.add(drum(.221, .039), "clear", 2.82, 2.646, z);
  k.add(k.box(.22, .009, .032, 0), "ink", 2.82, 2.671, z).rotation.y = -.75;

  // Raised release with a cable socket. The shoe rails fold over the foot.
  k.add(drum(.342, .092), "clear", 1.63, 2.338, -.156);
  k.add(collar(.275, .035), "ink", 1.63, 2.391, -.156);
  k.add(drum(.239, .182), "alloy", 1.63, 2.464, -.156);
  k.add(drum(.081, .013), "ink", 1.63, 2.562, -.156);
  k.add(collar(.102, .012), "smoke", 1.63, 2.557, -.156);
  k.add(k.plate(1.22, .92, .101, .1).rotateX(PI / 2), "smoke", 0, 2.342, -.56);
  k.add(k.plate(.876, .79, .04, .07).rotateX(PI / 2), "clear", 0, 2.416, -.56);
  for (const side of sides) {
    k.add(k.box(.106, .164, .873, .016), "alloy", side * .529, 2.468, -.56);
    k.add(k.box(.211, .053, .877, .014), "alloy", side * .475, 2.565, -.56);
  }
  k.add(drum(.114, .037), "alloy", 0, 2.448, -.56);
}

// Small die-cut iSNAP lettering on the inside of the front cover.
function makerMark() {
  const i = new THREE.Shape();
  i.moveTo(0, 0).lineTo(1, 0).lineTo(1, 5.5).lineTo(0, 5.5);
  const dot = new THREE.Shape().absarc(.5, 7.4, .63, 0, turn);
  const s = new THREE.Shape();
  s.moveTo(7.9, 5.8).lineTo(6.78, 5.8);
  s.bezierCurveTo(6.5, 7.68, 3.57, 7.23, 3.57, 5.92);
  s.bezierCurveTo(3.57, 4.06, 8.06, 5.25, 8.06, 2.19);
  s.bezierCurveTo(8.06, -.99, 2.44, -.99, 2.19, 2.37);
  s.lineTo(3.34, 2.37).bezierCurveTo(3.6, .35, 6.92, .49, 6.92, 2.18);
  s.bezierCurveTo(6.92, 4.06, 2.43, 2.92, 2.43, 5.88);
  s.bezierCurveTo(2.43, 8.86, 7.61, 9.12, 7.9, 5.8);
  const n = new THREE.Shape();
  n.moveTo(9.5, 0).lineTo(10.6, 0).lineTo(10.6, 6.02).lineTo(14.7, 0).lineTo(15.8, 0)
    .lineTo(15.8, 8).lineTo(14.7, 8).lineTo(14.7, 1.98).lineTo(10.6, 8).lineTo(9.5, 8);
  const a = new THREE.Shape();
  a.moveTo(17, 0).lineTo(18.2, 0).lineTo(19, 2.12).lineTo(22.2, 2.12)
    .lineTo(23, 0).lineTo(24.2, 0).lineTo(21.2, 8).lineTo(20, 8);
  a.holes.push(new THREE.Path().moveTo(19.36, 3.14).lineTo(21.84, 3.14).lineTo(20.6, 6.55));
  const p = new THREE.Shape();
  p.moveTo(25.4, 0).lineTo(26.53, 0).lineTo(26.53, 3.05).lineTo(28.5, 3.05)
    .bezierCurveTo(32.09, 3.05, 32.09, 8, 28.5, 8).lineTo(25.4, 8);
  p.holes.push(new THREE.Path().moveTo(26.53, 4.09).lineTo(28.34, 4.09)
    .bezierCurveTo(30.6, 4.09, 30.6, 6.96, 28.34, 6.96).lineTo(26.53, 6.96));
  return new THREE.ShapeGeometry([i, dot, s, n, a, p], 8).scale(.041, .041, 1);
}

export function buildCamera(k: CameraKit): void {
  k.root.rotation.set(.32, -.36, .18, "ZXY");
  housing(k);
  filmTransport(k);
  viewfinder(k);
  controls(k);
  k.add(makerMark(), "ink", 1.81, 1.398, .218);
  addLens(k);
}
