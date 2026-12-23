import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

const { PI, sin, cos } = Math;
const turn = PI * 2;
const pinX = 3.398, pinY = 2.068;
const corners = [[-pinX, -pinY], [pinX, -pinY], [pinX, pinY], [-pinX, pinY]];
const bed = -.094;

function join(parts: THREE.BufferGeometry[]) {
  const result = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return result;
}

function cut(shape: THREE.Shape, depth: number, bevel: number, steps = 3) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: steps, curveSegments: 8,
  }).translate(0, 0, bevel - depth / 2);
}

function rectangle(w: number, h: number, r: number) {
  const x = w / 2 - r, y = h / 2 - r;
  const shape = new THREE.Shape();
  shape.absarc(x, y, r, 0, PI / 2);
  shape.absarc(-x, y, r, PI / 2, PI);
  shape.absarc(-x, -y, r, PI, PI * 1.5);
  shape.absarc(x, -y, r, PI * 1.5, turn);
  shape.closePath();
  return shape;
}

// Both halves are bored through. The aperture grows towards the polished face.
function mount(bevel: number, depth: number) {
  const frame = rectangle(7.32 - 2 * bevel, 4.66 - 2 * bevel, .32 - bevel);
  frame.holes.push(rectangle(6.48 + 2 * bevel, 3.82 + 2 * bevel, .16 + bevel));
  for (const [x, y] of corners) {
    frame.holes.push(new THREE.Path().absarc(x, y, .082 + bevel, 0, turn));
  }
  return cut(frame, depth, bevel, 5);
}

function disk(r: number, depth: number, segments = 40) {
  return new THREE.CylinderGeometry(r, r, depth, segments).rotateX(PI / 2);
}

function fasteners(k: CameraKit, rear: THREE.Group, spacing: number) {
  const pins = [], seats = [], washers = [], heads = [];
  for (const [i, [x, y]] of corners.entries()) {
    pins.push(disk(.071, .402, 24).translate(x, y, .023));
    seats.push(disk(.119, .032).translate(x, y, .238));
    washers.push(new THREE.TorusGeometry(.131, .018, 8, 36).translate(x, y, .248));
    // The slot is an actual gap between two chamfered halves over a dark seat.
    for (const side of [0, PI]) {
      const half = new THREE.Shape().absarc(0, 0, .088, .23, PI - .23);
      half.closePath();
      heads.push(cut(half, .031, .008, 2).rotateZ(side + .61 + i * 1.24)
        .translate(x, y, .27));
    }
  }
  const stems = join(pins), underlay = join(seats), rings = join(washers), caps = join(heads);
  for (const parent of [rear, k.root]) {
    k.add(stems, "alloy", 0, 0, 0, parent);
    k.add(underlay, "ink", 0, 0, 0, parent);
    k.add(rings, "smoke", 0, 0, 0, parent).renderOrder = parent === rear ? -3 : 2;
    k.add(caps, "alloy", 0, 0, 0, parent);
  }

  // Extend the lower-left pin between the mounts, inside a flanged spacer.
  const gap = spacing - .466;
  const z = .053 - spacing / 2;
  k.add(disk(.083, gap), "alloy", -pinX, -pinY, z);
  k.add(disk(.137, gap), "smoke", -pinX, -pinY, z).renderOrder = -2;
  const flange = disk(.168, .024);
  for (const sign of [-1, 1]) {
    k.add(flange, "etched", -pinX, -pinY, z + sign * (gap / 2 - .012)).renderOrder = -2;
  }
}

function rearIndex(k: CameraKit, rear: THREE.Group) {
  const two = new THREE.Shape();
  two.moveTo(-.084, .057).bezierCurveTo(-.084, .164, .084, .164, .084, .057)
    .bezierCurveTo(.084, -.002, .028, -.034, -.038, -.097)
    .lineTo(.088, -.097).lineTo(.088, -.135).lineTo(-.088, -.135).lineTo(-.088, -.102)
    .bezierCurveTo(-.037, -.04, .044, .009, .044, .057)
    .bezierCurveTo(.044, .116, -.044, .116, -.044, .057).closePath();
  const index = join([pageZero(), cut(two, .042, .003, 2).translate(.24, 0, 0)]);
  k.add(index.scale(.74, .74, .22), "ink", 2.774, 2.118, .271, rear);
}

function frames(k: CameraKit) {
  const rear = new THREE.Group();
  const angle = .246, spacing = .64;
  rear.rotation.z = angle;
  rear.position.set(pinX * (cos(angle) - 1) - pinY * sin(angle),
    pinX * sin(angle) + pinY * (cos(angle) - 1), -spacing);
  k.root.add(rear);

  const base = mount(.055, .232);
  const bezel = mount(.066, .212);
  const carrier = k.plate(6.49, 3.83, .084, .163, .022);
  // Retaining lips overlap the window edges, leaving the broad faces open.
  const lip = rectangle(6.614, 3.954, .224);
  lip.holes.push(rectangle(6.408, 3.748, .124));
  const stop = cut(lip, .04, .013);
  k.add(stop, "clear", 0, 0, -.156, rear).renderOrder = -7;
  k.add(base, "clear", 0, 0, -.062, rear).renderOrder = -6;
  k.add(carrier, "clear", 0, 0, bed - .042, rear).renderOrder = -5;
  k.add(bezel, "clear", 0, 0, .16, rear).renderOrder = -4;
  rearIndex(k, rear);
  k.add(stop, "etched", 0, 0, -.156).renderOrder = -2;
  k.add(base, "clear", 0, 0, -.062).renderOrder = -1;
  k.add(carrier, "clear", 0, 0, bed - .042);
  k.add(stop, "clear", 0, 0, .158).renderOrder = 3;
  // Only the front bezel and its recessed window sample the first pass.
  k.add(bezel, "shell", 0, 0, .16);
  k.add(k.plate(6.49, 3.83, .052, .163, .019), "shell", 0, 0, .204);
  fasteners(k, rear, spacing);
}

// A small flat at each tip keeps the bevel from folding over the centre.
function sector(start: number, end: number, radius: number) {
  const shape = new THREE.Shape();
  const half = end - start === PI;
  const tip = half ? radius : .046;
  shape.moveTo(tip * cos(start), tip * sin(start));
  const steps = Math.ceil((end - start) * 26);
  for (let i = half ? 1 : 0; i <= steps; i++) {
    const a = start + (end - start) * i / steps;
    shape.lineTo(radius * cos(a), radius * sin(a));
  }
  if (!half) shape.lineTo(tip * cos(end), tip * sin(end));
  shape.closePath();
  return shape;
}

function chart(k: CameraKit) {
  // A lifted quarter, a half and a lighter return. Keep a slit of daylight
  // between the radial faces even at the widest part of the bevel.
  const pieces = [
    [PI / 2, PI * 1.5, -.089, 0, .204, "smoke"],
    [PI * 1.5, turn, .071, -.079, .147, "etched"],
    [0, PI / 2, .213, .205, .254, "clear"],
  ] as const;
  for (const [start, end, dx, dy, depth, kind] of pieces) {
    const x = -1.548 + dx, y = -.046 + dy;
    const wedge = sector(start, end, 1.262);
    if (kind === "clear") {
      // Black insert seen through a thick transparent cap and clear sidewalls.
      k.add(cut(sector(start, end, 1.219), .03, .009, 2), "ink", x + .023, y + .023, bed + .016);
    }
    k.add(cut(wedge, depth, .036, 5), kind, x, y, bed + depth / 2).renderOrder = 2;
  }
}

function heading(k: CameraKit) {
  const p = new THREE.Shape();
  p.moveTo(0, 0).lineTo(.134, 0).lineTo(.134, .226).lineTo(.286, .226);
  p.bezierCurveTo(.598, .226, .598, .68, .286, .68);
  p.lineTo(0, .68).closePath();
  const counter = new THREE.Path();
  counter.moveTo(.134, .35).lineTo(.275, .35);
  counter.bezierCurveTo(.417, .35, .417, .556, .275, .556);
  counter.lineTo(.134, .556).closePath();
  p.holes.push(counter);
  const t = new THREE.Shape();
  t.moveTo(0, .68).lineTo(.554, .68).lineTo(.554, .557).lineTo(.345, .557)
    .lineTo(.345, 0).lineTo(.209, 0).lineTo(.209, .557).lineTo(0, .557).closePath();
  const stem = cut(p, .128, .013);
  const letters = join([stem, stem.clone().translate(.617, 0, 0), cut(t, .128, .013).translate(1.221, 0, 0)]);
  k.add(letters, "ink", .412, .748, bed + .064);
  k.add(letters, "clear", .412, .748, bed + .108).renderOrder = 2;
}

function legend(k: CameraKit) {
  const keys = ["ink", "smoke", "etched"] as const;
  const chip = k.plate(.198, .198, .111, .042, .023);
  const widths = [2.042, 1.69, 1.186];
  for (const [i, width] of widths.entries()) {
    const y = .288 - i * .368;
    k.add(chip, keys[i], .504, y, bed + .056).renderOrder = 1;
    k.add(k.plate(width, .111, .091, .035, .018), "smoke",
      .807 + width / 2, y, bed + .046).renderOrder = 1;
  }
}

function pageZero() {
  const zero = rectangle(.174, .271, .081);
  zero.holes.push(rectangle(.101, .201, .05));
  return cut(zero, .042, .003, 2);
}

function controls(k: CameraKit) {
  const x = 2.558, y = -1.334;
  k.add(disk(.31, .049, 64), "etched", x, y, bed + .025).renderOrder = 1;
  k.add(new THREE.TorusGeometry(.284, .024, 10, 64), "clear", x, y, .009).renderOrder = 2;
  k.add(disk(.243, .124, 64), "ink", x, y, .02);
  const play = new THREE.Shape();
  play.moveTo(-.065, .119).lineTo(.134, 0).lineTo(-.065, -.119).closePath();
  k.add(cut(play, .017, .005, 2), "alloy", x, y, .091);
  k.add(disk(.245, .035, 64), "clear", x, y, .118).renderOrder = 3;

  const one = new THREE.Shape();
  one.moveTo(0, .078).lineTo(.068, .135).lineTo(.1, .135).lineTo(.1, -.135)
    .lineTo(.059, -.135).lineTo(.059, .085).lineTo(0, .038).closePath();
  const page = join([pageZero(), cut(one, .042, .003, 2).translate(.229, 0, 0)]);
  k.add(page, "ink", .496, y, bed + .021);
  k.add(k.plate(1.074, .036, .033, .016, .006), "etched", 1.546, y, bed + .017).renderOrder = 1;
}

export function slideDeck(k: CameraKit): void {
  k.root.rotation.set(.327, -.341, -.027, "ZXY");
  frames(k);
  chart(k);
  heading(k);
  legend(k);
  controls(k);
}
