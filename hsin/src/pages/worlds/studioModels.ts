import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

type XY = [number, number];
type XYZ = [number, number, number];
const { PI, sin, cos } = Math;
const tau = PI * 2;

function join(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

function lathe(profile: XY[], segments = 96) {
  return new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), segments);
}

function wire(points: XYZ[], r: number, steps = 20, sides = 8) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(path, steps, r, sides);
}

// The vessel has a heavy, recessed foot and narrows just enough at the neck
// for the removable net cup to rest on the rolled mouth.
function reservoir(k: CameraKit) {
  k.add(lathe([[0,-3.67],[1.17,-3.67],[1.32,-3.74],[1.47,-3.74],[1.59,-3.70],
    [1.69,-3.60],[1.74,-3.46],[1.77,-3.26],[1.77,-2.16],[1.75,-1.99],
    [1.69,-1.84],[1.57,-1.69],[1.39,-1.57],[1.18,-1.48],[1.12,-1.42],
    [1.11,-1.34],[1.16,-1.30],[1.18,-1.25],[1.16,-1.19],[1.11,-1.16],
    [1.02,-1.16],[.986,-1.20],[.986,-1.31]]), "shell");
  k.add(lathe([[.986,-1.31],[1,-1.47],[1.09,-1.56],[1.35,-1.68],[1.51,-1.80],
    [1.62,-1.99],[1.65,-2.16],[1.65,-3.22],[1.62,-3.37],[1.53,-3.46],
    [1.35,-3.49],[.96,-3.46],[0,-3.43]]), "clear").renderOrder = -3;
  const ring = (r: number, tube: number) => new THREE.TorusGeometry(r, tube, 8, 96).rotateX(PI / 2);
  k.add(ring(1.42,.039), "clear", 0,-3.61);
  k.add(ring(1.56,.018), "smoke", 0,-3.52);

  // Capillary rise at both the glass wall and the perforated cup.
  k.add(lathe([[0,-3.42],[1.44,-3.44],[1.54,-3.42],[1.61,-3.34],[1.644,-3.22],
    [1.644,-2.22],[1.629,-2.195],[1.61,-2.229],[1.585,-2.247],[1.51,-2.254],
    [.74,-2.254],[.65,-2.24],[.61,-2.205]]), "clear").renderOrder = 2;
  k.add(ring(1.627,.015), "smoke", 0,-2.214);
  k.add(ring(.646,.016), "clear", 0,-2.24);
  const marks = [];
  for (let i = 0; i <= 10; i++) {
    const length = i % 5 === 0 ? .245 : .111;
    marks.push(new THREE.BoxGeometry(length,.019,.014)
      .translate(length / 2, -3.19 + .1 * i, 1.666).rotateY(.41));
  }
  k.add(join(marks), "smoke");

  k.add(lathe([[.87,-1.24],[.94,-1.24],[.95,-1.16],[1.065,-1.16],[1.10,-1.135],
    [1.10,-1.09],[1.06,-1.057],[.864,-1.057],[.82,-1.09],[.82,-1.16],[.87,-1.24]]), "clear");
  k.add(ring(.925,.031), "smoke", 0,-1.192);
  k.add(ring(.82,.027), "smoke", 0,-1.117);
  // Angled struts leave real openings between the two load-bearing hoops.
  const ribs = [];
  for (let i = 0; i < 16; i++) {
    ribs.push(new THREE.BoxGeometry(.102,1.245,.073)
      .rotateX(.266).translate(0,-1.786,.741).rotateY(i * tau / 16));
  }
  k.add(join(ribs), "smoke");
  k.add(ring(.723,.031), "clear", 0,-1.85);
  k.add(lathe([[.227,-2.46],[.546,-2.46],[.589,-2.422],[.63,-2.29],[.567,-2.28],
    [.523,-2.37],[.227,-2.37],[.227,-2.46]]), "smoke");
  k.add(ring(.555,.024), "clear", 0,-2.448);
  // Porous plug seated through the bottom aperture, directly under the bulb.
  k.add(lathe([[0,-3.11],[.168,-3.11],[.218,-3.065],[.218,-2.37],[.39,-2.37],
    [.463,-2.31],[.48,-2.09],[.36,-2.04],[0,-2.04]],48), "alloy");
  k.add(ring(.22,.025), "smoke", 0,-2.5);
  const bulb = lathe([[0,-2.14],[.28,-2.14],[.43,-2.05],[.548,-1.86],[.607,-1.63],
    [.59,-1.47],[.513,-1.29],[.365,-1.131],[.227,-1.014],[.172,-.918],[.11,-.894],[0,-.894]]);
  const p = bulb.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i),p.getZ(i)) + p.getY(i) * .31;
    const scale = 1 - .081 * Math.pow(.5 + .5 * cos(8 * a), 3);
    p.setXYZ(i,p.getX(i) * scale,p.getY(i),p.getZ(i) * scale);
  }
  bulb.computeVertexNormals();
  bulb.attributes.normal.setXYZ(0,0,-1,0);
  bulb.attributes.normal.setXYZ(p.count - 1,0,1,0);
  k.add(bulb, "smoke").renderOrder = -1;
}

// Follow the original seven blades. The secondary veins sit on the same
// folded, twisting surface as the midrib, just beneath its polished face.
function foliage(k: CameraKit, base: XYZ, joint: XYZ, control: XYZ, tip: XYZ,
  width: number, twist: number, deep: boolean) {
  const elbow: XYZ = [base[0] * .62 + joint[0] * .38, (base[1] + joint[1]) / 2, joint[2] * .6];
  k.add(wire([base, elbow, joint], .059, 14), "smoke");
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...joint),
    new THREE.Vector3(...control), new THREE.Vector3(...tip));
  const direction = curve.getTangent(.5);
  const across = new THREE.Vector3(-direction.y, direction.x, 0).normalize();
  function surface(t: number, u: number, height: number): XYZ {
    const tangent = curve.getTangent(t);
    const span = Math.pow(Math.max(0, sin(PI * t)), .77) * (1.19 - .45 * t);
    const wing = across.clone().applyAxisAngle(tangent, twist * (t - .38));
    const face = new THREE.Vector3().crossVectors(tangent, wing).normalize();
    wing.crossVectors(face, tangent);
    const v = .095 * height + .28 * width * Math.abs(u) - .16 * width * u * u;
    const point = curve.getPoint(t).addScaledVector(wing,width * u * span).addScaledVector(face,v * span);
    return [point.x, point.y, point.z];
  }
  const vertices: number[] = [], indices: number[] = [];
  const vein: XYZ[] = [], branches = [];
  const steps = 40, sides = 32;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (i < steps - 3) vein.push(surface(t,0,.94));
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides;
      vertices.push(...surface(t,cos(a),sin(a)));
      if (i === steps) continue;
      const p = i * sides + j, q = i * sides + (j + 1) % sides;
      if (i > 0) indices.push(p,q,p + sides);
      if (i < steps - 1) indices.push(q,q + sides,p + sides);
    }
  }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute("position", new THREE.Float32BufferAttribute(vertices,3));
  blade.setIndex(indices);
  blade.computeVertexNormals();
  for (const side of [-1,1]) for (const t of [.18,.35,.52,.68]) {
    const points: XYZ[] = [];
    for (let j = 0; j <= 6; j++) {
      const u = j * .13;
      points.push(surface(t + u * (.12 + .18 * u),side * u, Math.sqrt(1 - u * u)));
    }
    branches.push(wire(points,.009,9,5));
  }
  k.add(join(branches), "clear").renderOrder = 2;
  k.add(wire(vein,.023,32), deep ? "alloy" : "smoke");
  k.add(blade, deep ? "smoke" : "etched").renderOrder = 1;
}

export function sprout(k: CameraKit): void {
  k.root.rotation.set(.235,.19,-.047,"ZXY");
  reservoir(k);
  k.add(wire([[.01,-1.32,0],[-.13,-.38,0],[.12,.66,-.13],[.04,1.52,-.26]],.107,40,12), "smoke");
  const node = lathe([[.094,-.109],[.117,-.046],[.129,.014],[.122,.05],[.097,.071]],32);
  k.add(node,"clear",-.084,-.684,0).rotation.z = .145;
  k.add(node,"clear",-.108,-.218,-.012).rotation.z = -.15;
  k.add(node,"clear",.111,.614,-.123).rotation.z = -.142;
  foliage(k,[.04,1.49,-.25],[.09,1.69,-.34],[.78,3.38,-1.1],[.08,4.04,-.45],.66,-.82,true);
  foliage(k,[.09,.75,-.14],[-.43,1.2,-.15],[-.78,2.86,.34],[-2.54,3.28,.08],.8,1.14,false);
  foliage(k,[.1,.51,-.11],[.64,1.08,.12],[1.75,2.92,.36],[3.16,2.52,-.39],.82,-1.08,false);
  foliage(k,[-.09,-.14,0],[-.79,.25,.24],[-2.18,1.76,.85],[-3.52,.95,.17],.77,-.86,true);
  foliage(k,[-.12,-.29,0],[.82,.05,-.3],[2.2,1.14,-1.18],[3.56,.22,-.52],.73,1.22,true);
  foliage(k,[-.1,-.63,0],[-.59,-.39,.63],[-1.72,.28,1.97],[-2.77,-.55,1.09],.57,.92,false);
  foliage(k,[-.05,-.76,0],[.43,-.42,.75],[1.47,.61,2.12],[2.51,-.37,1.7],.69,-.98,false);
}

function dish(x: number, y: number, w: number, h: number) {
  return .072 * ((x / (w - .38)) ** 2 + (y / (h - .38)) ** 2);
}

// Rounded rectangle loft. The skirt flares over the switch and rolls into a
// shallow spherical seat. A separate legend wafer follows the same curvature.
function cap(w: number, h: number, wafer: boolean) {
  const vertices: number[] = [], indices: number[] = [];
  const count = 32;
  function section(width: number, height: number, r: number, z: number, bend: number) {
    const offset = vertices.length / 3;
    for (let i = 0; i < count; i++) {
      const corner = Math.floor(i / 8), a = (corner + (i % 8) / 7) * PI / 2;
      const x = (width / 2 - r) * (corner === 0 || corner === 3 ? 1 : -1) + r * cos(a);
      const y = (height / 2 - r) * (corner < 2 ? 1 : -1) + r * sin(a);
      vertices.push(x,y,z + bend * dish(x,y,w,h));
      if (!offset) continue;
      const p = offset + i, q = offset + (i + 1) % count;
      indices.push(p - count,q - count,p,q - count,q,p);
    }
  }
  if (!wafer) {
    section(w - .108,h - .108,.115,-.514,0);
    section(w - .045,h - .045,.134,-.517,0);
    section(w,h,.156,-.49,0);
    section(w,h,.156,-.446,0);
    section(w - .159,h - .159,.196,-.099,.8);
    section(w - .197,h - .197,.197,-.048,1);
    section(w - .25,h - .25,.188,-.016,1);
    section(w - .312,h - .312,.167,-.003,1);
  } else {
    section(w - .393,h - .393,.149,-.121,1);
    section(w - .341,h - .341,.153,-.098,1);
    section(w - .341,h - .341,.153,-.074,1);
  }
  for (let j = 8; j > 0; j--) {
    const s = j / 8;
    section((w - .38) * s,(h - .38) * s,.145 * s,wafer ? -.056 : 0,1);
  }
  const center = vertices.length / 3;
  vertices.push(0,0,wafer ? -.056 : 0);
  for (let i = 0; i < count; i++) indices.push(center - count + i, center - count + (i + 1) % count,center);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Stroke coordinates in sixths of a cap height. Keep the inlay on its
// wafer even at the raised corners of the dished keys.
const legends: Record<string,string> = {
  Q:"103041453616050110 2240", W:"0600234046", E:"46060040 0333",
  A:"000516364540 0343", S:"453616050413334241301001", D:"00062645412000",
  C:"4536160501103041", O:"103041453616050110", M:"0006234640",
  B:"00063645443303 3342413000", H:"0006 4046 0343", I:"0646 2620 0040", T:"0646 2620",
};

function stamp(text: string, unit: number, w: number, h: number, shift = 0) {
  const strokes = [];
  for (const [i,letter] of [...text].entries()) {
    for (const path of legends[letter].split(" ")) {
      const points = [...path].map((v,j) => (+v + (j % 2 ? -3 : (i - (text.length - 1) / 2) * 6.7 - 2)) * unit);
      for (let j = 0; j + 3 < points.length; j += 2) {
        const [x,y,X,Y] = points.slice(j,j + 4);
        const length = Math.hypot(X - x,Y - y);
        strokes.push(new THREE.BoxGeometry(length + unit * .72,unit * 1.02,.012,4)
          .rotateZ(Math.atan2(Y - y,X - x)).translate((x + X) / 2 + shift,(y + Y) / 2,-.052));
      }
    }
  }
  const geometry = join(strokes);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i,p.getZ(i) + dish(p.getX(i),p.getY(i),w,h));
  return geometry;
}

function drum(r: number, length: number) {
  return new THREE.CylinderGeometry(r,r,length,32).rotateX(PI / 2);
}

function returnSpring(radius: number, height: number) {
  const points: XYZ[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = i * tau / 12;
    points.push([radius * cos(a),radius * sin(a),height * i / 72]);
  }
  return wire(points,.015 + .044 * radius,96,6);
}

function switches(k: CameraKit) {
  const key = cap(1.208,1.208,false), face = cap(1.208,1.208,true);
  const boot = k.box(.776,.776,.268,.066);
  const spring = returnSpring(.159,.484);
  const seats = [], stems = [], contacts = [], pins = [], stamps = [];
  const keys: [string,number,number][] = [
    ["Q",-2.64,1.32],["W",-1.32,1.32],["E",0,1.32],
    ["A",-2.64,0],["S",-1.32,0],["D",0,0],
    ["COMBO",-1.32,-1.32],["HIT",1.98,-.66],
  ];
  for (const [label,x,y] of keys) {
    const hit = label === "HIT", wide = label === "COMBO";
    const w = hit ? 2.515 : wide ? 3.848 : 1.208, h = hit ? w : 1.208;
    const z = hit ? 1.143 : y > 0 ? .976 : .898;
    const r = hit ? .328 : .159;
    k.add(boot, "clear",x,y,.03).scale.setScalar(hit ? 1.57 : 1);
    seats.push(drum(r + .077,.085).translate(x,y,.068));
    k.add(hit ? returnSpring(r,.696) : spring, "alloy",x,y,.108);
    stems.push(drum(r * .56,z - .132).translate(x,y,z / 2 + .015));
    stems.push(drum(r + .053,.073).translate(x,y,hit ? .81 : .596));
    for (const s of [-1,1]) {
      pins.push(drum(.047,.358).translate(x + s * (r + .106),y,-.16));
      contacts.push(new THREE.BoxGeometry(.061,.211,.356).rotateY(-s * .194)
        .translate(x + s * (r + .106),y,.168));
    }
    k.add(hit || wide ? cap(w,h,false) : key, "pane",x,y,z);
    k.add(hit || wide ? cap(w,h,true) : face, hit ? "ink" : "alloy",x,y,z);
    if (hit) {
      k.add(stamp(label,.071,w,h,.333), "alloy",x,y,z);
      const bolt = new THREE.Shape();
      bolt.moveTo(-.717,.386).lineTo(-.381,.386).lineTo(-.57,.091).lineTo(-.345,.091)
        .lineTo(-.831,-.415).lineTo(-.675,-.062).lineTo(-.917,-.062).closePath();
      k.add(new THREE.ShapeGeometry(bolt), "alloy",x,y,z - .03);
    } else {
      stamps.push(stamp(label,wide ? .055 : .064,w,h).translate(x,y,z));
    }
  }
  k.add(join(seats), "smoke");
  k.add(join(stems), "smoke");
  k.add(join(pins), "alloy");
  k.add(join(contacts), "smoke");
  k.add(join(stamps), "ink");
  // Two equalising bars with bent ends keep the long and impact keys level.
  for (const [x,y,span,z] of [[-1.32,-1.32,1.29,.853],[1.98,-.66,.811,1.098]]) {
    k.add(wire([[-span,0,z],[-span,0,.23],[-span + .074,0,.147],
      [span - .074,0,.147],[span,0,.23],[span,0,z]],.041,42), "alloy",x,y - .259);
    for (const side of [-1,1]) {
      k.add(k.box(.32,.445,.327,.047), "smoke",x + side * span,y - .259,.116);
      k.add(drum(.099,z - .113), "clear",x + side * span,y - .259,(z + .143) / 2);
    }
  }
}

function roller(k: CameraKit) {
  const x = 1.98, y = 1.32, z = .414;
  const barrel = lathe([[.305,-.847],[.397,-.847],[.416,-.824],[.435,-.775],
    [.435,.775],[.416,.824],[.397,.847],[.305,.847]],256);
  const p = barrel.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const row = i % 8;
    const cut = [.0,.009,.058,.038][Math.floor(i / 8) % 4];
    const s = 1 - cut * (row === 3 || row === 4 ? 1 : 0);
    p.setXYZ(i,s * p.getX(i),p.getY(i),s * p.getZ(i));
  }
  barrel.computeVertexNormals();
  k.add(barrel.rotateZ(PI / 2), "smoke",x,y,z);
  k.add(drum(.313,1.76).rotateY(PI / 2), "clear",x,y,z);
  k.add(drum(.117,2.469).rotateY(PI / 2), "ink",x,y,z);
  for (const side of [-1,1]) {
    k.add(drum(.39,.065).rotateY(PI / 2), "alloy",x + side * .876,y,z);
    k.add(drum(.238,.154).rotateY(PI / 2), "smoke",x + side * .971,y,z);
    k.add(k.box(.249,.749,.701,.119), "clear",x + side * 1.128,y,.286);
    k.add(new THREE.TorusGeometry(.152,.029,8,32).rotateY(PI / 2), "alloy",x + side * 1.239,y,z);
  }
}

function trayWall() {
  function perimeter(r: number) {
    const shape = new THREE.Shape();
    shape.absarc(3.305,1.93,r,0,PI / 2);
    shape.absarc(-3.305,1.93,r,PI / 2,PI);
    shape.absarc(-3.305,-1.93,r,PI,1.5 * PI);
    shape.absarc(3.305,-1.93,r,1.5 * PI,tau);
    shape.closePath();
    return shape;
  }
  const wall = perimeter(.376);
  wall.holes.push(perimeter(.294));
  return new THREE.ExtrudeGeometry(wall, {
    depth: .244, bevelSize: .028, bevelThickness: .027, bevelSegments: 3, curveSegments: 8,
  });
}

export function keyDeck(k: CameraKit): void {
  k.root.rotation.set(.56,-.36,.158,"ZXY");
  k.add(k.plate(7.46,4.71,.237,.425,.106), "clear",0,0,-.544).renderOrder = -3;
  k.add(k.plate(6.93,4.13,.076,.24,.028), "clear",0,0,-.254).renderOrder = -2;
  k.add(k.plate(7.38,4.63,.165,.387,.07), "clear",0,0,-.081).renderOrder = -1;
  k.add(trayWall(), "shell",0,0,-.414);
  const posts = [], heads = [], slots = [], tracks = [];
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const x = sx * 3.41, y = sy * 2.028;
    posts.push(drum(.116,.511).translate(x,y,-.24));
    heads.push(drum(.093,.05).translate(x,y,.037));
    slots.push(new THREE.BoxGeometry(.139,.025,.012).rotateZ(sx * sy * .612).translate(x,y,.064));
  }
  for (const [y,length,x] of [[-1.32,3.46,-1.32],[0,3.46,-1.32],[1.32,6.19,0],[-.66,2.07,1.98]]) {
    for (const side of [-1,1]) {
      tracks.push(new THREE.BoxGeometry(length,.034,.015).translate(x,y + side * .036,-.206));
    }
  }
  k.add(join(posts), "smoke");
  k.add(join(heads), "alloy");
  k.add(join(slots), "ink");
  k.add(join(tracks), "smoke");
  switches(k);
  roller(k);
}
