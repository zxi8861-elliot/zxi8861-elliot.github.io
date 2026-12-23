import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";
import { polish } from "./projectorGlass";
import type { CameraKit } from "./cameraGlass";

const { PI, cos, sin } = Math;
const tau = PI * 2;
const axisX = -.61, axisY = -.51;
const slideZ = .16;

function batch(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

function panel(w: number, h: number, r: number, cx = 0, cy = 0) {
  const x = w / 2 - r, y = h / 2 - r;
  return new THREE.Shape().absarc(cx + x, cy + y, r, 0, PI / 2)
    .absarc(cx - x, cy + y, r, PI / 2, PI)
    .absarc(cx - x, cy - y, r, PI, PI * 1.5)
    .absarc(cx + x, cy - y, r, PI * 1.5, tau).closePath();
}

function cast(shape: THREE.Shape, depth: number, lip: number, bevelSegments = 2, curveSegments = 5) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * lip, bevelSize: lip, bevelThickness: lip,
    bevelSegments, curveSegments,
  }).translate(0, 0, lip - depth / 2);
}

function disc(r: number, depth: number, segments = 40) {
  return new THREE.CylinderGeometry(r, r, depth, segments).rotateX(PI / 2);
}

function turn(profile: [number, number][], segments = 72) {
  return new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), segments)
    .rotateX(PI / 2);
}

// Bend the cover along its depth. Leave the slot and seating edges flat
// so that the slide guide and the two side walls keep their mating faces.
function crown(lid: THREE.Shape) {
  const flat = cast(lid, .164, .063, 4);
  const panel = new TessellateModifier(.38, 10).modify(flat);
  flat.dispose();
  const pos = panel.getAttribute("position");
  const normals = panel.getAttribute("normal");
  const lift = (x: number, y: number) => {
    const v = THREE.MathUtils.clamp((y + .58) / 2.425, 0, 1);
    return .114 * sin(PI * v) ** 2 * Math.max(0, 1 - (x/2.32)**2) ** 2;
  };
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, pos.getZ(i) + lift(x,y));
    n.fromBufferAttribute(normals, i);
    n.x -= n.z * (lift(x+.001,y)-lift(x-.001,y))*500;
    n.y -= n.z * (lift(x,y+.001)-lift(x,y-.001))*500;
    n.normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
  return panel;
}

function housing(k: CameraKit) {
  // Only the thin bored face samples the mechanism. Deep returns belong
  // in the first pass so the projecting lens and knob can occlude them.
  const front = panel(4.68, 2.82, .18);
  front.holes.push(new THREE.Path().absarc(axisX, 0, 1.185, 0, tau));
  polish(k.add(cast(front, .22, .09, 4, 24), "shell", 0, axisY, 1.39), 4.86, 3, .27, true);
  polish(k.add(k.plate(4.82, 2.96, .16, .26), "clear", 0, axisY, -2.61), 4.82, 2.96, .26).renderOrder = -4;

  const lid = panel(4.64, 3.69, .13);
  lid.holes.push(panel(3.28, .35, .09, axisX, -.625 - slideZ));
  const top = polish(k.add(crown(lid), "clear", 0, .91, -.625), 4.766, 3.816, .193);
  top.rotation.x = -PI/2;
  top.renderOrder = 2;
  const floor = polish(k.add(k.plate(4.78, 3.81, .19, .19), "clear", 0, -1.915, -.625), 4.78, 3.81, .19);
  floor.rotation.x = -PI/2;
  floor.renderOrder = -2;
  const left = polish(k.add(k.plate(3.81, 2.72, .17, .11), "clear", -2.33, axisY, -.625), 3.81, 2.72, .11);
  left.rotation.y = -PI/2;
  left.renderOrder = -3;

  const side = panel(3.73, 2.64, .09);
  const vents = [];
  for (let i = 0; i < 6; i++) {
    const u = .235 + i * .279;
    side.holes.push(panel(.209, 1.65, .104, u));
    vents.push(cast(panel(.085, 1.53, .042), .042, .008, 1).rotateY(.33).translate(u, 0, -.045));
  }
  side.holes.push(new THREE.Path().absarc(-.985, 0, .225, 0, tau));
  const right = polish(k.add(cast(side, .17, .04), "clear", 2.33, axisY, -.625), 3.81, 2.72, .13);
  right.rotation.y = PI/2;
  right.renderOrder = 2;
  k.add(batch(vents).rotateY(PI / 2), "ink", 2.33, axisY, -.625);

  // Twin nested clear rails return the light around the bottom edge.
  const ledge = panel(4.76, 3.79, .2);
  ledge.holes.push(panel(4.44, 3.47, .13));
  k.add(cast(ledge, .084, .029, 3).rotateX(-PI/2), "clear", 0, -1.787, -.625);
  const rings = [];
  for (const x of [-1.91, 1.91]) for (const z of [-2.12, .94]) {
    rings.push(new THREE.TorusGeometry(.245,.024,8,40).rotateX(PI/2).translate(x,-1.82,z));
  }
  k.add(batch(rings), "alloy");
  const feet = [], pads = [], screws = [], slots = [];
  for (const sign of [-1, 1]) {
    for (const z of [-2.12, .94]) {
      feet.push(turn([[.265,0],[.31,-.026],[.286,-.208],[.248,-.244],[0,-.244]], 32)
        .rotateX(-PI / 2).translate(sign * 1.91, -2.04, z));
      pads.push(new THREE.CylinderGeometry(.33, .33, .084, 32).translate(sign * 1.91, -2.015, z));
    }
    for (const y of [-1.72, .70]) {
      const x = 2.125 * sign;
      screws.push(disc(.09, .092, 24).translate(x, y, 1.272));
      slots.push(new THREE.BoxGeometry(.13, .026, .01).rotateZ(sign * y).translate(x, y, 1.323));
    }
  }
  k.add(batch(feet), "ink");
  k.add(batch(pads), "smoke");
  k.add(batch(screws), "alloy");
  k.add(batch(slots), "ink");
}

function slide(k: CameraKit) {
  const guide = panel(3.49, .55, .13);
  guide.holes.push(panel(3.21, .27, .067));
  k.add(cast(guide, .152, .029).rotateX(-PI / 2), "smoke", axisX, 1.048, slideZ);
  const slot = panel(3.44, .50, .117);
  slot.holes.push(panel(3.22, .267, .064));
  k.add(cast(slot, .056, .02, 3).rotateX(-PI / 2), "clear", axisX, 1.139, slideZ);
  const frame = panel(3.03, 2.09, .115);
  frame.holes.push(panel(2.615, 1.384, .054, 0, .218));
  const y = 1.76;
  k.add(cast(frame, .178, .037, 3), "ink", axisX, y, slideZ);
  k.add(k.plate(2.59, 1.366, .082, .062, .024), "clear", axisX, y + .218, slideZ);
  k.add(disc(.048, .012, 20), "alloy", axisX - 1.349, y + .895, slideZ + .093);

  // Narrow clear film carrier with alignment marks on the dark gate.
  const carrier = panel(3.042, 2.102, .119);
  carrier.holes.push(panel(2.89, 1.95, .09));
  k.add(cast(carrier, .128, .024, 3), "rim", axisX, y, slideZ + .054);
  const indices = [];
  for (let i=0; i<11; i++) {
    indices.push(new THREE.BoxGeometry(.016, i%5===0?.102:.051,.012)
      .translate(axisX+.48+.076*i,1.20,slideZ+.094));
  }
  k.add(batch(indices), "alloy");

  // Inlaid chart on the front of the transparency, above the gate's lip.
  const chart = [];
  for (const [i, h] of [.29, .57, .415, .82].entries()) {
    chart.push(cast(panel(.168, h, .024), .021, .005, 1).translate(.066 + i * .307, -.2 + h / 2, 0));
  }
  chart.push(cast(panel(1.22, .026, .012), .021, .005, 1).translate(.524, -.282, 0));
  for (const [a, b, r] of [[.04, 1.54, .48], [1.65, tau - .061, .407]]) {
    const arc = new THREE.Shape().absarc(0, 0, r, a, b)
      .absarc(0, 0, .238, b, a, true).closePath();
    chart.push(new THREE.ExtrudeGeometry(arc, { depth: .021, bevelEnabled: false, curveSegments: 20 })
      .translate(-.668, .19, -.0105));
  }
  k.add(batch(chart), "ink", axisX, y, slideZ + .052);
}

function flutes(radius: number, count: number, cut: number) {
  const outline = [];
  for (let i = 0; i < count; i++) {
    for (const t of [-.31, -.13, .13, .31]) {
      const a = tau * (i + t) / count;
      const r = Math.abs(t) < .2 ? radius : radius - cut;
      outline.push(new THREE.Vector2(r * cos(a), r * sin(a)));
    }
  }
  return new THREE.Shape(outline);
}

// Equal pitch on the objective's driven ring and both open-work wheels.
const pitch = .0225;
const driverX = axisX + (48 + 26) * pitch;
function wheel(k: CameraKit, n: number, x: number, y: number) {
  const r = n * pitch;
  const gear = flutes(r + .032, n, .079);
  if (n === 48) {
    gear.holes.push(new THREE.Path().absarc(0, 0, .941, 0, tau));
  } else {
    for (let i = 0; i < 5; i++) {
      const a = tau * i / 5;
      gear.holes.push(new THREE.Path().absarc(.56 * r * cos(a), .56 * r * sin(a), r * .213, 0, tau));
    }
  }
  const rotor = new THREE.Group();
  rotor.position.set(x, y, 1.111);
  k.root.add(rotor);
  k.add(cast(gear, .143, .005, 1, n === 48 ? 24 : 8), "ink", 0, 0, 0, rotor);
  if (n !== 48) {
    k.add(batch([disc(.238 * r, .198), new THREE.TorusGeometry(.81 * r, .012, 6, 44)
      .translate(0, 0, .072)]), "alloy", 0, 0, 0, rotor);
    k.add(batch([disc(.104 * r, .025, 24), new THREE.BoxGeometry(.085, .031, .016)
      .translate(.021, 0, .009)]), "ink", 0, 0, .108, rotor);
  }
  return rotor;
}

function transmission(k: CameraKit) {
  const drive = wheel(k, 26, driverX, axisY);
  const ring = wheel(k, 48, axisX, axisY);
  const angle = Math.atan2(-3, 4), spacing = (26 + 16) * pitch;
  const x = driverX + spacing * cos(angle), y = axisY + spacing * sin(angle);
  const idler = wheel(k, 16, x, y);
  k.add(batch([
    disc(.104, .552).translate(driverX, axisY, .739),
    disc(.077, .479).translate(x, y, .782),
    disc(.091, 1.17).rotateY(PI / 2).translate(1.815, axisY, .36),
  ]), "alloy");
  k.add(k.plate(1.42, .37, .16, .154).rotateZ(angle), "etched",
    (x + driverX) / 2, (y + axisY) / 2, .605);

  // Right-angle drive from the side handwheel to the front gears.
  const bevel = new THREE.CylinderGeometry(.235, .093, .143, 24);
  k.add(batch([
    bevel.clone().rotateX(PI / 2).translate(driverX, axisY, .531),
    bevel.rotateZ(-PI / 2).translate(driverX + .171, axisY, .36),
  ]), "smoke");
  const knob = new THREE.Group();
  knob.position.set(2.41, axisY, .36);
  knob.rotation.y = PI / 2;
  k.root.add(knob);
  k.add(disc(.586, .114), "smoke", 0, 0, .036, knob);
  k.add(disc(.515, .074), "alloy", 0, 0, .12, knob);
  const dial = new THREE.Group();
  knob.add(dial);
  k.add(cast(flutes(.545, 46, .036), .34, .009), "ink", 0, 0, .326, dial);
  k.add(turn([[.471,.496],[.471,.511],[.45,.53],[.349,.53],[.331,.509],[.331,.496]]),
    "alloy", 0, 0, 0, dial);
  k.add(disc(.328, .029), "smoke", 0, 0, .506, dial);
  k.add(k.box(.048, .246, .014, 0), "alloy", 0, .166, .528, dial);

  // Offset the driver by half a tooth and carry that phase to the idler
  // along its inclined centre line.
  return (a: number) => {
    dial.rotation.z = -a;
    drive.rotation.z = PI / 26 + a;
    ring.rotation.z = -a * 26 / 48;
    idler.rotation.z = angle + (angle - a) * 26 / 16;
    return ring.rotation.z;
  };
}

function objective(k: CameraKit, light: THREE.MeshBasicMaterial) {
  const mount = new THREE.Group();
  mount.position.set(axisX, axisY, 1.5);
  k.root.add(mount);
  k.add(turn([[1.039,-.29],[1.077,-.25],[1.077,.015],[1.192,.02],[1.22,.054],
    [1.22,.13],[1.164,.197],[1.089,.197],[1.089,.382],[1.048,.426],
    [.936,.426],[.923,.402],[.923,-.29],[1.039,-.29]]), "ink", 0, 0, 0, mount);
  k.add(turn([[1.09,.207],[1.147,.207],[1.16,.237],[1.16,.298],[1.12,.321],[1.09,.321]]),
    "rim", 0, 0, 0, mount);

  const barrel = new THREE.Group();
  mount.add(barrel);
  k.add(batch([
    turn([[.912,-.881],[.912,.595],[.952,.643],[1.005,.645],[1.005,1.16],[1.056,1.17],
      [1.081,1.204],[1.081,1.334],[1.051,1.367],[.883,1.367],[.844,1.332],[.844,1.23],
      [.759,1.118],[.759,1.07],[.705,1.051],[.705,.976],[.624,.933],[.624,-.881],[.912,-.881]]),
    turn([[.628,.893],[.567,.904],[.5,.899],[.453,.861],[.453,.825],[.628,.825]]),
  ]), "ink", 0, 0, 0, barrel);
  // The transparent scalloped focusing sleeve rotates over a dark core.
  const grip = flutes(1.115, 52, .029);
  grip.holes.push(new THREE.Path().absarc(0, 0, 1.012, 0, tau));
  k.add(cast(grip, .302, .009, 2, 32), "rim", 0, 0, .922, barrel);
  k.add(turn([[.902,1.371],[1.022,1.371],[1.067,1.34],[1.087,1.311],
    [1.087,1.376],[1.026,1.412],[.929,1.412],[.902,1.387],[.902,1.371]]),
    "rim", 0, 0, 0, barrel);
  const ticks = [];
  for (let i = 0; i < 52; i++) {
    const major = i % 4 === 0;
    ticks.push(new THREE.BoxGeometry(major ? .026 : .014, .012, major ? .186 : .076)
      .translate(0, 1.009, major ? .92 : .865).rotateZ(i * tau / 52));
  }
  k.add(batch(ticks), "alloy", 0, 0, 0, barrel);
  k.add(batch([
    new THREE.TorusGeometry(1.014, .021, 8, 72).translate(0, 0, .691),
    new THREE.TorusGeometry(1.012, .015, 8, 72).translate(0, 0, 1.135),
    new THREE.TorusGeometry(.887, .012, 8, 72).translate(0, 0, 1.367),
    new THREE.BoxGeometry(.042, .014, .199).translate(0, .914, .511),
  ]), "alloy", 0, 0, 0, barrel);

  // The lamp image sits behind the stop. Only the front meniscus refracts
  // the first pass, keeping the nested glass reflections inside the bore.
  k.add(turn([[.583,.68],[.583,.79],[.425,.767],[.227,.738],[0,.727]]),
    "pupil", 0, 0, 0, barrel);
  const image = turn([[.377,.774],[.328,.788],[.251,.796],[.145,.808],[0,.812]]);
  const position = image.getAttribute("position");
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getY(i));
    const v = Math.exp(-21 * r * r);
    colors.setXYZ(i, v, v * v, v ** 3);
  }
  image.setAttribute("color", colors);
  k.add(image, "ink", 0, 0, 0, barrel).material = light;
  k.add(turn([[.697,.93],[.703,.997],[.621,1.018],[.37,1.049],[0,1.063]]),
    "etched", 0, 0, 0, barrel).renderOrder = 3;
  const surface: [number, number][] = [[0,1.158],[.46,1.134],[.815,1.105],[.815,1.213]];
  for (let i = 18; i >= 0; i--) {
    const r = .81 * i / 18;
    surface.push([r, 1.462 - .347 * r * r]);
  }
  k.add(turn(surface, 88), "optic", 0, 0, 0, barrel);
  return barrel;
}

function lamp(k: CameraKit) {
  const socket = new THREE.Group();
  socket.position.set(-.14, -.231, -1.644);
  k.root.add(socket);
  const base = turn([[.468,-1.59],[.468,-1.412],[.35,-1.364],[.35,-.916],
    [.414,-.904],[.414,-.796],[.233,-.796],[.233,-.88],[.288,-1.59]], 48);
  k.add(base.rotateX(-PI / 2), "ink", 0, 0, 0, socket);
  const collars = [-.996, -1.121, -1.246].map(y =>
    new THREE.TorusGeometry(.355, .029, 8, 40).rotateX(PI / 2).translate(0, y, 0));
  k.add(batch(collars), "alloy", 0, 0, 0, socket);
  k.add(turn([[0,-.794],[.36,-.776],[.64,-.693],[.838,-.54],[.888,-.411],
    [.877,-.394],[.852,-.396],[.797,-.495],[.63,-.63],[.361,-.721],[0,-.744]]),
    "etched", 0, 0, 0, socket).renderOrder = -2;
  k.add(new THREE.TorusGeometry(.874, .038, 8, 56), "smoke", 0, 0, -.409, socket);

  const bulb = turn([[.245,-.824],[.245,-.61],[.309,-.49],[.46,-.34],[.535,-.16],
    [.556,.045],[.522,.224],[.442,.382],[.304,.497],[.154,.56],[0,.581]], 48);
  k.add(bulb.rotateX(-PI / 2), "clear", 0, 0, 0, socket).renderOrder = 1;
  k.add(batch([-.21, .21].map(x => new THREE.CylinderGeometry(.026, .039, .886, 12)
    .translate(x, -.384, .074))), "ink", 0, 0, 0, socket);
  const wire = Array.from({ length: 61 }, (_, i) =>
    new THREE.Vector3(.42 * i / 60 - .21, .062 + .123 * sin(i * PI / 6), .074 * cos(i * PI / 6)));
  const filament = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 90, .036, 8);
  const count = filament.getAttribute("position").count;
  filament.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  // Share the filament colour with its image in the objective. The kit
  // owns the wire geometry, so its disposal also releases this material.
  const light = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  filament.addEventListener("dispose", () => light.dispose());
  k.add(filament, "ink", 0, 0, 0, socket).material = light;
  return light;
}

export function slideProjector(k: CameraKit): (progress: number) => void {
  k.root.rotation.set(.323, -.658, .109, "ZXY");
  housing(k);
  slide(k);
  const light = lamp(k);
  const drive = transmission(k);
  const barrel = objective(k, light);
  function focus(progress: number) {
    const travel = THREE.MathUtils.smootherstep(progress, 0, 1);
    const heat = THREE.MathUtils.smoothstep(progress, .07, .86);
    barrel.rotation.z = drive(travel * 2.24);
    barrel.position.z = .309 * travel;
    light.color.setRGB(.103 + .897 * heat, .079 + .875 * heat * heat, .071 + .723 * heat ** 3);
  }
  focus(0);
  return focus;
}
