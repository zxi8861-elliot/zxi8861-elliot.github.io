import * as THREE from "three";
import type { Kit } from "./glassKit";

function cast(shape: THREE.Shape, depth: number, bevel: number, curveSegments: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 5, curveSegments,
  }).translate(0, 0, bevel - depth / 2);
}

// The tail continues the wall of the bubble, including the polished bevel.
function bubble(width: number, height: number, depth: number, bevel: number) {
  const x = width / 2 - bevel, y = height / 2 - bevel, r = .69 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, y);
  shape.lineTo(x - r, y);
  shape.absarc(x - r, y - r, r, Math.PI / 2, 0, true);
  shape.lineTo(x, -y + r);
  shape.absarc(x - r, -y + r, r, 0, -Math.PI / 2, true);
  shape.lineTo(x - .78, -y);
  shape.bezierCurveTo(x - .84, -y - .31, x - .68, -y - .56, x - .53, -y - .76);
  shape.quadraticCurveTo(x - .48, -y - .84, x - .61, -y - .83);
  shape.bezierCurveTo(x - 1.15, -y - .77, x - 1.63, -y - .47, x - 1.87, -y);
  shape.lineTo(-x + r, -y);
  shape.absarc(-x + r, -y + r, r, -Math.PI / 2, -Math.PI, true);
  shape.lineTo(-x, y - r);
  shape.absarc(-x + r, y - r, r, Math.PI, Math.PI / 2, true);
  return cast(shape, depth, bevel, 10);
}

export function captions(k: Kit): void {
  k.root.rotation.set(.23, .26, .14, "ZXY");
  for (const front of [false, true]) {
    const panel = new THREE.Group();
    if (front) panel.position.set(.83, -.82, .54);
    else panel.position.set(-.97, 1.43, -.54);
    panel.rotation.z = front ? -.035 : .065;
    k.root.add(panel);
    const w = front ? 5.55 : 5.15, h = front ? 3.06 : 2.85;
    const slab = (inset: number, depth: number, bevel: number) => {
      const geometry = bubble(w - inset, h - inset, depth, bevel);
      return front ? geometry : geometry.rotateY(Math.PI);
    };
    k.add(slab(.028, .078, .03), "edge", 0, 0, -.309, panel);
    k.add(slab(0, .32, .085), "glass", 0, 0, -.104, panel);
    k.add(slab(.022, .25, .09), "shell", 0, 0, .271, panel);

    const start = front ? -.49 : -1.96;
    const lines = front ? [2.62, 2.19, 1.42] : [3.85, 2.97, 1.72];
    lines.forEach((length, i) => {
      k.add(k.plate(length, .155, .073, .077, .019), i === 2 ? "edge" : "ink",
        start + length / 2, (1 - i) * .51, .1, panel);
    });
    if (!front) continue;

    // A recessed audio medallion under the same glass as the caption strokes.
    const cx = -1.45;
    const disk = new THREE.CylinderGeometry(.702, .702, .032, 64).rotateX(Math.PI / 2);
    k.add(disk, "frost", cx, 0, .076, panel);
    k.add(new THREE.TorusGeometry(.729, .025, 10, 64), "edge", cx, 0, .091, panel);
    [.31, .66, 1.02, .54, .25].forEach((height, i) => {
      k.add(k.plate(.105, height, .041, .052, .013), "ink", cx + (i - 2) * .208, 0, .119, panel);
    });
  }
}

const bend = 1.2;
const straight = .72;
const socket = .38;

// Leave a real opening in the upper straight run for the coupling sleeve.
function linkBody(halfWidth: number, depth: number, bevel: number, inset = 0) {
  const outer = bend + halfWidth - bevel, inner = bend - halfWidth + bevel;
  const end = socket + bevel + inset, q = Math.PI / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-end, outer);
  shape.lineTo(-straight, outer);
  shape.absarc(-straight, 0, outer, q, 3 * q, false);
  shape.lineTo(straight, -outer);
  shape.absarc(straight, 0, outer, -q, q, false);
  shape.lineTo(end, outer);
  shape.lineTo(end, inner);
  shape.lineTo(straight, inner);
  shape.absarc(straight, 0, inner, q, -q, true);
  shape.lineTo(-straight, -inner);
  shape.absarc(-straight, 0, inner, -q, -3 * q, true);
  shape.lineTo(-end, inner);
  shape.closePath();
  return cast(shape, depth, bevel, 20);
}

export function links(k: Kit): void {
  k.root.rotation.set(-.045, -.095, .62, "ZXY");
  k.root.scale.setScalar(1.08);
  for (const side of [-1, 1]) {
    const ring = new THREE.Group();
    ring.position.x = side * 1.27;
    // Opposite rolls thread each rounded end through the other's aperture.
    ring.rotation.set(side * .745, 0, side === 1 ? Math.PI : 0, "XYZ");
    k.root.add(ring);
    k.add(linkBody(.415, .73, .205), side === 1 ? "shell" : "lens", 0, 0, 0, ring);
    k.add(linkBody(.188, .265, .088, .075), side === 1 ? "frost" : "glass", 0, 0, 0, ring);
    for (const face of [-1, 1]) {
      k.add(linkBody(.036, .051, .015, .1), "edge", 0, 0, face * .205, ring);
    }

    // A sprung pin bridges the gap. Narrow shoulders separate the ferrules
    // from the broader, radiused barrel and leave the pin ends visible.
    k.add(new THREE.CylinderGeometry(.15, .15, .84, 40).rotateZ(Math.PI / 2),
      "edge", 0, bend, 0, ring);
    k.add(k.box(.478, .926, .834, .165), "shell", 0, bend, 0, ring);
    for (const sign of [-1, 1]) {
      k.add(k.box(.105, .88, .779, .05), "lens", sign * .312, bend, 0, ring);
      const stud = new THREE.CylinderGeometry(.102, .102, .064, 32).rotateX(Math.PI / 2);
      k.add(stud, "ink", 0, bend, sign * .32, ring);
      k.add(new THREE.TorusGeometry(.139, .022, 10, 36), "edge", 0, bend, sign * .34, ring);
    }
  }
}
