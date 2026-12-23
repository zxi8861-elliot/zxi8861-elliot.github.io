import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

const { PI, sin, cos } = Math;
const turn = 2 * PI;
const sides = [-1, 1];
const columns = [-2.33, -.9, .9, 2.33];
const width = 1.36, reach = 1.54, seam = .038, thickness = .028;
const printZ = thickness / 2 + .002;

function batch(parts: THREE.BufferGeometry[]) {
  const result = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return result;
}

function rounded(w: number, h: number, r: number) {
  const x = w / 2 - r, y = h / 2 - r;
  return new THREE.Shape().absarc(x, y, r, 0, PI / 2)
    .absarc(-x, y, r, PI / 2, PI)
    .absarc(-x, -y, r, PI, 1.5 * PI)
    .absarc(x, -y, r, 1.5 * PI, turn).closePath();
}

function cast(shape: THREE.Shape, d: number, bevel: number, segments = 3, curves = 8) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: d - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel,
    bevelSize: bevel, bevelSegments: segments, curveSegments: curves,
  }).translate(0, 0, bevel - d / 2);
}

function axle(r: number, length: number, segments = 40) {
  return new THREE.CylinderGeometry(r, r, length, segments).rotateZ(-PI / 2);
}

function ring(r: number, wire: number, segments = 48) {
  return new THREE.TorusGeometry(r, wire, 8, segments).rotateY(PI / 2);
}

function housing(k: CameraKit) {
  // The deep front crystal clears the swept volume of the leaves. Keep
  // its returns in the shell pass too, away from the ink at steep angles.
  k.add(k.plate(7.18, 4.26, .236, .52, .11), "shell", 0, 0, 1.775);
  // A narrow bevel catches light along the front return, including over
  // the empty sweep space required by the rotating flaps.
  const bevel = rounded(7.112, 4.192, .486);
  bevel.holes.push(rounded(6.948, 4.028, .404));
  k.add(cast(bevel, .082, .018, 3), "rim", 0, 0, 1.89);
  const wall = rounded(7.046, 4.126, .453);
  wall.holes.push(rounded(6.796, 3.876, .328));
  k.add(cast(wall, 1.46, .068, 5), "shell", 0, 0, .927);
  k.add(cast(wall, 1.48, .068, 5), "clear", 0, 0, -.543).renderOrder = 3;
  const seal = rounded(7.05, 4.13, .455);
  seal.holes.push(rounded(6.91, 3.99, .385));
  k.add(cast(seal, .064, .023, 2), "etched", 0, 0, -1.315);
  k.add(k.plate(7.14, 4.22, .17, .5, .077), "clear", 0, 0, -1.432).renderOrder = -4;

  const posts = [], seats = [], heads = [], slots = [];
  const pads = [], shoes = [];
  for (const side of sides) {
    for (const sign of sides) {
      const x = side * 3.19, y = sign * 1.78;
      // Recess the fasteners beside the cards so they cannot cross the
      // numerals in projection when the case tilts toward the pointer.
      posts.push(new THREE.CylinderGeometry(.12, .12, 1.422, 24)
        .rotateX(PI / 2).translate(x, y, -.634));
      seats.push(new THREE.TorusGeometry(.114, .025, 8, 32).translate(x, y, .086));
      heads.push(new THREE.CylinderGeometry(.09, .096, .05, 24)
        .rotateX(PI / 2).translate(x, y, .086));
      slots.push(new THREE.BoxGeometry(.134, .024, .009)
        .rotateZ(.36 + side * sign * .78).translate(x, y, .112));
      const z = .17 + sign * 1.05;
      shoes.push(new THREE.CylinderGeometry(.31, .28, .115, 36).translate(side * 2.69, -2.18, z));
      pads.push(new THREE.CylinderGeometry(.266, .226, .142, 36).translate(side * 2.69, -2.302, z));
    }
  }
  const rails = [];
  for (const sign of sides) {
    rails.push(new THREE.CylinderGeometry(.049,.049,2.74,16)
      .rotateX(PI / 2).translate(sign * 3.17,-1.912,.19));
  }
  k.add(batch(rails), "smoke");
  k.add(batch(posts), "clear");
  k.add(batch(seats), "ink");
  k.add(batch(heads), "alloy");
  k.add(batch(slots), "ink");
  k.add(batch(shoes), "smoke");
  k.add(batch(pads), "ink");

  // Low sprung key on the crown.
  k.add(k.plate(1.99, .7, .095, .31).rotateX(-PI / 2), "etched", 0, 2.157, -.23);
  k.add(k.plate(1.74, .49, .18, .232, .071).rotateX(-PI / 2), "ink", 0, 2.281, -.23);
  k.add(batch([-.098, 0, .098].map(z => new THREE.BoxGeometry(.87, .013, .026)
    .translate(0, 0, z))), "smoke", 0, 2.372, -.23);
}

// Condensed, tabular numerals. The terminals end a little short of the
// hinge. Both faces are cut in reading coordinates before mounting the leaf.
function numeral(digit: string, upper: boolean) {
  const s = new THREE.Shape();
  const cut = .047;
  if (digit === "0") {
    s.moveTo(-.522, cut).lineTo(-.522, .681)
      .bezierCurveTo(-.522, 1.065, -.345, 1.28, 0, 1.28)
      .bezierCurveTo(.345, 1.28, .522, 1.065, .522, .681)
      .lineTo(.522, cut).lineTo(.23, cut).lineTo(.23, .698)
      .bezierCurveTo(.23, .913, .152, 1.014, 0, 1.014)
      .bezierCurveTo(-.152, 1.014, -.23, .913, -.23, .698).lineTo(-.23, cut);
    return new THREE.ShapeGeometry(s, 12).rotateZ(upper ? 0 : PI);
  }
  if (digit === "1") {
    if (upper) {
      s.moveTo(-.098, cut).lineTo(-.098, .882).lineTo(-.412, .681)
        .lineTo(-.412, .976).lineTo(-.033, 1.25).lineTo(.198, 1.25).lineTo(.198, cut);
    } else {
      s.moveTo(-.098, -cut).lineTo(-.098, -.999).lineTo(-.398, -.999)
        .lineTo(-.398, -1.25).lineTo(.477, -1.25).lineTo(.477, -.999)
        .lineTo(.198, -.999).lineTo(.198, -cut);
    }
  } else if (digit === "5") {
    if (upper) {
      s.moveTo(-.487, cut).lineTo(-.426, 1.25).lineTo(.459, 1.25)
        .lineTo(.459, .975).lineTo(-.172, .975).lineTo(-.2, .415)
        .bezierCurveTo(.015, .628, .429, .518, .492, cut).lineTo(.197, cut)
        .bezierCurveTo(.136, .301, -.137, .275, -.212, cut);
    } else {
      s.moveTo(.213, -cut).lineTo(.505, -cut)
        .bezierCurveTo(.522, -.183, .522, -.49, .522, -.635)
        .bezierCurveTo(.522, -1.074, .334, -1.28, -.008, -1.28)
        .bezierCurveTo(-.33, -1.28, -.511, -1.076, -.52, -.732)
        .lineTo(-.232, -.732).bezierCurveTo(-.223, -.905, -.156, -1.014, 0, -1.014)
        .bezierCurveTo(.17, -1.014, .231, -.888, .231, -.63)
        .bezierCurveTo(.231, -.438, .232, -.166, .213, -cut);
    }
  } else {
    // Nine has a closed counter entirely above the split.
    if (upper) {
      s.moveTo(-.464, cut).bezierCurveTo(-.513, .155, -.524, .29, -.524, .483)
        .lineTo(-.524, .644).bezierCurveTo(-.524, 1.075, -.331, 1.28, 0, 1.28)
        .bezierCurveTo(.353, 1.28, .52, 1.056, .52, .633).lineTo(.52, cut);
      s.holes.push(new THREE.Path().absarc(0, .785, .229, 0, PI)
        .absarc(0, .355, .229, PI, turn).closePath());
    } else {
      s.moveTo(-.405, -cut).bezierCurveTo(-.258, -.236, .066, -.269, .228, -.084)
        .lineTo(.228, -.683).bezierCurveTo(.228, -.905, .148, -1.015, 0, -1.015)
        .bezierCurveTo(-.145, -1.015, -.21, -.926, -.222, -.742)
        .lineTo(-.507, -.742).bezierCurveTo(-.497, -1.096, -.321, -1.28, 0, -1.28)
        .bezierCurveTo(.355, -1.28, .52, -1.054, .52, -.65).lineTo(.52, -cut);
    }
  }
  return new THREE.ShapeGeometry(s, 12);
}

function magazines(k: CameraKit) {
  const leaves = [], edges = [], drums = [], sleeves = [], rollers = [], catches = [];
  for (const x of columns) {
    // Each stack opens into a fan at its free edge. The thin strips of
    // daylight between leaves are visible from above and through the sides.
    drums.push(axle(.423, 1.31).translate(x, 0, -.514));
    for (const side of sides) {
      for (let i = 0; i < 11; i++) {
        const angle = (.05 - i * .019) * side;
        const length = 1.4 + .091 * sin(i * PI / 10);
        const z = -.178 - i * .081;
        leaves.push(cast(rounded(1.334, length, .059), .035, 0, 0, 2)
          .translate(0, side * (length / 2 + .215), 0).rotateX(angle)
          .translate(x, 0, z));
        edges.push(new THREE.BoxGeometry(1.21, .012, .034)
          .translate(0, side * (length + .215), 0).rotateX(angle).translate(x, 0, z));
      }
      const end = x + side * .61;
      sleeves.push(axle(.061, .099, 20).translate(end, 0, 0));
      rollers.push(axle(.051, .048, 20).translate(x + side * .55, 0, 0));
      catches.push(new THREE.BoxGeometry(.072, .186, .043).translate(end, 0, -.045));
    }
  }
  k.add(batch(leaves), "ink");
  k.add(batch(edges), "iris");
  k.add(batch(drums), "pupil");
  k.add(batch(catches), "ink");
  k.add(axle(.032, 6.37, 20), "pupil");
  k.add(batch(sleeves), "alloy");
  k.add(batch(rollers), "ink");

  const rails = [], guides = [], tabs = [];
  for (const pair of [-1.615, 1.615]) {
    for (const side of sides) {
      rails.push(axle(.053, 2.937, 24).translate(pair, side * 1.73, -.537));
      guides.push(cast(rounded(2.945, .156, .06), .255, .027, 2, 4)
        .translate(pair, side * 1.738, -.537));
    }
  }
  for (const x of columns) {
    tabs.push(cast(rounded(.185, .29, .038), .051, .01, 1, 3)
      .translate(x, 1.597, -.048));
  }
  k.add(batch(rails), "ink");
  k.add(batch(guides), "etched");
  k.add(batch(tabs), "alloy");

  // Both perforated end plates sit behind the pivot. The centre bridge
  // separates the two trains and carries the two raised enamel dots.
  const cheeks = [];
  for (const x of [-3.068, 0, 3.068]) {
    const end = rounded(1.336, 3.61, .31);
    for (const sign of sides) {
      end.holes.push(new THREE.Path().absarc(0, sign * 1.034, .386, 0, turn));
    }
    const plate = cast(end, .077, .02, 2).rotateY(PI / 2);
    if (x === 0) plate.scale(1, 1, .78);
    cheeks.push(plate.translate(x, 0, x === 0 ? -.644 : -.524));
  }
  k.add(batch(cheeks), "etched");
  k.add(k.plate(.317, 2.958, .133, .155), "ink", 0, 0, -.039);
}

function fluted(radius: number, cut: number, count: number) {
  const points = [];
  for (let i = 0; i < count; i++) {
    for (const offset of [0, .2, .54, .74]) {
      const angle = turn * (i + offset) / count;
      const r = offset === 0 || offset === .74 ? radius - cut : radius;
      points.push(new THREE.Vector2(r * cos(angle), r * sin(angle)));
    }
  }
  return new THREE.Shape(points);
}

function winding(k: CameraKit) {
  const wheel = new THREE.Group();
  wheel.position.z = -.514;
  k.root.add(wheel);
  k.add(axle(.139, 7.08), "ink", .12, 0, -.514);
  k.add(axle(.422, .178), "smoke", -3.205, 0, -.514);
  k.add(ring(.318, .024), "alloy", -3.298, 0, -.514);
  k.add(axle(.19, .075), "ink", -3.332, 0, -.514);

  const gear = fluted(.767, .063, 32);
  for (let i = 0; i < 7; i++) {
    const angle = turn * i / 7;
    gear.holes.push(new THREE.Path().absarc(.473 * cos(angle), .473 * sin(angle), .132, 0, turn));
  }
  k.add(cast(gear, .105, .008, 1, 6).rotateY(PI / 2), "ink", 3.184, 0, 0, wheel);
  k.add(ring(.646, .015), "alloy", 3.242, 0, 0, wheel);
  k.add(axle(.275, .135), "etched", 3.305, 0, 0, wheel);
  k.add(axle(.604, .111), "smoke", 3.594, 0, -.514);
  k.add(ring(.496, .033), "alloy", 3.648, 0, -.514);
  k.add(cast(fluted(.501, .038, 48), .341, .01, 2).rotateY(PI / 2),
    "ink", 3.835, 0, 0, wheel);
  k.add(axle(.453, .024, 64), "alloy", 4.012, 0, 0, wheel);
  k.add(axle(.302, .034, 64), "ink", 4.039, 0, 0, wheel);
  k.add(ring(.224, .017), "smoke", 4.056, 0, 0, wheel);
  const scale = [];
  for (let i = 0; i < 30; i++) {
    const length = i % 5 ? .052 : .108;
    scale.push(new THREE.BoxGeometry(.009, length, i % 5 ? .016 : .033)
      .translate(4.025, .429 - length / 2, 0).rotateX(turn * i / 30));
  }
  k.add(batch(scale), "ink", 0, 0, 0, wheel);
  k.add(k.box(.011, .193, .043, 0), "alloy", 4.058, .157, 0, wheel);
  return wheel;
}

function display(k: CameraKit) {
  const leaf = cast(rounded(width - .016, reach - seam - .016, .075), thickness, .008, 2)
    .translate(0, (reach + seam) / 2, 0);
  // Matte ivory enamel stays white when a studio flag passes over the dial.
  const enamel = new THREE.MeshBasicMaterial({
    color: new THREE.Color(.966, .959, .936), toneMapped: false,
  });
  leaf.addEventListener("dispose", () => enamel.dispose());
  const dots = sides.map(sign => new THREE.CylinderGeometry(.099, .106, .028, 32)
    .rotateX(PI / 2).translate(0, sign * .451, .041));
  k.add(batch(dots), "alloy").material = enamel;
  return columns.map((x, i) => {
    const from = "0959"[i], to = "1000"[i];
    const top = new THREE.Group(), bottom = new THREE.Group(), flap = new THREE.Group();
    k.root.add(top, bottom, flap);
    for (const part of [top, bottom, flap]) {
      part.position.x = x;
      k.add(leaf, "ink", 0, 0, 0, part).rotation.x = part === bottom ? PI : 0;
    }
    k.add(numeral(to, true), "alloy", 0, 0, printZ, top).material = enamel;
    k.add(numeral(from, false), "alloy", 0, 0, printZ, bottom).material = enamel;
    // Rotate the reverse print into the leaf's local space. Both rotations
    // are about X, so after landing the new lower half reads left to right.
    k.add(batch([
      numeral(from, true).translate(0, 0, printZ),
      numeral(to, false).translate(0, 0, printZ).rotateX(PI),
    ]), "alloy", 0, 0, 0, flap).material = enamel;

    return (progress: number) => {
      const t = THREE.MathUtils.clamp((progress - (3 - i) * .15) / .55, 0, 1);
      const fall = t * t * (3 - 2 * t);
      flap.rotation.x = PI * fall;
      // Feed the next card forward and withdraw the spent card while the
      // leaf is clear. Both visible halves are coplanar at either stop.
      const feed = THREE.MathUtils.smoothstep(fall, .19, .81);
      top.position.z = -.038 * (1 - feed);
      bottom.position.z = -.038 * feed;
    };
  });
}

export function flipClock(k: CameraKit): (progress: number) => void {
  k.root.rotation.set(.248, -.285, .148, "ZXY");
  housing(k);
  magazines(k);
  const wheel = winding(k);
  const digits = display(k);
  function pose(progress: number) {
    wheel.rotation.x = turn / 6 * THREE.MathUtils.smoothstep(progress, 0, 1);
    for (const digit of digits) digit(progress);
  }
  pose(0);
  return pose;
}
