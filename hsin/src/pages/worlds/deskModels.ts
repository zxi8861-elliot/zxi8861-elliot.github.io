import type { Kit } from "./glassKit";
import * as THREE from "three";

type XY = [number, number];
type XYZ = [number, number, number];
const { PI, sin, cos } = Math;
const rad = PI / 180;

function outline(points: XY[]) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  return shape;
}

function relief(shape: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 10,
  }).translate(0, 0, bevel - depth / 2);
}

function turned(profile: XY[]) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 80);
}

function tube(points: XYZ[], radius: number, segments = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, segments, radius, 10);
}

// Simplified coastlines in degrees. Triangulate in longitude/latitude, then
// subdivide before projection so the long facets follow the globe's curvature.
const land: XY[][] = [
  // West Africa, the Gulf of Guinea, Cape of Good Hope, Horn and Red Sea.
  [[-5.5,35.8],[-9,32.5],[-10,29],[-13,27],[-16.6,23],[-17,20.8],[-16.1,18.5],[-17.5,14.7],
   [-16.5,13],[-16.8,12],[-13.5,9.5],[-11.5,7],[-7.5,4.4],[-5,5],[-2,4.8],[1.5,6.2],[4.6,6.4],
   [5.5,4.3],[7.3,4.1],[8.7,4.6],[9.8,3.6],[9.3,1],[9.6,-1],[11.6,-4],[13.4,-6.1],[13,-9],
   [13.8,-12.5],[11.8,-16.5],[12.4,-19],[14.5,-23],[15.5,-27.5],[18.3,-31.8],[18.5,-34.5],
   [20.4,-34.9],[25.5,-34],[29.2,-31.9],[32.7,-27],[32.4,-25.8],[35.5,-24.3],[35,-20.5],
   [37.6,-17.2],[40.8,-15.5],[40.6,-11.2],[39.1,-7.2],[39.5,-4.6],[42.3,-1],[46.5,2.2],
   [50.1,6.3],[51.4,11.9],[47,11.1],[44,10.5],[43.2,12.8],[40.2,15.6],[37,20.2],[35.4,24.5],
   [32.5,29.9],[32.3,31.4],[30.4,31.6],[25,31.5],[22,32.9],[20,32.5],[19,30.4],[15,31.3],
   [11.4,33.1],[10.1,34.3],[11,36.8],[9,37.3],[4,36.9],[.2,35.9],[-2.8,35.2]],
  // Keep Iberia, the Italian peninsula and both sides of the Baltic distinct.
  [[-5.6,36.2],[-9,37],[-9.6,39],[-8.8,42],[-9.3,43.3],[-6,43.7],[-1.7,43.4],[-1.2,46],
   [-4.8,48.5],[-1.7,48.7],[-1.9,49.7],[1.4,50.1],[4.6,52.8],[8.5,53.8],[8,56.5],[10.6,57.7],
   [9.8,54.6],[14,54],[18.5,54.7],[21,55],[21.4,57.7],[24,57],[23.4,59.4],[29.7,59.9],
   [23,60.3],[21.1,61.4],[21.4,63.5],[25.3,65.1],[23.4,65.9],[19.5,64.2],[17.1,62.5],
   [17.6,60.3],[19.3,59.3],[16.7,57.9],[15.6,56.1],[13.1,55.3],[11,58.5],[10.5,59.6],
   [8,58],[5,58.8],[4.9,61],[6.3,62.5],[10.6,63.5],[13,66],[16,68.5],[22,70.4],[27,71.2],
   [32,69.6],[39,68.3],[41,66.4],[36,66],[32.6,67],[34,64.6],[40,64.3],[47,67],
   [65,69],[70,73],[75,69],[99,77],[107,73],[126,73],[132,70],[151,72],[175,68],[179,64],
   [163,58],[158,51],[155,60],[142,58],[140,51],[132,43],[129,35],[124,40],[120,37],[122,30],
   [117,23],[108,20],[105,17],[109,11],[104,9],[100,14],[104,2],[100,5],[97,16],[92,22],[87,21],
   [81,15],[77,8],[73,15],[69,23],[60,25],[56,26],[49,30],[55,23],[59,23],[55,17],[44,13],
   [42,16],[39,21],[35,28],[34,31],[35.6,34],[36,36],[32,36.1],[29.5,36.8],[27,36.6],
   [26,39.6],[29,41.1],[35,42],[40,41.5],[41,43],[36,45.5],[34,44.4],[32.2,46.4],[30,45.7],
   [28.5,43.3],[28.2,41.6],[25.2,40.7],[23,39.9],[24.4,38],[22.5,36.4],[20.6,38.8],[19,41.6],
   [16.4,43.3],[13.6,45.6],[12.3,44.5],[13.8,43],[18.5,40],[16,40.6],[16.6,38.7],[15.7,38.1],
   [14.5,40.5],[12,41.9],[10,43.9],[8.8,44.3],[6.5,43.2],[4.1,43.5],[3,42.3],[.3,40.6],
   [-.4,38.8],[-2,36.7]],
  [[-5.7,50],[-3,51.2],[-5.1,51.7],[-4.4,53.4],[-3,53.6],[-5.5,55.1],[-4.8,56.2],
   [-6,57.6],[-4.9,58.6],[-3,58.6],[-4,57.7],[-1.7,57.4],[-3.1,56],[-1.5,55.2],[.1,53.5],[1.8,52.6],[.9,51]],
  [[-10.4,51.6],[-9.7,53.3],[-10,54.1],[-7.3,55.4],[-5.5,54.6],[-6.2,52.2]],
  [[-24.5,65.5],[-22,66.4],[-18,66],[-14,66.2],[-13.5,64.8],[-18.5,63.4],[-22,64]],
  [[8.2,40.9],[9.6,41.2],[9.6,39.3],[8.5,38.9]], [[12.3,38.1],[15.3,38.3],[15,36.7]],
  [[43.3,-21.5],[44.5,-19.7],[44.7,-16.5],[47.4,-15.4],[49.2,-12.1],[50.4,-15.6],[47.1,-24.7],[44.1,-25.4]],
  [[-168,66],[-157,71],[-140,69],[-127,71],[-115,68],[-95,74],[-82,68],[-91,60],[-84,54],[-76,62],[-62,55],[-53,47],[-66,45],[-74,40],[-81,31],[-81,25],[-86,30],[-96,28],[-97,20],[-90,21],[-84,15],[-78,9],[-82,8],[-92,15],[-106,22],[-117,32],[-124,42],[-125,50],[-140,59],[-152,57],[-164,55],[-157,61]],
  [[-80,9],[-72,12],[-60,8],[-51,2],[-46,-1],[-35,-6],[-39,-17],[-46,-24],[-53,-33],[-63,-41],[-66,-54],[-74,-50],[-75,-39],[-71,-20],[-81,-5]],
  [[113,-22],[122,-17],[131,-12],[137,-16],[142,-11],[147,-19],[153,-27],[150,-36],[141,-39],[134,-32],[124,-33],[116,-35]],
  [[-54,60],[-62,70],[-73,78],[-49,83],[-20,81],[-24,70],[-42,60]],
  [[130,31],[139,37],[143,44],[142,36]], [[95,5],[105,-5],[103,-6],[97,0]],
  [[109,1],[117,7],[119,1],[115,-4],[110,-3]], [[105,-6],[114,-7],[115,-9],[107,-8]],
];

function spherePoint(lng: number, latitude: number, radius: number) {
  const lon = (lng - 8) * rad, lat = latitude * rad;
  return new THREE.Vector3(radius * cos(lat) * sin(lon), radius * sin(lat), radius * cos(lat) * cos(lon));
}

function continents(k: Kit, earth: THREE.Group) {
  const vertices: number[] = [], indices: number[] = [];
  for (const coast of land) {
    // Round the coastline corners without overshooting narrow straits. Use
    // the same points for the land relief and the fine recessed blue line.
    const points: THREE.Vector2[] = [];
    coast.forEach(([x, y], i) => {
      const [xx, yy] = coast[(i + 1) % coast.length];
      for (const t of [.14, .86]) points.push(new THREE.Vector2(x + t * (xx - x), y + t * (yy - y)));
    });
    const border = new THREE.CatmullRomCurve3(points.map(p => spherePoint(p.x, p.y, 2.647)), true);
    const samples = Math.max(24, Math.ceil(border.getLength() / .035));
    k.add(new THREE.TubeGeometry(border, samples, coast.length > 10 ? .017 : .013, 6, true),
      "ink", 0, 0, 0, earth);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(points, [])) {
      const n = 6;
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= n - i; j++) {
          const u = i / n, v = j / n, w = 1 - u - v;
          const point = spherePoint(points[a].x * w + points[b].x * u + points[c].x * v,
            points[a].y * w + points[b].y * u + points[c].y * v, 2.62);
          const p = vertices.length / 3, next = p + n - i + 1;
          vertices.push(point.x, point.y, point.z);
          if (j < n - i) indices.push(p, next, p + 1);
          if (j < n - i - 1) indices.push(p + 1, next, next + 1);
        }
      }
    }
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  result.setIndex(indices);
  result.setAttribute("normal", new THREE.Float32BufferAttribute(vertices.map(value => value / 2.62), 3));
  k.add(result, "edge", 0, 0, 0, earth);
}

export function globe(k: Kit): void {
  k.root.rotation.set(.31, -.105, -.035, "ZXY");
  const center = .58;
  const earth = new THREE.Group();
  earth.position.y = center;
  earth.rotation.z = 23.5 * rad;
  k.root.add(earth);
  k.add(new THREE.SphereGeometry(2.73, 96, 64), "shell", 0, 0, 0, earth);
  // Occlude the opposite hemisphere's grid and coastline in the inner pass.
  k.add(new THREE.SphereGeometry(2.5, 64, 40), "glass", 0, 0, 0, earth);
  continents(k, earth);
  for (const lat of [-60, -30, 0, 30, 60]) {
    const ring = new THREE.TorusGeometry(2.54 * cos(lat * rad), lat ? .011 : .019, 8, 112);
    k.add(ring, lat ? "glass" : "edge", 0, 2.54 * sin(lat * rad), 0, earth).rotation.x = PI / 2;
  }
  for (let i = 0; i < 4; i++) {
    k.add(new THREE.TorusGeometry(2.565, .011, 8, 112), "glass", 0, 0, 0, earth).rotation.y = i * PI / 4;
  }

  // Graduated meridian cradle with two coaxial bearings.
  const arc = new THREE.Shape();
  arc.absarc(0, 0, 3.29, -1.67, 2.06, false);
  arc.absarc(0, 0, 3.07, 2.06, -1.67, true);
  arc.closePath();
  k.add(relief(arc, .34, .045), "glass", 0, center);
  k.add(new THREE.TorusGeometry(3.28, .026, 8, 100, 3.69), "edge", 0, center, .16).rotation.z = -1.65;
  for (let i = -8; i <= 11; i++) {
    const a = i * PI / 18;
    k.add(k.box(i % 3 ? .08 : .155, .024, .024, .008), "ink",
      3.16 * cos(a), center + 3.16 * sin(a), .179).rotation.z = a;
  }
  for (const s of [-1, 1]) {
    k.add(new THREE.CylinderGeometry(.075, .075, .31, 28), "ink", 0, s * 2.888, 0, earth);
    k.add(new THREE.CylinderGeometry(.18, .18, .105, 40), "edge", 0, s * 2.817, 0, earth);
    k.add(new THREE.CylinderGeometry(.135, .135, .115, 40), "frost", 0, s * 3, 0, earth);
  }
  k.add(turned([[0,-3.91],[1.78,-3.91],[1.92,-3.85],[1.96,-3.73],[1.93,-3.63],[1.84,-3.57],
    [1.48,-3.53],[1.37,-3.46],[.77,-3.38],[.54,-3.31],[.36,-3.13],[.26,-2.86],[.26,-2.74],[0,-2.74]]), "glass");
  k.add(new THREE.TorusGeometry(1.86, .044, 10, 96), "edge", 0, -3.88).rotation.x = PI / 2;
  k.add(new THREE.CylinderGeometry(.32, .32, .1, 48), "edge", 0, -2.805);
}

// A narrow polished return. Keep the inner and outer bevels concentric
// even at the rounded corners of the two rectangular objects.
function insetRim(w: number, h: number, r: number, width: number) {
  const x = w / 2 - r, y = h / 2 - r;
  const rim = new THREE.Shape();
  rim.absarc(x, y, r, 0, PI / 2, false);
  rim.absarc(-x, y, r, PI / 2, PI, false);
  rim.absarc(-x, -y, r, PI, 1.5 * PI, false);
  rim.absarc(x, -y, r, 1.5 * PI, 2 * PI, false);
  rim.closePath();
  const hole = new THREE.Path();
  hole.absarc(x, -y, r - width, 0, -PI / 2, true);
  hole.absarc(-x, -y, r - width, -PI / 2, -PI, true);
  hole.absarc(-x, y, r - width, -PI, -1.5 * PI, true);
  hole.absarc(x, y, r - width, -1.5 * PI, -2 * PI, true);
  hole.closePath();
  rim.holes.push(hole);
  return relief(rim, .048, .014);
}

function memoSheet() {
  const s = new THREE.Shape();
  s.moveTo(-2.04, 2.68);
  s.lineTo(2.04, 2.68);
  s.quadraticCurveTo(2.2, 2.68, 2.2, 2.52);
  s.lineTo(2.2, -1.94);
  s.lineTo(1.22, -2.92);
  s.lineTo(-2.04, -2.92);
  s.quadraticCurveTo(-2.2, -2.92, -2.2, -2.76);
  s.lineTo(-2.2, 2.52);
  s.quadraticCurveTo(-2.2, 2.68, -2.04, 2.68);
  return s;
}

export function clipboard(k: Kit): void {
  k.root.rotation.set(-.28, -.38, .155, "ZXY");
  k.add(k.plate(5.61, 7.16, .37, .43, .105), "glass", 0, -.12, -.2);
  k.add(k.plate(5.42, 6.98, .07, .34), "edge", 0, -.12, -.418);
  k.add(insetRim(5.28, 6.83, .3, .054), "edge", 0, -.12, .012);
  k.add(insetRim(5.08, 6.63, .21, .015), "ink", 0, -.12, .012);
  k.add(k.plate(4.57, 5.76, .065, .17), "glass", -.07, -.22, .035);
  k.add(relief(memoSheet(), .085, .024), "frost", 0, 0, .126);
  const fold = relief(outline([[1.24,-2.87],[2.15,-1.96],[1.24,-1.96]]), .064, .019);
  // Curl the free point up from the diagonal crease.
  const position = fold.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const t = Math.max(0, position.getY(i) - position.getX(i) + 4.11);
    position.setZ(i, position.getZ(i) + .2 * t * t);
  }
  fold.computeVertexNormals();
  k.add(fold, "glass", 0, 0, .212);

  for (let row = 0; row < 3; row++) {
    const y = 1.23 - row * 1.16;
    const w = [2.56, 2.22, 2.73][row];
    k.add(k.plate(w, .135, .06, .067), "edge", -.89 + w / 2, y, .21);
    k.add(k.plate(w - .72, .074, .048, .037), "glass", -1.25 + w / 2, y - .33, .204);
    k.add(k.plate(.54, .54, .066, .13), "glass", -1.51, y - .1, .21);
    if (row < 2) {
      k.add(tube([[-1.68,y-.09,.28],[-1.54,y-.21,.28],[-1.26,y+.12,.28]], .051, 14), "edge");
    }
  }

  // Pierced hanging tab, pivot barrel and a pair of wound torsion springs.
  const tab = new THREE.Shape();
  tab.moveTo(-1.34, 2.42);
  tab.lineTo(-1.34, 3.02);
  tab.quadraticCurveTo(-1.34, 3.24, -.86, 3.27);
  tab.bezierCurveTo(-.46, 3.3, -.55, 3.91, 0, 3.91);
  tab.bezierCurveTo(.55, 3.91, .46, 3.3, .86, 3.27);
  tab.quadraticCurveTo(1.34, 3.24, 1.34, 3.02);
  tab.lineTo(1.34, 2.42);
  tab.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 3.51, .205, 0, 2 * PI);
  tab.holes.push(hole);
  k.add(relief(tab, .18, .045), "edge", 0, 0, .302);
  k.add(new THREE.TorusGeometry(.193, .032, 10, 48), "glass", 0, 3.51, .399);
  k.add(new THREE.CylinderGeometry(.095, .095, 3.13, 40).rotateZ(PI / 2), "ink", 0, 2.63, .57);
  k.add(new THREE.CylinderGeometry(.143, .143, .84, 40).rotateZ(PI / 2), "glass", 0, 2.63, .57);
  for (const side of [-1, 1]) {
    const coil: XYZ[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = i * PI / 6;
      coil.push([side * .8 + (i - 30) * .01, 2.63 + .16 * cos(a), .57 + .16 * sin(a)]);
    }
    k.add(tube(coil, .049, 100), "edge");
    // The spring tails press down against the upper edge of the moving jaw.
    k.add(tube([[side * .5,2.63,.73],[side * .5,2.5,.71],[side * .45,2.41,.59]], .043, 12), "edge");
    k.add(new THREE.TorusGeometry(.143, .028, 8, 36), "ink", side * .37, 2.63, .57).rotation.y = PI / 2;
    k.add(k.box(.22, .52, .39, .085), "glass", side * 1.32, 2.64, .475);
    k.add(new THREE.CylinderGeometry(.15, .15, .095, 32).rotateZ(PI / 2), "edge", side * 1.54, 2.63, .57);
    k.add(new THREE.TorusGeometry(.098, .028, 8, 32), "ink", side * 1.32, 2.64, .685);
    k.add(new THREE.CylinderGeometry(.076, .076, .06, 24).rotateX(PI / 2), "frost", side * 1.32, 2.64, .698);
    k.add(k.box(.116, .026, .016, .006), "ink", side * 1.32, 2.64, .734).rotation.z = side * .66;
  }
  k.add(k.plate(2.68, .31, .056, .09), "edge", 0, 2.17, .317).rotation.x = .55;
  k.add(k.box(2.42, .042, .046, .018), "ink", 0, 2.135, .342).rotation.x = .55;
  k.add(k.plate(2.94, .55, .14, .12), "shell", 0, 2.14, .44).rotation.x = .55;
  k.add(k.box(2.98, .14, .15, .06), "edge", 0, 1.89, .26);
}

// Sweep a flattened, folded cross-section along the midrib. The two halves
// share the same spine, but roll away from it as the blade opens and curls.
function blade(start: XYZ, control: XYZ, end: XYZ, width: number, twist: number) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...start), new THREE.Vector3(...control), new THREE.Vector3(...end),
  );
  const vertices: number[] = [], indices: number[] = [];
  const vein: THREE.Vector3[] = [];
  const direction = curve.getTangent(.5);
  const across = new THREE.Vector3(-direction.y, direction.x, 0).normalize();
  const face = new THREE.Vector3();
  const steps = 28, sides = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, center = curve.getPoint(t), tangent = curve.getTangent(t);
    const span = Math.pow(Math.max(0, sin(PI * t)), .77) * (1.19 - .45 * t);
    const wing = across.clone().applyAxisAngle(tangent, twist * (t - .38));
    face.crossVectors(tangent, wing).normalize();
    wing.crossVectors(face, tangent);
    if (i < steps - 2) vein.push(center.clone().addScaledVector(face, .09 * span));
    for (let j = 0; j < sides; j++) {
      const a = 2 * PI * j / sides;
      const u = cos(a);
      const v = .095 * sin(a) + .28 * width * Math.abs(u) - .16 * width * u * u;
      const point = center.clone().addScaledVector(wing, width * u * span).addScaledVector(face, v * span);
      vertices.push(point.x, point.y, point.z);
      if (i === steps) continue;
      const p = i * sides + j, q = i * sides + (j + 1) % sides;
      if (i > 0) indices.push(p, q, p + sides);
      if (i < steps - 1) indices.push(q, q + sides, p + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, vein: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vein), 28, .027, 8) };
}

export function plant(k: Kit): void {
  k.root.rotation.set(.24, .22, -.04, "ZXY");
  // Hollow, rolled lip and a thick foot. Keep the bed and roots inside the
  // vessel so the clear front wall refracts only their submerged portions.
  k.add(turned([[0,-3.76],[1.36,-3.76],[1.51,-3.72],[1.58,-3.61],
    [1.94,-1.63],[2.03,-1.58],[2.08,-1.49],[2.08,-1.24],[2.04,-1.15],
    [1.97,-1.11],[1.82,-1.11],[1.75,-1.17],[1.73,-1.48],[1.37,-3.38],
    [1.3,-3.44],[0,-3.44]]), "shell");
  k.add(new THREE.TorusGeometry(1.84, .048, 10, 96), "edge", 0, -1.66).rotation.x = PI / 2;
  k.add(new THREE.TorusGeometry(1.4, .062, 10, 96), "edge", 0, -3.65).rotation.x = PI / 2;
  k.add(turned([[0,-1.86],[1.59,-1.86],[1.67,-1.54],[1.61,-1.45],[1.35,-1.39],[0,-1.33]]), "frost");
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, radius = .72 + (i % 3) * .29;
    const stone = k.add(new THREE.IcosahedronGeometry(.26 + .04 * (i % 3), 0),
      i % 3 ? "glass" : "edge", radius * cos(a), -1.4, radius * sin(a));
    stone.scale.set(1, .56, .88);
    stone.rotation.y = a;
  }
  for (const s of [-1, 1]) {
    k.add(tube([[.01,-1.79,0],[s * .21,-2.22,.1],[s * .62,-2.56,.24],[s * .94,-3.41,.22]], .048), "edge");
    k.add(tube([[s * .21,-2.22,.1],[s * .1,-2.65,.48],[s * .29,-3.27,.61]], .033), "glass");
  }
  k.add(tube([[0,-1.42,0],[-.13,-.38,0],[.12,.66,-.13],[.04,1.52,-.26]], .096), "edge");

  function sprout(base: XYZ, joint: XYZ, control: XYZ, tip: XYZ, width: number, twist: number, deep: boolean) {
    const elbow: XYZ = [base[0] * .62 + joint[0] * .38, (base[1] + joint[1]) / 2, joint[2] * .6];
    k.add(tube([base, elbow, joint], .059, 14), "edge");
    const leaf = blade(joint, control, tip, width, twist);
    k.add(leaf.geometry, deep ? "edge" : "glass");
    k.add(leaf.vein, deep ? "frost" : "edge");
  }

  sprout([.04,1.49,-.25], [.09,1.69,-.34], [.78,3.38,-1.1], [.08,4.04,-.45], .66, -.82, true);
  sprout([.09,.75,-.14], [-.43,1.2,-.15], [-.78,2.86,.34], [-2.54,3.28,.08], .8, 1.14, false);
  sprout([.1,.51,-.11], [.64,1.08,.12], [1.75,2.92,.36], [3.16,2.52,-.39], .82, -1.08, true);
  sprout([-.09,-.14,0], [-.79,.25,.24], [-2.18,1.76,.85], [-3.52,.95,.17], .77, -.86, true);
  sprout([-.12,-.29,0], [.82,.05,-.3], [2.2,1.14,-1.18], [3.56,.22,-.52], .73, 1.22, false);
  sprout([-.1,-.63,0], [-.59,-.39,.63], [-1.72,.28,1.97], [-2.77,-.55,1.09], .57, .92, false);
  sprout([-.05,-.76,0], [.43,-.42,.75], [1.47,.61,2.12], [2.51,-.37,1.7], .69, -.98, true);
}
