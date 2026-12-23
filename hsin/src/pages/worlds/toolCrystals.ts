import type { Blueprint, Chip } from "./crystalTypes";

const { sin, cos, PI } = Math;

// Project the fixed bezel through the same perspective as .tw-snap.
// The selection and magnifier slide freely inside it.
function snap() {
  const chips: Chip[] = [];
  const roll = -PI / 30;
  const yaw = -PI / 15;
  const cols = 30, rows = 22;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const dx = Math.min(i, cols - 1 - i);
      const dy = Math.min(j, rows - 1 - j);
      const corner = Math.min(dx, dy) < 2 && Math.max(dx, dy) < 7;
      if (!corner && dx && dy) continue;
      const u = (i - 14.5) * 31;
      const v = (j - 10.5) * 30;
      const x = u * cos(roll) - v * sin(roll);
      const y = u * sin(roll) + v * cos(roll);
      const z = -x * sin(yaw) * .94;
      const scale = .94 / (1 - z / 1600);
      chips.push({
        x: 500 + x * cos(yaw) * scale, y: 500 + y * scale,
        z: z + (corner ? 20 : 0),
        w: 31 * scale / (1 - z / 1600) - 1, h: 30 * scale - 1,
        d: corner ? 38 : 23, rz: roll - y * sin(yaw) / 1600,
        ry: yaw, rx: j < rows / 2 ? -.13 : .13,
        ink: corner ? .58 : .16, alpha: corner ? .98 : .82,
      });
    }
  }
  return chips;
}

// Two offset sheets sharing a cut-out corner. Only the exposed L of the
// rear sheet is built, leaving a clear window through the front sheet.
function paste() {
  const chips: Chip[] = [];
  const roll = -PI / 16;
  for (let j = 0; j < 16; j++) {
    for (let i = 0; i < 14; i++) {
      const back = i < 3 || j < 3;
      const col = back ? i : i - 3;
      const row = back ? j : j - 3;
      if (col > 10 || row > 12) continue;
      const rim = col < 2 || col > 8 || row < 2 || row > 10;
      const line = !back && col >= 3 && col <= (row === 8 ? 5 : 7)
        && (row === 4 || row === 6 || row === 8);
      if (!rim && !line) continue;
      const u = (i - 6.5) * 24;
      const v = (j - 7.5) * 24;
      chips.push({
        x: 752 + u * cos(roll) - v * sin(roll),
        y: 693 + u * sin(roll) + v * cos(roll),
        z: (back ? -28 : line ? 66 : 42) + u * .21 + v * .1,
        w: 23, h: 23, d: line ? 20 : 32,
        rz: roll, ry: -.21, rx: -.1,
        ink: line ? .8 : back ? .24 : .51, alpha: back ? .82 : 1,
      });
    }
  }
  return chips;
}

const toolCrystals: Blueprint = id => {
  switch (id) {
    case "isnap": return snap();
    case "ipaste": return paste();
    default: return [];
  }
};

export default toolCrystals;
