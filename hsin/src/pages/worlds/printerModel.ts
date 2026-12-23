import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

const { PI, sin, cos } = Math;
const turn = 2 * PI;
const sides = [-1, 1];
const width = 3.64, gauge = .04;
const slot = -.36, nip = 1.205, rollerRadius = .38;
const rollZ = -.56, rollRadius = .98;
const bendZ = 2.06, bendRadius = .66, drop = 1.99;

function join(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return merged;
}

function outline(w: number, h: number, r: number, y = 0) {
  const a = w / 2 - r, b = h / 2 - r;
  return new THREE.Shape().absarc(a, y + b, r, 0, PI / 2)
    .absarc(-a, y + b, r, PI / 2, PI)
    .absarc(-a, y - b, r, PI, 1.5 * PI)
    .absarc(a, y - b, r, 1.5 * PI, turn);
}

function cast(shape: THREE.Shape, depth: number, lip: number, steps = 3) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * lip, bevelSize: lip, bevelThickness: lip,
    bevelSegments: steps, curveSegments: 7,
  }).translate(0, 0, lip - depth / 2);
}

function shaft(radius: number, length: number, segments = 48) {
  return new THREE.CylinderGeometry(radius, radius, length, segments).rotateZ(-PI / 2);
}

function ring(radius: number, wire: number) {
  return new THREE.TorusGeometry(radius, wire, 8, 56).rotateY(PI / 2);
}

function housing(k: CameraKit) {
  // Only the thin, pierced face refracts the mechanism. The return, flat
  // paper path, blade and roller bearings share the inner depth buffer.
  const face = outline(6.61, 3.78, .58);
  face.holes.push(outline(4.99, 1.95, .32, slot));
  k.add(cast(face, .22, .094, 5), "shell", 0, 0, 1.78);
  const wall = outline(6.64, 3.81, .595);
  wall.holes.push(outline(6.1, 3.27, .325));
  k.add(cast(wall, 3.48, .076, 4), "clear", 0, 0, -.07).renderOrder = 2;
  const seal = outline(6.68, 3.85, .615);
  seal.holes.push(outline(6.39, 3.56, .47));
  k.add(cast(seal, .065, .022, 2), "etched", 0, 0, -1.84).renderOrder = -3;
  k.add(k.plate(6.73, 3.9, .17, .64, .075), "clear", 0, 0, -1.957).renderOrder = -4;

  const posts = [], heads = [], slots = [], seats = [], feet = [];
  for (const x of [-2.93, 2.93]) {
    for (const y of [-1.49, 1.49]) {
      posts.push(shaft(.132, 3.39, 24).rotateY(PI / 2).translate(x, y, -.108));
      heads.push(shaft(.108, .092, 24).rotateY(PI / 2).translate(x, y, 1.631));
      seats.push(ring(.128, .024).rotateY(PI / 2).translate(x, y, 1.654));
      slots.push(new THREE.BoxGeometry(.155, .029, .01).rotateZ(x * y).translate(x, y, 1.68));
    }
    for (const z of [-1.35, 1.21]) {
      feet.push(new THREE.CylinderGeometry(.224, .186, .126, 32).translate(x * .91, -2.018, z));
    }
  }
  k.add(join(posts), "clear");
  k.add(join(heads), "alloy");
  k.add(join(slots), "ink");
  k.add(join(seats), "smoke");
  k.add(join(feet), "ink");

  // Spring-loaded feed key and a smaller round stop key.
  const x = 2.04, z = 1.02;
  k.add(k.plate(1.86, .86, .127, .38).rotateX(-PI / 2), "etched", x, 1.984, z);
  k.add(k.plate(.98, .61, .202, .26).rotateX(-PI / 2), "ink", x - .319, 2.093, z);
  k.add(new THREE.CylinderGeometry(.273, .287, .174, 48), "ink", x + .561, 2.077, z);
  const arrow = new THREE.Shape().moveTo(-.19, .091).lineTo(0, -.077)
    .lineTo(.19, .091).lineTo(.19, -.004).lineTo(0, -.17).lineTo(-.19, -.004);
  k.add(new THREE.ShapeGeometry(arrow).rotateX(-PI / 2), "alloy", x - .319, 2.198, z);
  k.add(k.box(.167, .012, .167, 0), "alloy", x + .561, 2.167, z);
}

function cutter(k: CameraKit) {
  const bezel = outline(4.87, 1.83, .27, slot);
  bezel.holes.push(outline(4.53, 1.57, .154, slot));
  k.add(cast(bezel, .284, .043), "smoke", 0, 0, 1.786).renderOrder = 3;
  const blade = new THREE.Shape().moveTo(-2, .123).lineTo(-2, 0);
  for (let i = 0; i < 32; i++) {
    const x = i / 8 - 2;
    blade.lineTo(x + .0625, -.106).lineTo(x + .125, 0);
  }
  blade.lineTo(2, .123).closePath();
  k.add(cast(blade, .044, .006, 1), "alloy", 0, slot + .192, 1.976);
  k.add(k.box(4.51, .161, .206, .047), "ink", 0, slot + .335, 1.918);
  k.add(k.box(4.47, .112, .273, .045), "ink", 0, slot - .681, 1.884);
  const screws = [];
  for (const x of [-2.104, 2.104]) {
    screws.push(shaft(.048, .018, 20).rotateY(PI / 2).translate(x, slot + .335, 2.024));
  }
  k.add(join(screws), "alloy");
}

// Uncoated stock has a broad diffuse falloff, unlike the polished case.
// Both passes use premultiplied display RGB, as in CameraKit.
function paper(k: CameraKit, geometry: THREE.BufferGeometry, parent: THREE.Group, alpha: number) {
  const mesh = k.add(geometry, "clear", 0, 0, 0, parent);
  const material = new THREE.ShaderMaterial({
    uniforms: { opacity: { value: alpha } },
    vertexShader: `
      varying vec3 vNormal, vEye;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vNormal = normalMatrix * normal;
        vEye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vNormal, vEye;
      uniform float opacity;
      void main() {
        vec3 n = normalize(vNormal);
        float light = dot(n, normalize(vec3(-.42, .85, .58)));
        float edge = 1. - max(0., dot(n, normalize(vEye)));
        vec3 tint = vec3(.789,.821,.858) + .21 * light - .19 * edge * edge;
        gl_FragColor = vec4(min(tint, vec3(1.)) * opacity, opacity);
      }`,
    transparent: alpha < 1, depthWrite: alpha === 1, premultipliedAlpha: true, toneMapped: false,
  });
  mesh.material = material;
  geometry.addEventListener("dispose", () => material.dispose());
  return mesh;
}

function spool(k: CameraKit) {
  const roll = new THREE.Group();
  roll.position.set(0, slot + rollRadius + gauge / 2, rollZ);
  k.root.add(roll);
  paper(k, shaft(rollRadius, width, 88), roll, 1);
  k.add(shaft(.254, 6.64), "ink", 0, 0, 0, roll);
  // Die cuts on the backing give the turning cylinder a visible index.
  const seams = [], ticks = [];
  for (const angle of [-.62, PI - .62]) {
    seams.push(new THREE.BoxGeometry(width - .31, .021, .006)
      .translate(0, 0, rollRadius).rotateX(angle));
    for (const s of sides) {
      ticks.push(new THREE.BoxGeometry(.105, .049, .008)
        .translate(s * (width / 2 - .091), 0, rollRadius).rotateX(angle));
    }
  }
  k.add(join(seams), "etched", 0, 0, 0, roll);
  k.add(join(ticks), "ink", 0, 0, 0, roll);
  const coils = [], hubs = [], rims = [], flanges = [], bearings = [], caps = [], keys = [];
  for (const s of sides) {
    for (const r of [.55, .704, .856, .968]) {
      coils.push(ring(r, .009).translate(s * width / 2, 0, 0));
    }
    hubs.push(shaft(.435, .28).translate(s * 1.954, 0, 0));
    flanges.push(shaft(rollRadius + .052, .064, 72).translate(s * 1.91, 0, 0));
    rims.push(ring(rollRadius + .042, .031).translate(s * 1.91, 0, 0));
    bearings.push(shaft(.48, .388).translate(s * 3.13, 0, 0));
    rims.push(ring(.353, .036).translate(s * 3.333, 0, 0));
    caps.push(shaft(.302, .104, 12).translate(s * 3.363, 0, 0));
    keys.push(new THREE.BoxGeometry(.026, .076, .415).translate(s * 3.417, 0, 0));
  }
  k.add(join(coils), "etched", 0, 0, 0, roll);
  k.add(join(hubs), "ink", 0, 0, 0, roll);
  k.add(join(flanges), "clear", 0, 0, 0, roll).renderOrder = 1;
  k.add(join(rims), "smoke", 0, 0, 0, roll);
  k.add(join(bearings), "etched", 0, 0, 0, roll);
  k.add(join(caps), "alloy", 0, 0, 0, roll);
  k.add(join(keys), "ink", 0, 0, 0, roll);
  return roll;
}

// Equal tooth pitch on both rollers and the larger drive wheel.
const pitch = rollerRadius + gauge / 2;
const driveRadius = pitch * 22 / 14;
function gear(teeth: number, radius: number) {
  const points = [];
  for (let i = 0; i < teeth; i++) {
    for (const u of [-.33, -.165, .165, .33]) {
      const a = turn * (i + u) / teeth;
      const r = radius + (Math.abs(u) < .2 ? .043 : -.061);
      points.push(new THREE.Vector2(r * cos(a), r * sin(a)));
    }
  }
  const shape = new THREE.Shape(points);
  const holes = teeth === 14 ? 4 : 6;
  for (let i = 0; i < holes; i++) {
    const a = i * turn / holes, r = radius * .567;
    shape.holes.push(new THREE.Path().absarc(r * cos(a), r * sin(a), radius * .156, 0, turn));
  }
  return cast(shape, .173, .008, 2).rotateY(PI / 2);
}

function transport(k: CameraKit) {
  const pinion = gear(14, pitch);
  const roller = shaft(rollerRadius, 4.018, 64);
  const collars = join(sides.map(s => shaft(.338, .171).translate(s * 2.095, 0, 0)));
  const guides = join(sides.map(s => ring(.359, .026).translate(s * 1.966, 0, 0)));
  const pins = join(sides.map(s => shaft(.137, .068, 8).translate(s * 2.764, 0, 0)));
  const marks = join(sides.map(s => new THREE.BoxGeometry(.107, .046, .018)
    .translate(s * 2.092, 0, .337)));
  const mounts: THREE.BufferGeometry[] = [];
  function wheel(y: number, z: number) {
    const group = new THREE.Group();
    group.position.set(0, y, z);
    k.root.add(group);
    mounts.push(shaft(.173, .227).translate(2.948, y, z));
    return group;
  }
  const [top, bottom] = [1, -1].map(s => {
    const group = wheel(slot + pitch * s, nip);
    k.add(roller, "ink", 0, 0, 0, group);
    k.add(collars, "alloy", 0, 0, 0, group);
    k.add(guides, "smoke", 0, 0, 0, group);
    k.add(marks, "ink", 0, 0, 0, group);
    k.add(shaft(.123, 6.08), "ink", 0, 0, 0, group);
    k.add(pins, "alloy", 0, 0, 0, group);
    k.add(pinion, "ink", 2.642, 0, 0, group).rotation.x = s < 0 ? PI / 14 : 0;
    mounts.push(shaft(.238, .227).translate(-2.948, group.position.y, nip));
    return group;
  });
  const drive = wheel(slot - pitch, nip - pitch - driveRadius);
  k.add(gear(22, driveRadius), "ink", 2.642, 0, 0, drive).rotation.x = PI / 22;
  k.add(shaft(.147, .692, 12), "alloy", 2.712, 0, 0, drive);
  k.add(ring(.484, .022), "etched", 2.734, 0, 0, drive);
  k.add(k.box(.023, .063, .199, 0), "ink", 3.06, 0, 0, drive);
  k.add(join(mounts), "etched");
  return { top, bottom, drive };
}

// Two overlapping outlines. Keep the rear outline open where the front
// sheet hides it. Subdivide long strokes so they wrap around the same arc.
function printFace() {
  const parts: THREE.BufferGeometry[] = [];
  function line(x: number, y: number, w: number, h: number) {
    parts.push(new THREE.PlaneGeometry(w, h, 1, Math.ceil(h / .045)).translate(x, y, 0));
  }
  function corner(x: number, y: number, quadrant: number) {
    parts.push(new THREE.RingGeometry(.072, .184, 9, 1, quadrant * PI / 2, PI / 2)
      .translate(x, y, 0));
  }
  const x = -.844, y = -.126, a = .269, b = .302;
  for (const s of sides) {
    line(x, y + s * (b + .128), a * 2, .112);
    line(x + s * (a + .128), y, .112, b * 2);
    corner(x + a, y + s * b, s > 0 ? 0 : 3);
    corner(x - a, y + s * b, s > 0 ? 1 : 2);
  }
  const left = x - a - .263, high = y + b + .263;
  line(left + a, high + .128, 2 * a, .112);
  line(left - .128, high - b, .112, 2 * b);
  corner(left, high, 1);
  corner(left + a * 2, high, 0);
  corner(left, high - 2 * b, 2);

  const bars = [1, 1, 3, 2, 1, 2, 1, 4, 1, 2, 2, 1, 3, 1, 1, 2, 1];
  let cursor = -.039;
  bars.forEach((units, i) => {
    const w = .032 * units;
    line(cursor + w / 2, 0, w, i < 2 || i > bars.length - 3 ? .966 : .835);
    cursor += w + (i % 4 === 1 ? .068 : .038);
  });
  return join(parts);
}

// Feed distance is measured along the neutral surface, from the first bend.
// Use the undeformed vertex data for every pose, including partial reversals.
function ribbon(k: CameraKit) {
  // Split at the tangent just past the cutter. This keeps the internal run
  // behind the blade without refracting the hanging part through the case.
  const web = new THREE.BoxGeometry(width, gauge, bendZ - rollZ);
  web.setDrawRange(0, 24); // open ends at the supply roll and bend
  const run = paper(k, web, k.root, .86);
  run.position.set(0, slot, (rollZ + bendZ) / 2);
  run.renderOrder = 4;
  const stock = new THREE.BoxGeometry(width, drop, gauge, 1, 88, 1);
  const print = printFace();
  const positions = stock.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const inset = Math.max(0, .153 - (positions.getY(i) + drop / 2));
    const trim = .153 - Math.sqrt(Math.max(0, .153 ** 2 - inset ** 2));
    positions.setX(i, Math.sign(positions.getX(i)) * (width / 2 - trim));
  }
  const sheet = paper(k, stock, k.root, .86);
  sheet.layers.set(1);
  k.add(print, "ink").layers.set(1);
  function wrap(geometry: THREE.BufferGeometry, ink: boolean) {
    const p = geometry.getAttribute("position"), n = geometry.getAttribute("normal");
    const flat = p.clone(), normal = n.clone();
    const angle = 1.64;
    return (feed: number) => {
      for (let i = 0; i < p.count; i++) {
        const v = flat.getY(i);
        const rest = drop - (ink ? .82 : drop / 2) - v;
        // Keep the tangent fixed and the die-cut corners rigid.
        const distance = rest + feed * Math.min(1, rest / .55);
        const a = THREE.MathUtils.clamp(distance / bendRadius, 0, angle);
        const straight = distance - a * bendRadius;
        const r = bendRadius + (ink ? gauge / 2 + .005 : flat.getZ(i));
        const c = cos(a), s = sin(a);
        p.setY(i, slot - bendRadius + r * c - straight * s);
        p.setZ(i, bendZ + r * s + straight * c);
        n.setY(i, normal.getZ(i) * c + normal.getY(i) * s);
        n.setZ(i, normal.getZ(i) * s - normal.getY(i) * c);
      }
      p.needsUpdate = n.needsUpdate = true;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    };
  }
  const wrapPaper = wrap(stock, false), wrapPrint = wrap(print, true);
  return (feed: number) => {
    wrapPaper(feed);
    wrapPrint(feed);
  };
}

export function labelPrinter(k: CameraKit): (progress: number) => void {
  k.root.rotation.set(.404, -.58, -.04, "ZXY");
  housing(k);
  cutter(k);
  const roll = spool(k);
  const { top, bottom, drive } = transport(k);
  const advance = ribbon(k);
  let previous = -1;
  function pose(progress: number) {
    const t = THREE.MathUtils.clamp(progress, 0, 1);
    if (previous === t) return;
    previous = t;
    const feed = .86 * t * t * (3 - 2 * t);
    advance(feed);
    roll.rotation.x = -feed / rollRadius;
    top.rotation.x = -feed / rollerRadius;
    bottom.rotation.x = -top.rotation.x;
    drive.rotation.x = top.rotation.x * pitch / driveRadius;
  }
  pose(0);
  return pose;
}
