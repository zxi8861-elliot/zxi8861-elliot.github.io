import type { Blueprint, Chip } from "./crystalTypes";

// The open corridor between the two banks of fire keeps the target visible.
function barrage() {
  const chips: Chip[] = [];
  for (const side of [-1, 1]) {
    for (const [dx, dy, start, rows] of [
      [292, 425, .32, 3], [419, 291, .47, 2], [453, 101, .5, 1],
      [424, -103, .52, 2], [347, -279, .51, 1], [181, -328, .64, 1],
    ]) {
      const length = Math.hypot(dx, dy);
      const count = Math.round(length * (1 - start) / 32);
      const step = (1 - start) / count;
      for (let row = 0; row < rows; row++) {
        const offset = row - (rows - 1) / 2;
        for (let i = 0; i < count - Math.abs(offset); i++) {
          const u = start + step * (i + .5);
          const pitch = 13 + 23 * u;
          chips.push({
            x: 500 + side * (dx * u - dy / length * offset * pitch),
            y: 405 + dy * u + dx / length * offset * pitch,
            z: u * 230 - 90 + row * 7, w: length * step - 1, h: pitch - 1, d: pitch,
            rz: Math.atan2(dy, dx * side), rx: side * (.13 + .22 * u), ry: -.13 * side,
            ink: row === 1 ? .64 : .19 + .22 * u, alpha: .55 + .45 * u,
          });
        }
      }
    }
  }
  return chips;
}

// A banked road sampled in screen space. Both the lamp trails and the
// crystal kerbs use this curve, including when WebGL is unavailable.
export function trackPoint(u: number, lane: number) {
  const half = 68 + 178 * u;
  return {
    x: 552 + 145 * Math.sin(6.8 * u + .2) + 90 * u ** 4 + lane * half,
    y: 321 + 583 * u - lane * 21 * Math.sin(6.8 * u),
  };
}

function circuit() {
  const chips: Chip[] = [];
  for (let row = 0; row < 24; row++) {
    const u = (row + .5) / 24;
    const n = 6 + 2 * Math.round(5 * u);
    for (let i = 0; i < n; i++) {
      const lane = (2 * i + 1) / n - 1;
      const { x, y } = trackPoint(u, lane);
      // Reserve the cockpit and rear bumper, with road visible on both sides.
      const halfCar = y < 421 ? 85 : y < 505 ? 132 : 188;
      if (Math.abs(x - 500) < halfCar && y > 342 && y < 715) continue;
      if (u < .23 && Math.abs(lane) < .54) continue;
      const edge = i === 0 || i === n - 1;
      chips.push({
        x, y, z: 390 * u - 175 + (edge ? 18 : 0) + lane * 24,
        w: (136 + 356 * u) / n - 1, h: edge ? 26 : 23, d: edge ? 42 : 30,
        rx: .32, ry: .15 * lane, rz: -21 * Math.sin(6.8 * u) / (68 + 178 * u),
        ink: edge ? (row % 4 < 2 ? .76 : .12) : .21 + .16 * Math.cos(lane * 5),
        alpha: edge ? 1 : .72,
      });
    }
  }
  return chips;
}

// Match the room's projected axes (1,.44) and (-1,.44) exactly.
function architecture() {
  const chips: Chip[] = [];
  const rx = Math.asin(.44);
  const unit = 414 / 16;
  function brick(i: number, j: number, level: number) {
    const u = (i + .5) * unit, v = (j + .5) * unit;
    const h = (level + .5) * 35;
    chips.push({
      x: 505 + u - v, y: 410 + (u + v) * .44 - h,
      z: (u + v - 414) * .71 + h * .35,
      w: 35.6, h: 38, d: 35.6, rx, ry: -Math.PI / 4,
      ink: level < 0 ? .26 + .12 * (i % 2) : .14 + .035 * level,
      alpha: level < 0 || level === 8 ? .93 : .72,
    });
  }
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 16; j++) {
      if (i >= 13 || j >= 13) brick(i, j, -1);
    }
    for (let layer = 0; layer < 9; layer++) {
      if (i < 8 || layer === 8 || i === 15) brick(0, i, layer);
      if (i && (i < 3 || i >= 14 || layer === 8)) brick(i, 0, layer);
    }
  }
  return chips;
}

export function spectrum(i: number) {
  const u = i / 32;
  const crest = Math.sin(Math.PI * u);
  const strength = .5 + .5 * Math.cos(31 * u - 2);
  const radius = Math.round(crest * (1.5 + 4 * strength));
  return { x: 52 + i * 28, y: 467 + 56 * Math.sin(7 * u + .6), radius, u };
}

function frequencies() {
  const chips: Chip[] = [];
  for (let i = 0; i <= 32; i++) {
    const { x, y, radius, u } = spectrum(i);
    for (let j = -radius; j <= radius; j++) {
      const curve = Math.cos(u * 7 + j * .18);
      chips.push({
        x, y: y + 26 * j, z: curve * 122 + j * 8,
        w: 27, h: 25, d: 33 + radius * 3, rx: .19 * curve, ry: .24 * Math.sin(7 * u),
        ink: .17 + .55 * (1 - Math.abs(j) / (radius + 1)), alpha: .94 - .055 * Math.abs(j),
      });
    }
  }
  return chips;
}

export function latticePoint(i: number, step = 199, angle = .56, tilt = .47) {
  const a = i % 3 - 1, b = Math.floor(i / 3) % 3 - 1, d = Math.floor(i / 9) - 1;
  const depth = a * Math.sin(angle) + d * Math.cos(angle);
  return {
    i, px: 506 + (a * Math.cos(angle) - d * Math.sin(angle)) * step,
    py: 465 + (b * Math.cos(tilt) + depth * Math.sin(tilt)) * step,
    z: depth * Math.cos(tilt) - b * Math.sin(tilt),
  };
}

function branches() {
  const chips: Chip[] = [];
  for (let i = 0; i < 27; i++) {
    const a = latticePoint(i);
    for (const span of [1, 3, 9]) {
      if (Math.floor(i / span) % 3 === 2) continue;
      const b = latticePoint(i + span);
      const dx = b.px - a.px, dy = b.py - a.py;
      const hot = i === 13 || i + span === 13;
      const start = i === 13 ? 55 : 27;
      const run = Math.hypot(dx, dy) - start - (i + span === 13 ? 55 : 27);
      const n = Math.max(2, Math.round(run / 28));
      for (let j = 0; j < n; j++) {
        const u = (start + (j + .5) * run / n) / Math.hypot(dx, dy);
        chips.push({
          x: a.px + dx * u, y: a.py + dy * u, z: (a.z + (b.z - a.z) * u) * 145,
          w: run / n - 1, h: hot ? 35 : 23, d: hot ? 38 : 26,
          rz: Math.atan2(dy, dx), rx: .32, ry: -.22 * (b.z - a.z),
          ink: hot ? .63 : .29, alpha: .88,
        });
      }
    }
  }
  return chips;
}

const otherCrystals: Blueprint = id => {
  switch (id) {
    case "mainline-rush": return barrage();
    case "furry-miles": return circuit();
    case "home-anywhere": return architecture();
    case "lingua-float": return frequencies();
    case "muldo": return branches();
    default: return [];
  }
};

export default otherCrystals;
