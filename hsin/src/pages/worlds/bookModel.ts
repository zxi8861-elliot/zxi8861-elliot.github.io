import * as THREE from "three";

const halfHeight = 3.7;
const outerRadius = .515;
const boardThickness = .12;
const innerRadius = outerRadius - boardThickness;
const hinge = -3.2 + outerRadius;
const guardThickness = .032;
const pageRadius = innerRadius - guardThickness - .006;
const ribbonThickness = .018;

// Keep positions in book space so the glass shader sees continuous local coordinates.
function cast(shape: THREE.Shape, depth: number, bevel: number, curveSegments: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 5, curveSegments,
  });
  return geometry.translate(0, 0, bevel - depth / 2);
}

function board(side: number, guard = false) {
  const bevel = guard ? .011 : .04;
  const thickness = guard ? guardThickness : boardThickness;
  const surface = guard ? innerRadius - .003 : outerRadius;
  const inset = guard ? .078 : 0;
  const left = hinge + bevel, right = 3.2 - inset - bevel, top = halfHeight - inset - bevel;
  const corner = .21 - inset - bevel, shoulder = .026;
  const shape = new THREE.Shape();
  shape.moveTo(left, top - shoulder);
  shape.quadraticCurveTo(left, top, left + shoulder, top);
  shape.lineTo(right - corner, top);
  shape.absarc(right - corner, top - corner, corner, Math.PI / 2, 0, true);
  shape.lineTo(right, -top + corner);
  shape.absarc(right - corner, -top + corner, corner, 0, -Math.PI / 2, true);
  shape.lineTo(left + shoulder, -top);
  shape.quadraticCurveTo(left, -top, left, -top + shoulder);
  shape.closePath();
  return cast(shape, thickness, bevel, 8).translate(0, 0, side * (surface - thickness / 2));
}

// A hollow half-round binding. The return bevels meet the boards at x = hinge,
// leaving a shallow channel on each face without an overlapping trim mesh.
function spine() {
  const bevel = .032;
  const outer = outerRadius - bevel, inner = innerRadius + bevel;
  const a = Math.acos(-bevel / outer), b = Math.acos(-bevel / inner);
  const shape = new THREE.Shape();
  shape.absarc(hinge, 0, outer, a, 2 * Math.PI - a, false);
  shape.absarc(hinge, 0, inner, 2 * Math.PI - b, b, true);
  shape.closePath();
  const geometry = cast(shape, 2 * halfHeight, bevel, 32).rotateX(Math.PI / 2);

  // Smooth only the cylindrical walls, preserving the small polished end facets.
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - hinge, z = position.getZ(i);
    if (x > -bevel || Math.abs(normal.getY(i)) > .001) continue;
    const radius = Math.hypot(x, z);
    const scale = (radius > outerRadius - boardThickness / 2 ? 1 : -1) / radius;
    normal.setXYZ(i, x * scale, 0, z * scale);
  }
  return geometry;
}

// Roll each raised band back into the cylindrical wall before it reaches
// either hinge. The stepped caps have a second, finer bead at the lip.
function bindingBand(y: number, cap = false) {
  const profile = cap
    ? [[-.115, 0], [-.096, .014], [-.078, .015], [-.06, .006], [-.039, .008],
       [-.017, .031], [.008, .043], [.065, .043], [.089, .031], [.105, 0]]
    : [[-.063, 0], [-.045, .006], [-.029, .023], [-.012, .029],
       [.012, .029], [.029, .023], [.045, .006], [.063, 0]];
  const points = profile.map(([offset, rise]) =>
    new THREE.Vector2(outerRadius + rise, y + offset * (cap ? Math.sign(y) : 1)));
  if (cap && y < 0) points.reverse();
  const geometry = new THREE.LatheGeometry(points, 64, Math.PI + .075, Math.PI - .15);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const radius = Math.hypot(x, z);
    const taper = THREE.MathUtils.smoothstep(-x, 0, .14);
    const scale = THREE.MathUtils.lerp(outerRadius - .002, radius, taper) / radius;
    position.setXYZ(i, hinge + x * scale, position.getY(i), z * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// One solid with a rounded fold nested inside the spine. The cut edges receive
// their page lines from the material, avoiding stacked transparent sheets.
function pages() {
  const bevel = .038;
  const r = pageRadius - bevel, right = 3.065 - bevel, corner = .024;
  const shape = new THREE.Shape();
  shape.absarc(hinge, 0, r, Math.PI / 2, 3 * Math.PI / 2, false);
  shape.lineTo(right - corner, -r);
  shape.quadraticCurveTo(right, -r, right, -r + corner);
  shape.lineTo(right, r - corner);
  shape.quadraticCurveTo(right, r, right - corner, r);
  shape.closePath();
  return cast(shape, 7.14, bevel, 20).rotateX(Math.PI / 2);
}

function bookmark() {
  const path = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-2.31, -3.54, .215),
    new THREE.Vector3(-2.24, -4, .18),
    new THREE.Vector3(-2.84, -4.34, -.035),
    new THREE.Vector3(-2.76, -4.8, -.06),
  );
  const geometry = new THREE.BoxGeometry(.29, 1, ribbonThickness, 4, 48, 1);
  const position = geometry.attributes.position;
  const across = new THREE.Vector3(), up = new THREE.Vector3(), face = new THREE.Vector3();
  const center = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const t = .5 - position.getY(i);
    path.getPoint(t, center);
    path.getTangent(t, up).negate();
    across.set(up.y, -up.x, 0).normalize();
    // A slight counter-twist keeps the broad face visible from both book angles.
    across.applyAxisAngle(up, .19 * Math.sin(1.5 * Math.PI * t));
    face.crossVectors(across, up);
    center.addScaledVector(across, position.getX(i)).addScaledVector(face, position.getZ(i));
    position.setXYZ(i, center.x, center.y, center.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createBookModel(inner: THREE.Material, front: THREE.Material) {
  const root = new THREE.Group();
  root.name = "Closed crystal book";
  const geometries: THREE.BufferGeometry[] = [];

  function add(geometry: THREE.BufferGeometry, part: number, path: number, dustColor: number, layer: 0 | 1) {
    const optics = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 2), 2);
    for (let i = 0; i < optics.count; i++) optics.setXY(i, part, path);
    geometry.setAttribute("optics", optics);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, layer === 1 ? front : inner);
    mesh.layers.set(layer);
    mesh.renderOrder = geometries.length;
    mesh.userData.dustColor = dustColor;
    root.add(mesh);
  }

  add(board(-1), 0, boardThickness, 0x9ac9ef, 0);
  for (const side of [-1, 1]) {
    add(board(side, true), 3, guardThickness, 0xaccff5, 0);
  }
  add(pages(), 3, 2 * pageRadius, 0xb9ddfa, 0);
  add(bookmark(), 4, ribbonThickness, 0xc3b5f8, 0);
  add(spine(), 2, boardThickness, 0x87bde6, 1);
  for (const side of [-1, 1]) {
    add(bindingBand(side * 3.55, true), 2, .16, 0x87bde6, 1);
    for (const y of [.96, 2.48]) add(bindingBand(side * y), 2, .148, 0x87bde6, 1);
  }
  add(board(1), 1, boardThickness, 0xa4cef5, 1);

  return {
    root,
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
    },
  };
}
