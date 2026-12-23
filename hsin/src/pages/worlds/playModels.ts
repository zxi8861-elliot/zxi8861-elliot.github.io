import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Kit } from "./glassKit";

const halfPi = Math.PI / 2;
const sides = [-1, 1];

function cast(shape: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 5, curveSegments: 12,
  }).translate(0, 0, bevel - depth / 2);
}

function disc(radius: number, thickness: number) {
  return new THREE.CylinderGeometry(radius, radius, thickness, 40).rotateX(halfPi);
}

function rim(radius: number, wire: number) {
  return new THREE.TorusGeometry(radius, wire, 10, 48);
}

export function keyboard(k: Kit): void {
  k.root.rotation.set(-.54, -.292, .215, "ZXY");
  k.add(k.plate(7.8, 3.24, .38, .34, .095), "glass", 0, 0, -.23);
  k.add(k.plate(7.68, 3.12, .085, .28), "edge", 0, 0, .01);
  k.add(k.plate(7.39, 2.91, .072, .18), "frost", 0, 0, .094);
  for (const side of sides) {
    k.add(k.box(1.14, .18, .12, .055), "edge", 2.76 * side, 1.17, -.487);
    k.add(k.box(1.14, .035, .06, .017), "ink", 2.76 * side, -1.619, -.23);
  }

  // One switch plate beneath individually tapered keycaps. Widths are in key units.
  const stems: THREE.BufferGeometry[] = [];
  function key(x: number, y: number, units: number, accent = false) {
    const width = units * .5 - .052;
    stems.push(k.box(width - .16, .29, .145, 0).translate(x, y, .208));
    const cap = k.box(width, .477, .29, .073);
    const { position, normal } = cap.attributes;
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const height = position.getZ(i) + .145;
      const x0 = position.getX(i), y0 = position.getY(i);
      const sx = 1 - .27 * height / width, sy = 1 - .57 * height;
      position.setXY(i, x0 * sx, y0 * sy);
      // Inverse transpose of the taper keeps the polished bevel highlights continuous.
      n.fromBufferAttribute(normal, i);
      n.x /= sx;
      n.y /= sy;
      n.z += n.x * x0 * .27 / width + n.y * y0 * .57;
      n.normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    k.add(cap, accent ? "lens" : "shell", x, y, .433);
  }
  const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6],
    [1.7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.3],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 1.7],
    [1.25, 1.25, 1.25, 5.5, 1.25, 1.25],
  ];
  rows.forEach((row, i) => {
    let left = -3.55;
    row.forEach((u, j) => {
      key(left + .25 * u, 1.12 - .56 * i, u, u >= 2 || (i === 0 && j === 0));
      left += .5 * u;
    });
  });
  key(3.34, .49, 1);
  key(3.34, -.07, 1);
  for (const [x, y, angle] of [[2.78, -.56, 0], [2.22, -1.12, halfPi],
    [2.78, -1.12, Math.PI], [3.34, -1.12, -halfPi]]) {
    key(x, y, 1, true);
    k.add(new THREE.CylinderGeometry(.084, .084, .015, 3).rotateX(-halfPi),
      "ink", x, y, .587).rotation.z = angle;
  }
  k.add(mergeGeometries(stems), "edge");
  k.add(k.box(1.56, .041, .019, .009), "edge", -.3, -1.2, .592);
  k.add(rim(.264, .038), "edge", 3.34, 1.105, .174);
  k.add(disc(.22, .27), "edge", 3.34, 1.105, .306);
  k.add(disc(.243, .102), "lens", 3.34, 1.105, .5);
  k.add(k.box(.028, .128, .016, .008), "ink", 3.34, 1.241, .564);
}

export function gamepad(k: Kit): void {
  k.root.rotation.set(.37, .29, -.18, "ZXY");

  // The narrow waist flares into two swept grips. Both halves share a tangent at the waist.
  const body = new THREE.Shape();
  body.moveTo(0, 1.57);
  body.bezierCurveTo(.88, 1.57, 1.72, 1.88, 2.45, 1.65);
  body.bezierCurveTo(3.22, 1.4, 3.37, -.5, 3.43, -1.43);
  body.bezierCurveTo(3.49, -2.47, 2.8, -2.53, 2.29, -1.81);
  body.bezierCurveTo(1.55, -.696, 1.55, -1.121, 0, -1.121);
  body.bezierCurveTo(-1.55, -1.121, -1.55, -.696, -2.29, -1.81);
  body.bezierCurveTo(-2.8, -2.53, -3.49, -2.47, -3.43, -1.43);
  body.bezierCurveTo(-3.37, -.5, -3.22, 1.4, -2.45, 1.65);
  body.bezierCurveTo(-1.72, 1.88, -.88, 1.57, 0, 1.57);

  k.add(cast(body, .626, .163), "glass", 0, 0, -.556);
  const gasket = body.clone();
  const cutout = new THREE.Path();
  cutout.setFromPoints(body.getPoints(12).reverse().map(p => p.multiplyScalar(.92)));
  gasket.holes.push(cutout);
  k.add(cast(gasket, .069, .021).scale(1.035, 1.035, 1), "edge", 0, 0, -.201);
  k.add(k.plate(4.7, 1.17, .13, .39), "frost", 0, .55, .116);
  for (const side of sides) {
    const x = 2.08 * side;
    k.add(k.box(1.27, .41, .67, .185), "ink", x, 1.97, -.29).rotation.z = -.108 * side;
    // Slotted fasteners sit beneath the clear face, just inside the gasket.
    for (const [sx, sy] of [[3.066, .025], [2.802, -1.935], [.913, 1.29]]) {
      k.add(rim(.087, .019), "edge", sx * side, sy, .432);
      k.add(disc(.063, .044), "ink", sx * side, sy, .428);
      k.add(k.box(.094, .021, .012, .005), "frost", sx * side, sy, .46).rotation.z = side * .63;
    }
    const motor = new THREE.Group();
    motor.position.set(2.898 * side, -1.21, .182);
    motor.rotation.z = .27 * side;
    k.root.add(motor);
    k.add(new THREE.CylinderGeometry(.338, .338, .81, 24), "frost", 0, 0, 0, motor);
    for (const y of [-.31, .31]) {
      k.add(rim(.34, .046), "edge", 0, y, 0, motor).rotation.x = halfPi;
    }
    k.add(new THREE.CylinderGeometry(.126, .126, .31, 16), "ink", 0, -.563, 0, motor);

    // Recessed control wells open through the front crystal.
    for (const [cx, cy, r] of [[x, .61, .922], [1.018 * side, -.46, .538]]) {
      const hole = new THREE.Path();
      hole.absarc(cx, cy, r, 0, 2 * Math.PI, false);
      body.holes.push(hole);
      k.add(disc(r - .147, .105), "glass", cx, cy, .352);
      k.add(rim(r - .16, .042), "edge", cx, cy, .52);
    }
    const stick = 1.018 * side;
    k.add(disc(.331, .145), "edge", stick, -.46, .489);
    k.add(disc(.185, .23), "ink", stick, -.46, .68);
    k.add(disc(.39, .157), "ink", stick, -.46, .88);
    k.add(rim(.334, .051), "ink", stick, -.46, 1.006);
    k.add(disc(.279, .052), "ink", stick, -.46, .989);
    k.add(k.plate(.352, .13, .106, .064), "edge", .69 * side, .67, .624);
  }
  k.add(cast(body, .72, .102), "shell", 0, 0, .2);

  const cross = new THREE.Shape();
  cross.moveTo(-.164, .605);
  for (let i = 0; i < 4; i++) {
    const a = -i * halfPi;
    for (const [x, y] of [[.164, .605], [.164, .164], [.605, .164]]) {
      cross.lineTo(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a));
    }
  }
  k.add(cast(cross, .29, .073), "ink", -2.08, .61, .568);
  k.add(disc(.092, .034), "frost", -2.08, .61, .734);
  for (let i = 0; i < 4; i++) {
    const a = i * halfPi;
    const x = 2.08 + .482 * Math.cos(a), y = .61 + .482 * Math.sin(a);
    k.add(new THREE.CylinderGeometry(.078, .078, .017, 3).rotateX(-halfPi),
      "frost", -2.08 + .493 * Math.cos(a), .61 + .493 * Math.sin(a), .727).rotation.z = a - halfPi;
    k.add(disc(.222, .192), "ink", x, y, .505);
    // Circle, plus, minus and pause inlays beneath polished domes.
    if (i === 0) {
      k.add(rim(.088, .021), "glass", x, y, .611);
    } else if (i === 3) {
      for (const side of sides) k.add(k.box(.038, .169, .016, .008), "glass", x + .046 * side, y, .606);
    } else {
      k.add(k.box(.19, .036, .015, .007), "glass", x, y, .605);
      if (i === 1) k.add(k.box(.036, .19, .015, .007), "glass", x, y, .622);
    }
    const dome = new THREE.SphereGeometry(.22, 24, 10, 0, 2 * Math.PI, 0, halfPi);
    k.add(dome.rotateX(halfPi), "lens", x, y, .636).scale.z = .42;
  }
  k.add(rim(.236, .038), "ink", 0, .69, .61);
  k.add(disc(.183, .11), "lens", 0, .69, .622);
  for (let i = -2; i <= 2; i++) {
    k.add(k.plate(.063, .18 - Math.abs(i) * .034, .023, .031), "ink", .136 * i, .07, .579);
  }
}

export function car(k: Kit): void {
  k.root.rotation.set(.33, .67, -.055, "ZXY");

  // Side elevation, nose to the left. Cut the wheel arches into the sill.
  const hull = new THREE.Shape();
  hull.moveTo(-3.33, -1.06);
  hull.lineTo(-3.33, -.45);
  hull.quadraticCurveTo(-3.33, .05, -2.62, .076);
  hull.bezierCurveTo(-1.7, .13, 2.1, .16, 2.91, .09);
  hull.quadraticCurveTo(3.33, .045, 3.33, -.5);
  hull.lineTo(3.33, -1.06);
  for (const x of [2.03, -2.03]) {
    hull.lineTo(x + 1.1, -1.06);
    hull.absarc(x, -1.06, 1.1, 0, Math.PI, false);
  }
  hull.closePath();
  k.add(cast(hull, 3.15, .14), "glass");
  k.add(k.box(5.93, .34, 2.18, .156), "edge", 0, -1.02, 0);

  // The wraparound windscreen and the two side windows share a curved roof line.
  const cabin = new THREE.Shape();
  cabin.moveTo(-1.72, .47);
  cabin.bezierCurveTo(-1.22, 1.31, -1.03, 1.84, -.29, 1.84);
  cabin.lineTo(1.3, 1.84);
  cabin.bezierCurveTo(2, 1.84, 2.15, 1.25, 2.3, .47);
  cabin.closePath();
  k.add(cast(cabin, 2.97, .183), "shell");
  k.add(k.plate(1.595, 2.262, .071, .26, .028), "edge", .504, 2.062, 0).rotation.x = -halfPi;
  k.add(k.plate(1.44, 2.109, .048, .212), "lens", .504, 2.126, 0).rotation.x = -halfPi;
  k.add(k.box(3.94, .074, 2.64, .034), "edge", .28, .335, 0);
  k.add(k.box(2.54, .265, 2.46, .13), "frost", .68, .571, 0);

  for (const side of sides) {
    const z = side * 1.30;
    k.add(k.box(.15, 1.425, .118, .053), "edge", .61, 1.146, z).rotation.z = -.065;
    k.add(k.box(.116, 1.55, .12, .052), "edge", -1.094, 1.105, z).rotation.z = -.532;
    k.add(k.box(.154, 1.39, .129, .059), "edge", 1.89, 1.08, z).rotation.z = .276;
    k.add(k.box(.318, .848, .856, .145), "frost", .381, .924, .68 * side).rotation.z = -.145;
    k.add(k.box(.276, .316, .546, .127), "edge", .459, 1.495, .68 * side);
    k.add(k.box(.328, .244, .342, .12), "edge", -1.55, .532, 1.681 * side);
    k.add(k.box(.39, .092, .076, .036), "edge", .194, -.081, 1.62 * side);
    k.add(k.box(1.66, .108, .079, .038), "edge", 0, -.986, 1.62 * side);

    // Recessed wheel centres with a floating hub and five radial spokes.
    for (const x of [-2.03, 2.03]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, -1.06, 1.458 * side);
      if (side < 0) wheel.rotation.y = Math.PI;
      k.root.add(wheel);
      k.add(rim(.661, .225), "edge", 0, 0, 0, wheel).scale.z = 1.33;
      k.add(disc(.498, .34), "glass", 0, 0, 0, wheel);
      k.add(rim(.492, .054), "frost", 0, 0, .219, wheel);
      for (let i = 0; i < 5; i++) {
        const a = i * 2 * Math.PI / 5;
        k.add(k.box(.102, .318, .072, .034), "frost",
          -.291 * Math.sin(a), .291 * Math.cos(a), .218, wheel).rotation.z = a;
      }
      k.add(disc(.153, .116), "ink", 0, 0, .235, wheel);
      k.add(disc(.104, .035), "frost", 0, 0, .319, wheel);
    }

    const lampZ = 1.004 * side;
    k.add(disc(.276, .128), "edge", -3.522, -.455, lampZ).rotation.y = -halfPi;
    k.add(rim(.24, .044), "frost", -3.621, -.455, lampZ).rotation.y = -halfPi;
    k.add(new THREE.SphereGeometry(.195, 24, 16), "lens", -3.664, -.455, lampZ).scale.x = .36;
    k.add(k.box(.119, .455, .236, .059), "edge", 3.52, -.493, lampZ);
  }
  k.add(k.box(.215, .219, 2.78, .105), "frost", -3.529, -.98, 0);
  k.add(k.box(.209, .208, 2.65, .098), "edge", 3.49, -.98, 0);
  for (let i = -1; i <= 1; i++) {
    k.add(k.box(.063, .057, 1.076 - i * .092, .028), "ink", -3.494, -.563 + .114 * i, 0);
  }
  k.add(rim(.332, .046), "ink", -.923, .868, .675).rotation.y = -.999;
}

export function room(k: Kit): void {
  k.root.rotation.set(.51, -.695, 0, "ZXY");

  // A raised floor with exposed nosing along both cut faces.
  k.add(k.plate(5.58, 5.58, .31, .205, .079), "glass", 0, -1.745, 0).rotation.x = -halfPi;
  k.add(k.plate(5.31, 5.31, .115, .144), "edge", 0, -1.968, 0).rotation.x = -halfPi;
  k.add(k.box(5.374, 4.13, .238, .085), "glass", 0, .485, -2.556);
  k.add(k.box(5.093, .147, .084, .038), "edge", .129, -1.488, -2.389);

  // Cut a real opening for the casement so the page shows through both lights.
  const wall = new THREE.Shape();
  wall.moveTo(-2.61, -1.516);
  wall.lineTo(2.365, -1.516);
  wall.lineTo(2.365, 2.486);
  wall.lineTo(-2.61, 2.486);
  wall.closePath();
  const opening = new THREE.Path();
  opening.moveTo(-1.838, -.669);
  opening.lineTo(-1.838, 1.939);
  opening.lineTo(.956, 1.939);
  opening.lineTo(.956, -.669);
  opening.closePath();
  wall.holes.push(opening);
  k.add(cast(wall, .238, .06), "glass", -2.556, 0, 0).rotation.y = halfPi;
  for (const z of [-.835, .441, 1.717]) {
    k.add(k.box(.17, 2.462, .096, .044), "edge", -2.537, .635, z);
  }
  for (const y of [-.53, 1.198, 1.8]) {
    k.add(k.box(.144, .092, 2.441, .043), "edge", -2.523, y, .441);
  }
  k.add(k.box(.441, .124, 3.015, .056), "frost", -2.352, -.701, .441);
  k.add(k.box(.094, .147, 5.021, .045), "edge", -2.383, -1.488, .145);
  for (const side of sides) {
    k.add(k.plate(1.155, 1.596, .046, .034), "glass",
      -2.554, .333, .441 + .638 * side).rotation.y = halfPi;
  }

  // A two-seat sofa on short feet, with separate seat pads and tilted back cushions.
  for (const side of sides) {
    for (const z of [-1.867, -.749]) {
      k.add(new THREE.CylinderGeometry(.097, .067, .236, 16), "ink",
        .384 + 1.423 * side, -1.463, z);
    }
    k.add(k.box(.356, .88, 1.633, .159), "edge", .384 + 1.614 * side, -.901, -1.34);
    const x = .384 + .713 * side;
    k.add(k.box(1.393, .367, 1.064, .153), "frost", x, -.822, -1.062);
    k.add(k.box(1.393, 1.128, .421, .185), "glass", x, -.425, -1.861).rotation.x = -.116;
    k.add(k.box(.52, .53, .218, .106), "edge", .384 + 1.07 * side, -.365, -1.42)
      .rotation.set(-.24, -.23 * side, -.166 * side);
  }
  k.add(k.box(2.858, .304, 1.602, .116), "glass", .384, -1.171, -1.34);
  k.add(k.box(3.253, .852, .217, .104), "edge", .384, -.71, -2.236);

  // Drum shade and a pull chain above a stepped pedestal.
  k.add(new THREE.CylinderGeometry(.352, .418, .131, 36), "edge", -1.873, -1.52, -1.526);
  k.add(new THREE.CylinderGeometry(.038, .047, 2.601, 16), "ink", -1.873, -.147, -1.526);
  k.add(new THREE.SphereGeometry(.194, 24, 16), "frost", -1.873, 1.298, -1.526);
  k.add(new THREE.CylinderGeometry(.346, .529, .669, 40, 1, true),
    "lens", -1.873, 1.355, -1.526);
  for (const [radius, y] of [[.35, 1.7], [.531, 1.005]]) {
    k.add(rim(radius, .025), "edge", -1.873, y, -1.526).rotation.x = halfPi;
  }
  k.add(new THREE.CylinderGeometry(.013, .013, .425, 10), "edge", -1.625, .867, -1.29);
  k.add(new THREE.SphereGeometry(.057, 16, 10), "ink", -1.625, .622, -1.29);

  // Framed circular relief above the sofa.
  k.add(k.plate(1.936, 1.292, .114, .094), "edge", .366, 1.259, -2.369);
  k.add(k.plate(1.793, 1.145, .056, .05), "frost", .366, 1.259, -2.273);
  k.add(disc(.347, .043), "edge", .098, 1.263, -2.214);
  k.add(rim(.334, .038), "glass", .609, 1.263, -2.144);

  // Low oval table, splayed legs and a tiny cup on a coaster.
  k.add(k.plate(3.941, 2.47, .06, .61), "frost", .23, -1.552, .948).rotation.x = -halfPi;
  for (const side of sides) {
    for (const end of sides) {
      k.add(new THREE.CylinderGeometry(.078, .055, .613, 16), "edge",
        .338 + .699 * side, -1.21, .893 + .321 * end).rotation.z = .17 * side;
    }
  }
  k.add(k.box(1.392, .109, .398, .052), "frost", .338, -.964, .893);
  k.add(k.plate(2.232, 1.302, .159, .635, .055), "lens", .338, -.817, .893).rotation.x = -halfPi;
  k.add(new THREE.CylinderGeometry(.219, .219, .032, 28), "edge", .803, -.714, .941);
  k.add(new THREE.CylinderGeometry(.151, .128, .26, 32, 1, true), "frost", .803, -.56, .941);
  k.add(rim(.148, .017), "edge", .803, -.427, .941).rotation.x = halfPi;
  k.add(rim(.079, .024), "edge", .999, -.546, .941);
  k.add(k.box(.555, .075, .414, .034), "edge", -.068, -.69, .85).rotation.y = .23;
}
