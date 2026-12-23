import type { Blueprint, Chip } from "./crystalTypes";

// Project the two receding edges and the verticals with the same XYZ
// rotation as the instances. Origin is the nearest corner of the top plane.
function plane(x: number, y: number, rx: number, ry: number, z: number) {
  const a = Math.cos(ry), b = -Math.sin(ry);
  const c = Math.cos(rx), s = Math.sin(rx);
  return (u: number, v: number, down: number) => ({
    x: x - a * u + b * v,
    y: y - s * (b * u + a * v) + c * down,
    z: z - c * (b * u + a * v) - s * down,
    rx, ry,
  });
}

function garden(): Chip[] {
  const cells: Chip[] = [];
  // Four crystals per date along the exposed edges of the 7 × 4 calendar.
  const tilt = Math.sqrt(31 / 105 * 64 / 62);
  const yaw = Math.atan(31 / 105 / tilt);
  const project = plane(747.5, 804, Math.asin(tilt), -yaw, 210);
  const w = 105 / Math.cos(yaw) / 4, d = 62 / Math.sin(yaw) / 4;
  for (let i = -15; i < 28; i++) {
    const u = Math.max(i, 0), v = Math.max(-i, 0);
    const steps = i < -11 ? 2 : i < -4 ? 3 : i < 6 ? 4 : i < 14 ? 3 : i < 22 ? 2 : 1;
    for (let j = 0; j < steps; j++) {
      // A diagonal fracture opens into separate courses near the foot.
      const split = Math.max(0, 2 - Math.abs(i - 9 - j)) * j;
      const pos = project((u + .5) * w, (v + .5) * d, (j + .5) * 30);
      cells.push({
        ...pos, y: pos.y + split * 7, rz: split * .055,
        w: w - 1, h: 29, d: d - 1,
        ink: .19 + j * .12 + (i < 0 ? .18 : 0),
      });
    }
  }

  // Each blade folds around a darker midrib and tapers at both ends.
  function leaf(x: number, y: number, angle: number, bend: number, rows: number) {
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1);
      const rz = angle + bend * t;
      const span = Math.round(1.65 * Math.sin(t * Math.PI));
      for (let rib = -span; rib <= span; rib++) {
        cells.push({
          x: x + rib * 22 * Math.cos(rz), y: y + rib * 22 * Math.sin(rz),
          z: -128 + 58 * Math.sin(Math.PI * t) - Math.abs(rib) * 10,
          w: 23, h: 26 - rib * bend * 22 / rows, d: 20,
          rx: .22 - t * .45, ry: Math.sign(rib) * .42, rz,
          ink: rib === 0 ? .64 : .29, alpha: .96 - t * .25,
        });
      }
      x += 27 * Math.sin(rz);
      y -= 27 * Math.cos(rz);
    }
  }
  leaf(211, 330, -.15, -.78, 10);
  leaf(170, 373, -.76, -.66, 7);
  leaf(235, 298, .09, .46, 6);
  leaf(947, 479, -.23, .55, 8);
  // Match the SVG inset on every viewport, including portrait.
  return cells.map(c => ({ ...c, x: c.x * .94 - 10, y: c.y * .94 + 30,
    z: c.z * .94, w: c.w * .94, h: c.h * .94, d: c.d * .94 }));
}

function keyboard(): Chip[] {
  const cells: Chip[] = [];
  const project = plane(590, 922, .41, -.66, 255);
  // A row and a column of neighbouring keycaps surround the exposed switch.
  // Each has a tiled crown, a recessed dark skirt and a common lower rail.
  const pitch = 31;
  const keyPitch = pitch * 4 + 11;
  for (let key = -4; key <= 4; key++) {
    const col = Math.max(key, 0), row = Math.max(-key, 0);
    const lift = [0, 9, 0, 14, 2][Math.abs(key)];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const u = col * keyPitch + (i + .5) * pitch;
        const v = row * keyPitch + (j + .5) * pitch;
        const edge = !i || !j || i === 3 || j === 3;
        cells.push({
          ...project(u, v, (edge ? 13 : 18) - lift),
          w: pitch - 1, h: 26, d: pitch - 1, ink: edge ? .29 : .12,
        });
        if (i && j) continue;
        cells.push({
          ...project(u, v, 40 - lift / 2),
          w: pitch - 1, h: 26 + lift, d: pitch - 1, ink: .56,
        });
      }
    }
  }
  for (let i = -19; i <= 19; i++) {
    cells.push({
      ...project((Math.max(i, 0) + .5) * 33, (Math.max(-i, 0) + .5) * 33, 67),
      w: 32, h: 26, d: 32, ink: .3,
    });
  }

  // Stepped lightning echoes the recessed symbol on the large key.
  for (const side of [-1, 1]) {
    const bolt = ["0111", "0110", "1100", "1111", "0011", "0010", "0100"];
    bolt.forEach((line, row) => {
      for (let i = 0; i < line.length; i++) {
        if (line[i] !== "1") continue;
        const x = (i - 1.5) * 24, y = (row - 3) * 24;
        cells.push({
          x: 500 + side * (420 + x - y * .24),
          y: (side < 0 ? 214 : 302) + y + x * .24,
          z: 85 + row * 5, w: 24, h: 24, d: 26,
          rz: .235 * side, ry: side * .2, rx: .18, ink: .78,
        });
      }
    });
  }
  return cells;
}

const playCrystals: Blueprint = id =>
  id === "penguin-todo" ? garden() : id === "baoda" ? keyboard() : [];

export default playCrystals;
