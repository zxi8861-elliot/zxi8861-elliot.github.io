import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

const { PI, sin, cos } = Math;
const sides = [-1, 1];
type Point = [number, number, number];

function batch(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

function wire(points: Point[], radius: number, steps = points.length * 3, segments = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, steps, radius, segments);
}

function stamp(shape: THREE.Shape, depth: number, lip: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - lip * 2, bevelSize: lip, bevelThickness: lip,
    bevelSegments: 4, curveSegments: 8,
  }).translate(0, 0, lip - depth / 2);
}

function surface(nx: number, ny: number, point: (i: number, j: number) => Point) {
  const grid = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = grid.getAttribute("position");
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    p.setXYZ(j * (nx + 1) + i, ...point(i, ny - j));
  }
  grid.computeVertexNormals();
  return grid;
}

// A continuous hollow case. Both shoulders dip into the board joints.
function spine() {
  const section = new THREE.Shape();
  section.moveTo(-1.937, .832);
  section.bezierCurveTo(-2.052, .832, -2.006, .748, -2.096, .748);
  section.bezierCurveTo(-2.18, .748, -2.166, .852, -2.31, .852);
  section.bezierCurveTo(-2.72, .852, -2.795, .449, -2.795, 0);
  section.bezierCurveTo(-2.795, -.449, -2.72, -.852, -2.31, -.852);
  section.bezierCurveTo(-2.166, -.852, -2.18, -.748, -2.096, -.748);
  section.bezierCurveTo(-2.006, -.748, -2.052, -.832, -1.937, -.832);
  section.lineTo(-1.937, -.724).lineTo(-2.274, -.724);
  section.bezierCurveTo(-2.609, -.724, -2.67, -.41, -2.67, 0);
  section.bezierCurveTo(-2.67, .41, -2.609, .724, -2.274, .724);
  section.lineTo(-1.937, .724).closePath();
  const g = stamp(section, 7.16, .023).rotateX(PI / 2);
  // Smooth the bowed wall without rounding over the ground end facets.
  const { position: p, normal: n } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > .001 || p.getX(i) > -2.36) continue;
    const z = p.getZ(i), x = p.getX(i);
    const inner = n.getX(i) > 0;
    const dz = z / (inner ? .701 : .875);
    const dx = (x + 2.31) / (inner ? .337 : .508);
    const slope = .43 * dz ** 3;
    const scale = (inner ? -1 : 1) / Math.hypot(dx, slope);
    n.setXYZ(i, dx * scale, 0, slope * scale);
  }
  return g;
}

const foldX = (z: number) => -2.548 + .55 * z * z;

// The fore-edge is visible through the block from the spine side. Give it
// an inward face as well, but keep the head and tail strictly one-sided.
function paperEdge(k: CameraKit, z: number, i: number) {
  const x = 2.444 + .21 * z * z + .011 * sin(i * 2.27);
  const h = 3.426 + .007 * sin(i * 4.61);
  const heavy = i % 2 === 0;
  const width = heavy ? .036 : .051;
  const heights = [-.096, -.096 + width, .059, .096];
  const relief = [-.006, .004, .009, -.006];
  function edgePoint(u: number, row: number): Point {
    const t = z + heights[row];
    const y = h + relief[row];
    const right = x + relief[row];
    if (u === 0 || u === 11) return [foldX(t), u ? y : -y, t];
    const a = (u < 6 ? u - 5 : u - 6) * PI / 8;
    return [right - .062 + .062 * cos(a), Math.sign(u - 5.5) * (y - .062) + .062 * sin(a), t];
  }
  function band(start: number, rows: number) {
    // Counterclockwise from the bottom left, +X cross +Z points down.
    const face = surface(11, rows, (u, v) => edgePoint(u, start + v));
    // Alloy already renders both sides, so don't duplicate its inner face.
    if (!heavy && start === 0) return face;
    const inside = surface(1, rows, (u, v) => edgePoint(6 - u, start + v));
    return batch([face, inside]);
  }
  k.add(band(1, 2), "clear").renderOrder = i + 1;
  k.add(band(0, 1), heavy ? "smoke" : "alloy").renderOrder = i + 1;
}

// Paired sections share a cut, while the individual folded backs remain
// visible inside the rounded case.
function foldedBack(z: number) {
  return surface(12, 1, (i, j) => {
    const a = PI * (i / 12 - .5);
    return [foldX(z) - .049 * cos(a), (2 * j - 1) * 3.417, z + .047 * sin(a)];
  });
}

function bindingTapes(k: CameraKit) {
  // The sewing tapes turn onto the end sheets on either side of the fold.
  for (const y of [-1.77, -.59, .59, 1.77]) {
    const tape = surface(32, 1, (i, j) => {
      const z = (i - 16) * .041;
      return [foldX(z) - .054, y + (j - .5) * .164, z];
    });
    k.add(tape, "smoke").renderOrder = 15;
    for (const s of sides) {
      const turn = surface(8, 1, (i, j) => {
        const a = PI * i / 16;
        return [-2.365 + .317 * (1 - cos(a)), y + (j - .5) * .164 * s,
          s * (.656 + .031 * sin(a))];
      });
      k.add(turn, "clear").renderOrder = s > 0 ? 16 : -1;
    }
  }
}

function sewing(k: CameraKit) {
  const loops = [], links = [];
  for (let i = 0; i < 14; i++) {
    const z = (i - 6.5) * .096;
    k.add(foldedBack(z), "clear").renderOrder = i + 1;
    for (const y of [-3.11, -1.77, -.59, .59, 1.77, 3.11]) {
      const x = foldX(z);
      const h = Math.abs(y) > 3 ? .062 : .113;
      loops.push(wire([[x, y - h, z], [x - .07, y - h, z],
        [x - .076, y, z], [x - .07, y + h, z], [x, y + h, z]], .013, 10, 6));
      if (i < 13) {
        const next = foldX(z + .096);
        const dy = i % 2 ? h : -h;
        links.push(wire([[x - .064, y + dy, z], [(x + next) / 2 - .091, y, z + .048],
          [next - .064, y - dy, z + .096]], .015, 6, 6));
      }
    }
  }
  k.add(batch(loops), "smoke").renderOrder = 16;
  k.add(batch(links), "alloy");
  // Two-colour thread wrapped around the head and tail cords.
  for (const s of sides) {
    const cord: Point[] = [];
    for (let i = 0; i <= 32; i++) {
      const z = (i - 16) * .041;
      cord.push([foldX(z) + .018, s * 3.456, z]);
    }
    k.add(wire(cord, .043, 48), "smoke");
    const wraps = [];
    for (let i = 0; i < 20; i++) {
      const z = (i - 9.5) * .065;
      wraps.push(new THREE.TorusGeometry(.044, .014, 6, 16).rotateY(Math.atan(1.1 * z))
        .translate(foldX(z) + .018, s * 3.456, z));
    }
    k.add(batch(wraps), "alloy");
  }
}

function bookmark(k: CameraKit) {
  // The narrow tape runs in the gutter. Only the free end curls forward.
  function point(u: number, t: number): Point {
    const free = Math.max(0, (t - .905) / .095);
    const angle = .42 * sin(free * PI);
    const x = -1.875 - .452 * Math.exp(-t * 19) + .069 * t + .14 * free ** 2;
    const y = 3.416 - 7.55 * t + .104 * (1 - Math.abs(u)) * free ** 4;
    return [x + .089 * u * cos(angle), y - .021 * u,
      .192 + .134 * (1 - cos(PI * free)) + .089 * u * sin(angle) + .009 * u * u];
  }
  const silk = surface(8, 96, (i, j) => point(i / 4 - 1, 1 - j / 96));
  k.add(silk, "smoke").renderOrder = 5;
  const edges = sides.map(s => wire(Array.from({ length: 97 }, (_, i) => point(s, i / 96)), .009, 112, 6));
  k.add(batch(edges), "alloy");
}

export function closedBook(k: CameraKit): void {
  k.root.rotation.set(-.525, .34, .624, "ZXY");
  const board = k.plate(4.64, 7.16, .146, .118, .045);
  k.add(board, "shell", .406, 0, .782);
  k.add(board, "clear", .406, 0, -.782).renderOrder = -2;
  k.add(spine(), "pane");
  // Keep only the exposed edges of the pastedowns. Two more full-area
  // transparent planes would compound the dark reflections on the cover.
  const paste = new THREE.Shape();
  paste.moveTo(-2.304, -3.45).lineTo(2.508, -3.45)
    .quadraticCurveTo(2.572, -3.45, 2.572, -3.386).lineTo(2.572, 3.386)
    .quadraticCurveTo(2.572, 3.45, 2.508, 3.45).lineTo(-2.304, 3.45).closePath();
  const opening = new THREE.Path();
  opening.moveTo(-2.23, -3.396).lineTo(-2.23, 3.396).lineTo(2.493, 3.396)
    .lineTo(2.493, -3.396).closePath();
  paste.holes.push(opening);
  const edges = stamp(paste, .035, .008);
  for (const s of sides) k.add(edges, "clear", 0, 0, s * .69).renderOrder = s > 0 ? 18 : -1;
  for (let i = 0; i < 7; i++) paperEdge(k, (i - 3) * .192, i);
  bindingTapes(k);
  sewing(k);
  bookmark(k);
}

function papers(k: CameraKit) {
  const sheet = k.plate(4.39, 5.53, .033, .04, .009);
  k.add(sheet, "etched", -.106, -.43, .154).rotation.z = .052;
  k.add(sheet, "clear", .101, -.316, .209).rotation.z = -.074;

  // Roll the lower corner around an oblique axis. The sheet stays tangent
  // to the stack up to the crease and retains its developed length.
  const note = new THREE.BoxGeometry(4.07, 5.12, .033, 44, 56);
  const p = note.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = .6 * x - .8 * y - 2.52;
    if (d <= 0) continue;
    const a = d / .44, shift = (.44 - z) * sin(a) - d;
    p.setXYZ(i, x + .6 * shift, y - .8 * shift, .44 - (.44 - z) * cos(a));
  }
  note.computeVertexNormals();
  k.add(note, "clear", -.116, -.309, .261).rotation.z = .013;

  // A narrow tear-off docket with die-cut tractor holes and a torn edge.
  const strip = new THREE.Shape();
  strip.moveTo(-.908, 2.056).lineTo(-.908, -2.036);
  for (let i = 1; i <= 40; i++) strip.lineTo(-.908 + i * .0454, -2.036 - .032 * (i % 2));
  strip.lineTo(.908, 2.056).closePath();
  for (let i = 0; i < 14; i++) {
    strip.holes.push(new THREE.Path().absarc(-.784, 1.814 - i * .276, .051, 0, 2 * PI));
  }
  const ticket = new THREE.Group();
  ticket.position.set(.646, -.012, .317);
  ticket.scale.set(1.134,1.12,1);
  ticket.rotation.z = -.119;
  k.root.add(ticket);
  k.add(stamp(strip, .028, .005), "smoke", 0, 0, 0, ticket).renderOrder = 4;
  const marks = [];
  // Copy glyph printed on the detachable slip. Offset sheets echo
  // the stack behind the clip and remain legible at phone scale.
  function outline(x: number, y: number, front: boolean) {
    const w = .54, h = .68, t = .045;
    for (const side of [-1, 1]) {
      const dx = !front && side === 1 ? .17 : 0;
      const dy = !front && side === -1 ? .22 : 0;
      marks.push(new THREE.BoxGeometry(w + t - dx * 2, t, .006).translate(x - dx, y - side * h / 2, .018));
      marks.push(new THREE.BoxGeometry(t, h - dy * 2, .006).translate(x - side * w / 2, y + dy, .018));
    }
  }
  outline(-.057,.805,false);
  outline(.159,.58,true);
  for (const [i,w] of [1.09,.81,.94,.52].entries()) {
    marks.push(new THREE.BoxGeometry(w, i === 0 ? .06 : .027, .004).translate(-.51 + w/2, -.22 - .194*i, .017));
  }
  let x = -.51;
  for (const width of [3,1,2,4,1,1,3,2,1,3,1,2,4,1,2,1,1,3,2,1,3,1,4,2,1,1,3,2]) {
    const w = width * .012;
    marks.push(new THREE.BoxGeometry(w, width === 3 ? .252 : .209, .004)
      .translate(x + w / 2, -1.608, .017));
    x += w + .018;
  }
  for (let i = 0; i < 17; i++) {
    marks.push(new THREE.BoxGeometry(.052, .013, .004).translate(-.59 + i * .086, -1.265, .017));
  }
  k.add(batch(marks), "alloy", 0, 0, 0, ticket).renderOrder = 5;
}

function fasteners(k: CameraKit) {
  const seat = k.plate(3.54, .79, .112, .156, .034);
  k.add(seat, "smoke", 0, 2.729, .184);
  const washer = new THREE.TorusGeometry(.138, .025, 10, 32);
  const shank = new THREE.CylinderGeometry(.093, .093, .41, 32).rotateX(PI / 2);
  const head = new THREE.SphereGeometry(.131, 28, 12).scale(1, 1, .39);
  const socket = new THREE.CylinderGeometry(.057, .057, .015, 6).rotateX(PI / 2);
  for (const s of sides) {
    const x = s * 1.506;
    k.add(shank, "alloy", x, 2.782, .064);
    k.add(washer, "ink", x, 2.782, .254);
    k.add(head, "alloy", x, 2.782, .274);
    k.add(socket, "ink", x, 2.782, .32);
    k.add(head, "smoke", x, 2.782, -.134);
  }
}

const pivotY = 2.605, pivotZ = .557;

function hinge(k: CameraKit) {
  const axle = new THREE.CylinderGeometry(.076, .076, 2.92, 40).rotateZ(PI / 2);
  k.add(axle, "alloy", 0, pivotY, pivotZ);
  const ear = new THREE.Shape();
  ear.moveTo(.337, -.242).lineTo(.337, .242).lineTo(-.022, .178);
  ear.absarc(0, 0, .179, 1.697, PI * 2 - 1.697);
  ear.closePath();
  ear.holes.push(new THREE.Path().absarc(0, 0, .1, 0, PI * 2));
  const bracket = stamp(ear, .111, .014).rotateY(PI / 2);
  const sleeve = new THREE.CylinderGeometry(.126, .126, .272, 36).rotateZ(PI / 2);
  const collar = new THREE.TorusGeometry(.104, .023, 10, 32).rotateY(PI / 2);
  const end = new THREE.CylinderGeometry(.112, .112, .043, 32).rotateZ(PI / 2);
  for (const s of sides) {
    k.add(bracket, "clear", s * 1.335, pivotY, pivotZ);
    k.add(sleeve, "smoke", s * .346, pivotY, pivotZ);
    k.add(collar, "ink", s * 1.409, pivotY, pivotZ);
    k.add(end, "alloy", s * 1.456, pivotY, pivotZ);
    k.add(collar, "smoke", s * .506, pivotY, pivotZ);
    k.add(collar, "smoke", s * 1.212, pivotY, pivotZ);

    // Torsion springs. The short leg bears on the base, the long leg
    // runs forward under the moving jaw.
    const spring: Point[] = [[s * 1.16, 2.95, .267], [s * 1.16, 2.68, .337]];
    for (let i = 0; i <= 100; i++) {
      const a = PI * (1 + i / 8);
      spring.push([s * (1.16 - .006 * i), pivotY + .174 * sin(a), pivotZ + .174 * cos(a)]);
    }
    spring.push([s * .554, 2.318, .61], [s * .64, 2.106, .503], [s * .87, 1.914, .388]);
    k.add(wire(spring, .031, 216, 10), "smoke").renderOrder = 8;
  }
}

function lever(k: CameraKit) {
  // The thumb lever flares out at the pressure edge, leaving both springs exposed.
  const lever = new THREE.Shape();
  lever.moveTo(-1.59, -.807).lineTo(1.59, -.807)
    .quadraticCurveTo(1.69, -.807, 1.69, -.682)
    .bezierCurveTo(1.69, -.409, .476, -.522, .476, -.166)
    .lineTo(.476, .19).bezierCurveTo(.476, .39, .886, .381, .886, .648)
    .quadraticCurveTo(.886, .929, .555, .929).lineTo(-.555, .929)
    .quadraticCurveTo(-.886, .929, -.886, .648)
    .bezierCurveTo(-.886, .381, -.476, .39, -.476, .19)
    .lineTo(-.476, -.166).bezierCurveTo(-.476, -.522, -1.69, -.409, -1.69, -.682)
    .quadraticCurveTo(-1.69, -.807, -1.59, -.807);
  const slot = new THREE.Path();
  slot.absarc(.375, .66, .13, -PI / 2, PI / 2);
  slot.absarc(-.375, .66, .13, PI / 2, 1.5 * PI);
  slot.closePath();
  lever.holes.push(slot);
  k.add(stamp(lever, .152, .038), "shell", 0, pivotY, .752).rotation.x = .28;
  k.add(k.box(.853, .161, .15, .042), "smoke", 0, pivotY, .648);
  k.add(k.box(3.38, .151, .125, .047), "smoke", 0, 1.86, .436);
  const foot = k.plate(.514, .197, .091, .065, .025);
  const teeth = [];
  for (const s of sides) {
    k.add(foot, "ink", s * 1.32, 1.845, .344);
    for (let i = -3; i <= 3; i++) {
      teeth.push(new THREE.BoxGeometry(.027, .123, .027).translate(s * 1.32 + i * .06, 1.83, .39));
    }
  }
  k.add(batch(teeth), "alloy");
  // Bent hanging bail with two returns captured by the backplate.
  const bail: Point[] = [
    [-.63, 2.784, .236], [-.63, 3.15, .236], [-.584, 3.499, .236],
    [-.418, 3.752, .236], [-.24, 3.836, .236], [0, 3.858, .236],
    [.24, 3.836, .236], [.418, 3.752, .236], [.584, 3.499, .236],
    [.63, 3.15, .236], [.63, 2.784, .236],
  ];
  k.add(wire(bail, .064, 72, 14), "smoke");
  const ferrule = new THREE.CylinderGeometry(.093, .093, .287, 32);
  for (const s of sides) k.add(ferrule, "alloy", s * .63, 2.956, .238);
}

// Thick cut crystal, a recessed perimeter gasket and a detachable pen.
// The dark return is set back from the polished outer edge.
function backing(k: CameraKit) {
  const rim = new THREE.Shape();
  function contour(path: THREE.Path, w: number, h: number, r: number) {
    path.absarc(w-r, h-r, r, 0, PI/2);
    path.absarc(-w+r, h-r, r, PI/2, PI);
    path.absarc(-w+r,-h+r, r, PI, 1.5*PI);
    path.absarc(w-r,-h+r, r, 1.5*PI, 2*PI);
    path.closePath();
  }
  contour(rim,2.64,3.56,.254);
  const hole = new THREE.Path();
  contour(hole,2.47,3.39,.141);
  rim.holes.push(hole);
  k.add(stamp(rim,.37,.057), "rim",0,-.18,-.064);
  k.add(stamp(rim,.038,.01), "smoke",0,-.18,-.246);
  k.add(k.plate(5.016,6.86,.325,.19,.057), "clear",0,-.18,-.04).renderOrder = -4;
  for (const x of [-2.354,2.354]) for (const y of [-3.43,3.07]) {
    k.add(new THREE.TorusGeometry(.074,.018,8,32),"smoke",x,y,.126);
    k.add(new THREE.CylinderGeometry(.059,.059,.277,24).rotateX(PI/2),"alloy",x,y,-.008);
    k.add(k.box(.097,.02,.008,0),"ink",x,y,.14).rotation.z = x * .27;
  }
}

function pen(k: CameraKit) {
  const holder = new THREE.Group();
  holder.position.set(-1.38,-.599,.553);
  holder.rotation.z = -.133;
  k.root.add(holder);
  function section(y0:number,y1:number,r0:number,r1:number,kind:"clear"|"smoke"|"ink"|"alloy"|"pane"){
    k.add(new THREE.CylinderGeometry(r1,r0,y1-y0,40),kind,0,(y0+y1)/2,0,holder);
  }
  section(-2.31,-2.21,.012,.042,"ink");
  section(-2.21,-1.813,.044,.155,"alloy");
  section(-1.813,-.826,.158,.158,"ink");
  section(-.826,1.38,.148,.148,"pane");
  section(-.826,1.38,.052,.052,"ink");
  section(1.38,2.04,.173,.173,"smoke");
  section(2.04,2.22,.114,.114,"ink");
  const grip = [];
  for(let i=0;i<12;i++)grip.push(new THREE.TorusGeometry(.159,.009,6,36)
    .rotateX(PI/2).translate(0,-1.69+i*.064,0));
  k.add(batch(grip),"etched",0,0,0,holder);
  for (const y of [-1.796,-.815,1.374,2.033]) section(y-.031,y+.031,.176,.176,"alloy");
  k.add(wire([[0,1.99,.15],[0,1.934,.22],[.02,1.54,.222],[.02,.9,.195],[.02,.831,.161]],.041,28,10),
    "ink",0,0,0,holder);
  for(const y of [.51,-.51]){
    k.add(new THREE.TorusGeometry(.199,.039,8,48).rotateX(PI/2),"smoke",0,y,0,holder);
    k.add(k.box(.39,.076,.076,.024),"smoke",0,y,-.226,holder);
  }
}

export function clipBoard(k: CameraKit): void {
  k.root.rotation.set(.29, -.43, -.187, "ZXY");
  backing(k);
  papers(k);
  fasteners(k);
  hinge(k);
  lever(k);
  pen(k);
}
