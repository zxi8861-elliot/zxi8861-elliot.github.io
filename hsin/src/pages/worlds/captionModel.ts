import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

const { PI, cos, sin } = Math;
const tau = 2 * PI;
const keyCenters = [.18, 1.31, 2.44];
const keyY = -1.49;
const speakerX = 2.21, speakerY = .53;

function batch(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

function cast(shape: THREE.Shape, depth: number, bevel: number, segments = 4) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: segments, curveSegments: 8,
  }).translate(0, 0, bevel - depth / 2);
}

function panel(x: number, y: number, r: number, cx = 0, cy = 0) {
  return new THREE.Shape().absarc(cx + x - r, cy + y - r, r, 0, PI / 2)
    .absarc(cx - x + r, cy + y - r, r, PI / 2, PI)
    .absarc(cx - x + r, cy - y + r, r, PI, 1.5 * PI)
    .absarc(cx + x - r, cy - y + r, r, 1.5 * PI, tau);
}

function disc(r: number, depth: number, segments = 48) {
  return new THREE.CylinderGeometry(r, r, depth, segments).rotateX(PI / 2);
}

function ring(r: number, wire: number) {
  return new THREE.TorusGeometry(r, wire, 8, 64);
}

function housing(k: CameraKit) {
  const front = panel(3.65, 2.35, .41);
  front.holes.push(new THREE.Path().absarc(speakerX, speakerY, 1.025, 0, tau));
  for (const x of keyCenters) front.holes.push(panel(.461, .397, .176, x, keyY));
  k.add(cast(front, .22, .094), "shell", 0, 0, .61);

  const wall = panel(3.684, 2.384, .444);
  wall.holes.push(panel(3.48, 2.18, .24));
  k.add(cast(wall, 1.15, .06), "clear", 0, 0, -.075);
  const rebate = panel(3.675, 2.375, .435);
  rebate.holes.push(panel(3.565, 2.265, .325));
  k.add(cast(rebate, .052, .019, 2), "etched", 0, 0, -.675);
  k.add(k.plate(7.44, 4.84, .15, .48, .067), "clear", 0, 0, -.776).renderOrder = -3;

  const posts = [], heads = [], slots = [], seats = [];
  for (const x of [-3.34, 3.34]) for (const y of [-2.04, 2.04]) {
    posts.push(disc(.142, 1.07, 24).translate(x, y, -.128));
    seats.push(ring(.102, .019).translate(x, y, .433));
    heads.push(disc(.092, .069, 28).translate(x, y, .45));
    slots.push(new THREE.BoxGeometry(.127, .023, .009).rotateZ(.48 + x * y).translate(x, y, .487));
  }
  k.add(batch(posts), "clear");
  k.add(batch(seats), "smoke");
  k.add(batch(heads), "alloy");
  k.add(batch(slots), "ink");
}

// The downward curl is part of both the display substrate and its glass seat.
function screen() {
  const s = new THREE.Shape();
  s.moveTo(-1.67, 1.28).lineTo(1.67, 1.28)
    .quadraticCurveTo(1.99, 1.28, 1.99, .96).lineTo(1.99, -.96)
    .quadraticCurveTo(1.99, -1.28, 1.67, -1.28).lineTo(-.77, -1.28)
    .bezierCurveTo(-.95, -1.56, -1.32, -1.78, -1.66, -1.81)
    .quadraticCurveTo(-1.73, -1.82, -1.69, -1.75)
    .quadraticCurveTo(-1.51, -1.51, -1.55, -1.28).lineTo(-1.67, -1.28)
    .quadraticCurveTo(-1.99, -1.28, -1.99, -.96).lineTo(-1.99, .96)
    .quadraticCurveTo(-1.99, 1.28, -1.67, 1.28);
  return s;
}

// Two rows on a monochrome dot-matrix LCD. Coalesce adjacent lit pixels
// into scanline runs so even the CJK glyphs share a single draw.
function subtitles() {
  const glyphs: Record<string, number[]> = {
    H: [17,17,17,31,17,17,17], E: [31,16,16,30,16,16,31],
    L: [16,16,16,16,16,16,31], O: [14,17,17,17,17,17,14],
    W: [17,17,17,21,21,21,10], R: [30,17,17,30,20,18,17],
    D: [30,17,17,17,17,17,30], ",": [0,0,0,0,0,4,8],
    你: [0x110,0x110,0x23f,0x241,0x692,0x210,0x254,0x254,0x292,0x291,0x210,0x230],
    好: [0x200,0x23e,0x202,0x7c4,0x248,0x248,0x47f,0x488,0x288,0x108,0x288,0x458],
    世: [0x044,0x244,0x244,0x7ff,0x244,0x244,0x244,0x27c,0x200,0x200,0x3fe,0x200],
    界: [0x3fe,0x222,0x3fe,0x222,0x3fe,0x050,0x088,0x114,0x693,0x090,0x090,0x110],
    "，": [0,0,0,0,0,0,0,0,0x300,0x100,0x200,0],
  };
  const runs = [];
  for (const [row, text] of ["HELLO, WORLD", "你好，世界"].entries()) {
    const pitch = row ? .034 : .049, width = row ? 11 : 5;
    let x = -1.73;
    for (const ch of text) {
      for (const [j, bits] of (glyphs[ch] ?? []).entries()) {
        const y = (row ? -.55 : .01) - pitch * j;
        let start = 0;
        for (let i = 0; i <= width; i++) {
          if (i < width && (bits & (1 << (width - i - 1)))) continue;
          if (i > start) runs.push(new THREE.PlaneGeometry((i - start) * pitch, pitch)
            .translate(x + (i + start) * pitch / 2, y, 0));
          start = i + 1;
        }
      }
      x += (ch === "，" ? 6 : width + (row ? 2 : 1)) * pitch;
    }
  }
  return batch(runs);
}

function display(k: CameraKit) {
  const x = -1.14, y = .57;
  k.add(cast(screen(), .29, .115).scale(1.012, 1.022, 1), "etched", x, y, .11);
  k.add(cast(screen(), .19, .054), "ink", x, y, .35);
  const c = new THREE.Shape();
  c.absarc(0, 0, .49, .54, tau - .54);
  c.absarc(0, 0, .265, tau - .54, .54, true);
  c.closePath();
  const letter = new THREE.ShapeGeometry(c, 24).scale(.92, 1, 1);
  const marks: THREE.BufferGeometry[] = [letter.clone().translate(-1.285, .67, 0), letter.translate(-.36, .67, 0)];
  const peaks = [.14,.29,.53,.27,.72,1,.45,.19,.34,.62,.41,.23,.12];
  peaks.forEach((h, i) => marks.push(new THREE.ShapeGeometry(panel(.041, h / 2, .038), 3)
    .translate(.23 + i * .123, .67, 0)));
  marks.push(subtitles());
  k.add(batch(marks), "alloy", x, y, .455);
}

function speaker(k: CameraKit) {
  const x = speakerX, y = speakerY;
  function lathe(profile: [number, number][]) {
    return new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), 72)
      .rotateX(PI / 2);
  }
  // Magnet, open basket and voice coil behind the dished diaphragm.
  k.add(disc(.456, .33), "smoke", x, y, -.405);
  k.add(disc(.496, .074), "alloy", x, y, -.215);
  const spokes = [];
  for (let i = 0; i < 8; i++) {
    spokes.push(new THREE.BoxGeometry(.115, .72, .053)
      .rotateX(.716).translate(0, .71, .034).rotateZ(i * tau / 8));
  }
  k.add(batch(spokes), "etched", x, y, 0).renderOrder = -2;
  k.add(batch(Array.from({ length: 7 }, (_, i) =>
    ring(.278, .018).translate(0, 0, -.14 + i * .038))), "smoke", x, y, 0);
  k.add(lathe([[1,.22],[1.082,.26],[1.11,.31],[1.11,.38],[1.065,.43],
    [.944,.43],[.91,.396],[.91,.343],[1,.22]]), "clear", x, y, 0);
  k.add(ring(.867, .083), "ink", x, y, .345);
  k.add(lathe([[.811,.364],[.76,.345],[.724,.299],[.694,.319],[.667,.276],
    [.634,.29],[.584,.25],[.41,.146],[.273,.093]]), "smoke", x, y, 0);
  k.add(ring(.331, .019), "ink", x, y, .128);
  k.add(lathe([[.323,.126],[.31,.161],[.267,.221],[.212,.26],[.142,.292],
    [.071,.309],[0,.314]]), "alloy", x, y, 0);

  // Rib ends tuck under the edge of the circular opening in the cover.
  const ribs = [];
  for (let i = -4; i <= 4; i++) {
    const v = .198 * i;
    const half = Math.sqrt(.975 ** 2 - v * v);
    ribs.push(cast(panel(half, .028, .026), .123, .014, 2).translate(0, v, 0));
  }
  k.add(batch(ribs), "clear", x, y, .588).renderOrder = 2;
}

function microphone(k: CameraKit) {
  const x = -2.59, y = -1.68;
  k.add(disc(.384, .81), "etched", x, y, -.104);
  k.add(disc(.317, .089), "ink", x, y, .334);
  k.add(ring(.345, .035), "smoke", x, y, .402);
  const grille = new THREE.Shape().absarc(0, 0, .307, 0, tau);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const u = (i + j / 2) * .117, v = j * .101;
    if (Math.hypot(u, v) < .25) grille.holes.push(new THREE.Path().absarc(u, v, .039, 0, tau));
  }
  k.add(cast(grille, .041, .006, 1), "alloy", x, y, .412);
  // Two signal leads terminate on the lower edge of the display connector.
  const leads = [-1, 1].map(side => new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(x + .33, y + side * .06, -.224),
    new THREE.Vector3(-1.72, -1.97 + side * .1, -.214),
    new THREE.Vector3(-1.69 + side * .067, -1.27, .06),
    new THREE.Vector3(-1.25 + side * .065, -1.29, .01),
  ), 22, .028, 8));
  k.add(batch(leads), "smoke");
  k.add(k.plate(.78, .72, .077, .062), "etched", -1.1, -.947, -.038);
  k.add(k.box(.856, .127, .167, .029), "ink", -1.1, -1.32, -.009);
  k.add(batch(Array.from({ length: 9 }, (_, i) => new THREE.BoxGeometry(.04, .526, .02)
    .translate(i * .08, 0, 0))), "alloy", -1.42, -.998, .007);
}

function headphoneJack(k: CameraKit) {
  const x = -2.63, z = -.19;
  // The open bore continues down into the switched socket behind the LCD.
  const socket = new THREE.Shape().absarc(0, 0, .271, 0, tau);
  socket.holes.push(new THREE.Path().absarc(0, 0, .163, 0, tau));
  k.add(cast(socket, .107, .02, 3).rotateX(-PI / 2), "smoke", x, 2.483, z);
  k.add(new THREE.CylinderGeometry(.162, .162, .462, 40), "ink", x, 2.278, z);
  k.add(ring(.166, .017).rotateX(PI / 2), "alloy", x, 2.527, z);
  k.add(k.box(.632, .979, .61, .071), "etched", x, 1.881, z);
  k.add(batch([-.17, 0, .17].map(dx => new THREE.BoxGeometry(.071, .28, .048)
    .translate(dx, 0, 0))), "alloy", x, 1.277, z);
}

function volume(k: CameraKit) {
  const x = 2.28, z = -.05;
  const drum = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 64);
  k.add(drum(.18, .81), "smoke", x, 2.112, z);
  k.add(drum(.392, .29), "etched", x, 2.086, z);
  k.add(drum(.534, .09), "ink", x, 2.477, z);
  const flutes = new THREE.Shape();
  for (let i = 0; i < 52; i++) {
    for (const t of [0, .19, .62, .81]) {
      const a = (i + t) * tau / 52;
      const r = t === 0 || t === .81 ? .526 : .566;
      if (a === 0) flutes.moveTo(r, 0);
      else flutes.lineTo(r * cos(a), r * sin(a));
    }
  }
  flutes.closePath();
  k.add(cast(flutes, .327, .009, 2).rotateX(-PI / 2), "smoke", x, 2.691, z);
  k.add(drum(.515, .043), "alloy", x, 2.875, z);
  k.add(drum(.324, .022), "ink", x, 2.906, z);
  const ticks = [];
  for (let i = -12; i <= 12; i++) {
    const length = i % 3 === 0 ? .113 : .058;
    ticks.push(new THREE.BoxGeometry(.021, .008, length)
      .translate(0, 0, -.482 + length / 2).rotateY(i * .2));
  }
  k.add(batch(ticks), "ink", x, 2.9, z);
  k.add(k.box(.042, .012, .208, 0).translate(0, 0, -.17).rotateY(-.6), "alloy", x, 2.922, z);
}

function keys(k: CameraKit) {
  const y = keyY;
  const guide = k.plate(.977, .833, .41, .229, .062);
  const stem = k.plate(.553, .492, .72, .108);
  const cap = k.plate(.831, .69, .263, .171, .084);
  const contact = k.plate(.756, .684, .078, .127);
  const plunger = k.plate(.607, .526, .41, .121);
  for (const x of keyCenters) {
    k.add(contact, "smoke", x, y, -.456);
    k.add(stem, "clear", x, y, -.072);
    k.add(guide, "etched", x, y, .286);
    k.add(plunger, "smoke", x, y, .493);
    k.add(cap, x === 2.44 ? "ink" : "alloy", x, y, .817);
  }
  const strokes = [
    new THREE.BoxGeometry(.326, .068, .012),
    new THREE.BoxGeometry(.326, .068, .012).translate(1.13, 0, 0),
    new THREE.BoxGeometry(.068, .326, .012).translate(1.13, 0, 0),
  ];
  k.add(batch(strokes), "ink", .18, y, .949);
  k.add(batch([-.086, .086].map(dx => new THREE.BoxGeometry(.084, .303, .012)
    .translate(dx, 0, 0))), "alloy", 2.44, y, .949);
}

export function liveCaptions(k: CameraKit): void {
  k.root.rotation.set(.31, -.29, .14, "ZXY");
  housing(k);
  display(k);
  speaker(k);
  microphone(k);
  headphoneJack(k);
  volume(k);
  keys(k);
}
