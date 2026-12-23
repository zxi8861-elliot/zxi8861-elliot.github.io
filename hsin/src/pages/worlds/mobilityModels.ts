import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CameraKit } from "./cameraGlass";

const { PI, sin, cos, abs } = Math;
const tau = 2 * PI;
const sides = [-1, 1];
type XYZ = [number, number, number];

function join(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

function lathe(profile: [number, number][], n = 48) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n);
}

function tube(points: XYZ[], r: number, steps = 32) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(path, steps, r, 8);
}

function oval(t: number, power: number) {
  return Math.sign(t) * Math.pow(abs(t), power);
}

// Wrap the last strip back onto the first row so highlights have no seam.
function surface(cols: number, rows: number, point: (u: number, v: number) => XYZ,
  wrapU = false, wrapV = false) {
  const width = wrapU ? cols : cols + 1, height = wrapV ? rows : rows + 1;
  const positions = [], indices = [];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      positions.push(...point(i / cols, j / rows));
      if (i >= cols || j >= rows) continue;
      const next = (i + 1) % width, row = (j + 1) % height;
      const a = j * width + i, b = j * width + next;
      const c = row * width + i, d = row * width + next;
      indices.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Soft upholstery with a full crown and gently tucked corners.
function cushion(w: number, h: number, d: number, round = .56) {
  const g = new THREE.SphereGeometry(1, 48, 24);
  const p = g.getAttribute("position"), n = g.getAttribute("normal");
  const normal = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    // Analytic gradient stays continuous at both poles and the UV seam.
    normal.set(oval(p.getX(i), 2 - round) / w, oval(p.getY(i), 2 - round) / h,
      oval(p.getZ(i), 2 - round) / d).normalize();
    n.setXYZ(i, normal.x, normal.y, normal.z);
    p.setXYZ(i, w * oval(p.getX(i), round) / 2, h * oval(p.getY(i), round) / 2,
      d * oval(p.getZ(i), round) / 2);
  }
  return g;
}

function coachwork(k: CameraKit) {
  // Horizontal sections roll from the belly over the bonnet and down into
  // the open cockpit. The scuttle and tail rise above the cutaway doors.
  const stations = [
    [1.02,.46,3.04,0,0], [1.22,.52,3.34,0,0], [1.31,.72,3.5,0,0],
    [1.34,1.04,3.57,0,.04], [1.35,1.28,3.48,0,.13], [1.32,1.42,3.23,-.03,.26],
    [1.28,1.48,2.83,-.1,.38], [1.22,1.51,2.16,-.19,.45],
    [1.17,1.53,1.56,-.28,.43], [1.125,1.52,1.32,-.31,.39],
    [1.08,1.48,1.25,-.31,.36], [1.055,1.39,1.22,-.31,.34],
    [1.05,.68,1.18,-.31,0],
  ];
  k.add(surface(96, stations.length - 1, (u, v) => {
    const [w, y, d, z, lift] = stations[Math.round(v * (stations.length - 1))];
    const a = tau * u;
    return [w * oval(sin(a), .58), y + lift * cos(a) ** 2, z + d * oval(cos(a), .58)];
  }, true), "shell");

  // Each wing folds under itself just inside the wheel well.
  const section = [[.99,1.01],[1.09,1.13],[1.31,1.22],[1.52,1.24],[1.71,1.21],
    [1.88,1.12],[1.97,.99],[1.98,.94],[1.94,.92],[1.86,.96],[1.67,1.056],
    [1.4,1.06],[1.11,.95]];
  const wing = surface(section.length, 48, (u, v) => {
    const [x, r] = section[Math.round(u * section.length)];
    const a = (v - .5) * 3.58;
    return [x, r * cos(a), -1.13 * r * sin(a)];
  }, true);
  const sill = k.box(.29,.22,2.66,.1);
  for (const s of sides) {
    k.add(sill, "clear", s * 1.31,.64,0);
    for (const t of sides) {
      k.add(wing, s > 0 ? "shell" : "clear", 0,.86,t * 2.17).scale.x = s;
    }
  }
  k.add(k.plate(2.4,5.75,.14,.44).rotateX(PI / 2), "clear", 0,.54,0);
}

function runningGear(k: CameraKit) {
  const tire = lathe([[.49,-.25],[.61,-.29],[.74,-.27],[.815,-.2],[.844,-.135],
    [.85,-.108],[.832,-.096],[.85,-.083],[.855,0],[.85,.083],[.832,.096],
    [.85,.108],[.844,.135],[.815,.2],[.74,.27],[.61,.29],[.49,.25],[.49,-.25]], 64);
  // Two staggered rows of shallow, swept cuts in the running surface.
  const cuts = [];
  for (let i = 0; i < 40; i++) {
    for (const s of sides) {
      cuts.push(new THREE.BoxGeometry(.023,.125,.014).rotateZ(s * .47)
        .rotateX(-s * .37).translate(0,s * .161,.835)
        .rotateY(tau * (i + s * .18) / 40));
    }
  }
  const tread = join(cuts);
  const wheel = lathe([[.4,-.22],[.5,-.23],[.514,.246],[.55,.264],[.548,.291],
    [.521,.301],[.473,.285],[.444,.245],[.4,.08],[.4,-.22]]);
  const spokes = [], bolts = [];
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10;
    spokes.push(new THREE.CylinderGeometry(.043,.066,.356,8)
      .rotateX(1.83).translate(0,.227,.301).rotateY(a));
    if (i % 2 === 0) bolts.push(new THREE.CylinderGeometry(.028,.03,.048,6)
      .translate(0,.31,.144).rotateY(a));
  }
  const hub = join([lathe([[0,.08],[.19,.1],[.195,.268],[.177,.31],[.095,.31],
    [.08,.336],[0,.35]]), ...spokes]);
  const studs = join(bolts);
  const brake = lathe([[0,-.08],[.39,-.08],[.39,.024],[.34,.05],[0,.05]]);
  const bead = new THREE.TorusGeometry(.666,.011,6,56).rotateX(PI / 2);
  const axle = new THREE.CylinderGeometry(.116,.116,3.17,24).rotateZ(PI / 2);
  for (const t of sides) {
    k.add(axle, "smoke", 0,.86,t * 2.17);
    for (const s of sides) {
      const mount = new THREE.Group();
      mount.rotation.z = -s * PI / 2;
      mount.position.set(s * 1.6,.86,t * 2.17);
      k.root.add(mount);
      k.add(tire,"smoke",0,0,0,mount);
      k.add(tread,"smoke",0,0,0,mount);
      k.add(bead,"ink",0,.286,0,mount);
      k.add(wheel,"clear",0,0,0,mount);
      k.add(hub,"alloy",0,0,0,mount);
      k.add(studs,"ink",0,0,0,mount);
      k.add(brake,"ink",0,0,0,mount);
    }
  }
}

function cockpit(k: CameraKit) {
  const seat = cushion(.97,.38,1.21);
  const back = cushion(.99,1.36,.4,.66);
  const pad = cushion(.72,1.09,.24);
  const piping = [];
  for (const s of sides) {
    const x = s * .52;
    k.add(seat,"smoke",x,1,-.39);
    k.add(back,"smoke",x,1.63,-1.04).rotation.x = -.22;
    k.add(pad,"clear",x,1.65,-.914).rotation.x = -.22;
    for (const offset of [-.18,0,.18]) {
      piping.push(tube([[x + offset,1.29,-.74],[x + offset,1.6,-.79],
        [x + offset,1.96,-.9]],.012,10));
    }
  }
  k.add(join(piping),"alloy");
  k.add(k.box(2.12,.38,.31,.145),"smoke",0,1.57,.78);
  k.add(tube([[.52,1.36,.97],[.52,1.84,.285]],.055),"alloy");
  const steering = new THREE.Group();
  steering.position.set(.52,1.84,.285);
  steering.rotation.x = .61;
  k.root.add(steering);
  k.add(new THREE.TorusGeometry(.404,.044,12,64),"ink",0,0,0,steering);
  k.add(join([0,PI,-PI / 2].map(a => new THREE.BoxGeometry(.39,.056,.033)
    .translate(.199,0,0).rotateZ(a))),"alloy",0,0,0,steering);
  k.add(new THREE.CylinderGeometry(.095,.095,.109,32).rotateX(PI / 2),"ink",0,0,0,steering);
  k.add(tube([[0,.57,-.16],[0,1.38,-.24]],.032),"alloy");
  k.add(new THREE.SphereGeometry(.089,20,12),"ink",0,1.38,-.24);

  const screen = (u: number, v: number): XYZ => {
    const t = u * 2 - 1;
    return [t * (1.16 - .09 * v),1.89 + .77 * v - .25 * t ** 2 - .11 * v * t ** 6,
      1.06 - .46 * v - .54 * t ** 2];
  };
  k.add(surface(48,12,screen),"pane");
  k.add(tube(Array.from({length: 17}, (_,i) => screen(i / 16,1)),.036),"clear");
  for (const i of [0,1]) k.add(tube([screen(i,0),screen(i,1)],.044,8),"smoke");
}

export function roadster(k: CameraKit): void {
  k.root.rotation.set(.41,-.91,.035,"ZXY");
  coachwork(k);
  runningGear(k);
  cockpit(k);
  const bucket = lathe([[0,-.47],[.206,-.412],[.34,-.26],[.374,-.065],
    [.364,.012],[.314,.025],[.292,-.061],[.2,-.155],[0,-.176]]).rotateX(PI / 2);
  const lens = lathe([[0,0],[.336,0],[.349,.04],[.32,.102],[.24,.146],
    [.12,.179],[0,.185]]).rotateX(PI / 2);
  const bulb = new THREE.SphereGeometry(.114,24,16);
  const reflector = new THREE.TorusGeometry(.242,.035,10,48);
  for (const s of sides) {
    const x = s * 1.397;
    k.add(bucket,"smoke",x,1.426,3.37);
    k.add(bulb,"alloy",x,1.426,3.336);
    k.add(reflector,"alloy",x,1.426,3.332);
    k.add(lens,"pane",x,1.426,3.387);
  }
  k.add(cushion(1.78,.699,.262,.8),"ink",0,1.105,3.538);
  const fins = [];
  for (let i = -6; i <= 6; i++) {
    const x = i * .121;
    const h = .305 * Math.sqrt(1 - (x / .84) ** 2);
    const z = 3.682 - .068 * x * x;
    fins.push(tube([[x,1.105-h,z-.077],[x,1.105,z],[x,1.105+h,z-.077]],.017,10));
  }
  k.add(join(fins),"alloy");
  const bumper = tube([[-1.78,.676,3.26],[-1.54,.638,3.53],[-.97,.62,3.694],
    [0,.62,3.761],[.97,.62,3.694],[1.54,.638,3.53],[1.78,.676,3.26]],.109);
  k.add(bumper,"clear");
  const guard = k.box(.136,.384,.195,.064);
  const stays = [];
  for (const side of sides) {
    k.add(guard,"smoke",side * .95,.659,3.685);
    stays.push(tube([[side * .77,.616,2.934],[side * .83,.616,3.417],
      [side * .95,.66,3.679]],.049,12));
  }
  k.add(join(stays),"smoke");
}

function windowBay(k: CameraKit) {
  // The glazing sits behind the furniture even at the second viewing angle.
  // Follow one bent sheet around a radiused corner, including its returns.
  const path: XYZ[] = [[-3.06,0,2.36],[-3.06,0,-1.56]];
  for (let i = 1; i <= 28; i++) {
    const a = i * PI / 56;
    path.push([-2.26 - .8 * cos(a),a,-1.56 - .8 * sin(a)]);
  }
  path.push([3.06,PI / 2,-2.36]);
  function sweep(section: [number, number][]) {
    return surface(path.length - 1,section.length,(u,v) => {
      const [x,a,z] = path[Math.round(u * (path.length - 1))];
      const [r,y] = section[Math.round(v * section.length)];
      return [x + r * cos(a), y, z + r * sin(a)];
    },false,true);
  }
  const glass = sweep([[.058,.1],[.058,4.2],[.046,4.23],[.022,4.243],
    [-.026,4.243],[-.058,4.21],[-.058,.1]]);
  k.add(glass,"clear").renderOrder = -3;
  const rail = sweep([[.125,0],[.125,.184],[.106,.211],[-.091,.211],
    [-.12,.184],[-.12,0]]);
  k.add(rail,"clear").renderOrder = -2;
  k.add(rail,"clear",0,4.04,0).renderOrder = -2;
  const uprights = [], battens = [];
  for (const i of [0,1,29,30]) {
    const [x,,z] = path[i];
    uprights.push(new THREE.CylinderGeometry(.083,.083,4.19,24).translate(x,2.112,z));
  }
  for (const x of [-.55,1.25]) {
    battens.push(new THREE.BoxGeometry(.044,3.85,.084).translate(x,2.123,-2.323));
  }
  battens.push(new THREE.BoxGeometry(5.32,.043,.085).translate(.4,3.14,-2.323));
  battens.push(new THREE.BoxGeometry(.086,3.84,.062).translate(-3,2.12,-.09));
  k.add(join(battens),"smoke").renderOrder = -2;
  k.add(join(uprights),"clear").renderOrder = -1;

  const base = k.plate(6.54,5.14,.356,.34,.129).rotateX(PI / 2);
  k.add(base,"clear",0,-.178,0).renderOrder = -4;
  k.add(k.plate(6.13,4.74,.106,.25).rotateX(PI / 2),"clear",0,-.407,0).renderOrder = -5;
  // Only the exposed cut edge of the plinth is on the refraction pass.
  k.add(k.box(5.89,.238,.096,.046),"shell",0,-.18,2.553);
}

function lounge(k: CameraKit) {
  const feet = [];
  for (const x of [-1.78,1.14]) for (const z of [-1.57,-.4]) {
    feet.push(new THREE.CylinderGeometry(.106,.073,.27,16).translate(x,.135,z));
  }
  k.add(join(feet),"ink");
  k.add(cushion(3.88,.41,1.78,.44),"smoke",-.32,.37,-1.01);
  const arm = cushion(.59,1.01,1.79,.71);
  const seat = cushion(1.43,.51,1.35);
  const back = cushion(1.545,1.39,.64,.64);
  const tuck = cushion(.13,.105,.059,.86);
  for (const s of sides) {
    const x = -.32 + .73 * s;
    k.add(arm,"clear",-.32 + 1.72 * s,.824,-1.014).rotation.x = .078;
    k.add(seat,"clear",x,.712,-.755).rotation.x = .062;
    k.add(back,"smoke",x,1.213,-1.575).rotation.x = -.19;
    for (const dx of [-.324,.324]) k.add(tuck,"alloy",x + dx,1.32,-1.298);
  }
  const pillow = cushion(.823,.832,.359,.5);
  k.add(pillow,"alloy",-1.328,1.305,-.923).rotation.set(-.34,.49,-.275);
  k.add(pillow,"smoke",.887,1.257,-.812).rotation.set(-.38,-.44,.24);

  // A low oval rug and a three-legged, chamfered glass table.
  const rug = lathe([[0,0],[1.94,0],[2,.024],[1.981,.045],[0,.045]],72).scale(1.12,1,.659);
  k.add(rug,"clear",-.22,.003,.649);
  const table = new THREE.Group();
  table.position.set(.08,.048,.979);
  table.rotation.y = -.24;
  k.root.add(table);
  const top = lathe([[0,.592],[.996,.592],[1.038,.603],[1.063,.638],[1.062,.678],
    [1.038,.713],[.985,.721],[0,.721]],72).scale(1.067,1,.619);
  k.add(top,"clear",0,0,0,table);
  const lip = new THREE.TorusGeometry(1.05,.017,8,72).rotateX(Math.PI/2).scale(1.067,1,.619);
  k.add(lip,"smoke",0,.65,0,table);
  const legs = [], pads = [];
  for (let i = 0; i < 3; i++) {
    const a = tau * i / 3;
    legs.push(new THREE.CylinderGeometry(.073,.049,.623,24).rotateX(-.328)
      .translate(0,.297,.548).rotateY(a).scale(1.21,1,.674));
    pads.push(new THREE.CylinderGeometry(.106,.106,.056,24).translate(0,.572,.458)
      .rotateY(a).scale(1.21,1,.674));
  }
  k.add(join(legs),"smoke",0,0,0,table);
  k.add(join(pads),"alloy",0,0,0,table);
  k.add(k.box(.657,.061,.453,.022),"smoke",-.318,.752,.018,table).rotation.y = .32;
  k.add(k.box(.593,.061,.397,.016),"alloy",-.31,.816,.014,table).rotation.y = .167;
  const cup = lathe([[0,0],[.108,0],[.126,.03],[.148,.198],[.14,.209],
    [.128,.203],[.108,.043],[0,.031]]);
  k.add(cup,"clear",.474,.722,.027,table);
  k.add(new THREE.CylinderGeometry(.134,.131,.013,36),"ink",.474,.887,.027,table);
  k.add(new THREE.TorusGeometry(.078,.019,8,32),"smoke",.616,.831,.027,table);
}

function readingLight(k: CameraKit) {
  const foot = lathe([[0,0],[.391,0],[.421,.035],[.41,.098],[.32,.132],[.089,.14],[0,.14]]);
  k.add(foot,"smoke",2.274,0,-1.19);
  k.add(new THREE.CylinderGeometry(.082,.082,.54,32),"alloy",2.274,.334,-1.19);
  k.add(tube([[2.274,.44,-1.19],[2.274,2.417,-1.19],[2.21,3.023,-1.139],
    [1.961,3.416,-.963],[1.562,3.544,-.679],[1.254,3.414,-.46],
    [1.19,3.191,-.415]],.035,64),"ink");
  const x = 1.19, z = -.415;
  k.add(new THREE.CylinderGeometry(.102,.084,.236,24),"smoke",x,3.176,z);
  const shade = lathe([[.563,0],[.593,.028],[.587,.137],[.548,.253],[.474,.367],
    [.365,.455],[.237,.518],[.106,.542],[.087,.523],[.087,.481],[.244,.449],
    [.38,.371],[.479,.244],[.531,.113],[.54,.023],[.563,0]],64);
  k.add(shade,"clear",x,2.626,z);
  k.add(new THREE.CylinderGeometry(.114,.114,.248,32),"alloy",x,2.989,z);
  k.add(new THREE.SphereGeometry(.19,32,20),"alloy",x,2.738,z);
}

function wallLibrary(k: CameraKit) {
  const shelf = k.plate(2.08,.588,.104,.096).rotateX(PI / 2).rotateY(PI / 2);
  const brackets = [];
  for (const y of [1.37,2.48]) {
    k.add(shelf,"clear",-2.699,y,1.081);
    for (const z of [.32,1.842]) {
      brackets.push(tube([[-2.954,y-.28,z],[-2.91,y-.093,z],[-2.553,y-.066,z]],.035,12));
    }
  }
  k.add(join(brackets),"smoke");
  const bands = [];
  for (const [i,h] of [.61,.68,.57,.63,.704,.478].entries()) {
    const z = .339 + i * .163;
    k.add(k.box(.386,h,.151,.023),i % 3 === 1 ? "smoke" : "alloy",-2.684,1.422 + h / 2,z);
    bands.push(new THREE.BoxGeometry(.014,.021,.122).translate(-2.488,1.564,z));
  }
  k.add(join(bands),"ink");
  k.add(k.box(.408,.105,.648,.026),"smoke",-2.68,1.476,1.678);
  k.add(k.box(.414,.123,.616,.026),"alloy",-2.69,1.591,1.659);
  const vase = lathe([[0,0],[.159,0],[.213,.054],[.267,.182],[.269,.291],[.225,.406],
    [.13,.475],[.106,.537],[.106,.728],[.074,.728],[.074,.531],[.102,.465],
    [.202,.372],[.224,.236],[.171,.081],[0,.049]]);
  k.add(vase,"smoke",-2.692,2.532,.751);
  k.add(vase,"clear",-2.692,2.532,1.376).scale.set(.87,.629,.87);
}

export function interior(k: CameraKit): void {
  k.root.rotation.set(.52,-.675,0,"ZXY");
  windowBay(k);
  lounge(k);
  readingLight(k);
  wallLibrary(k);
}
