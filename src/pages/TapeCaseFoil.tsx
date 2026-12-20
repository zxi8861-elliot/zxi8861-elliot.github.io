// The grain and the embossed grooves stay attached to the sheet. Only the
// reflected strip of light moves. Sample it once per angle and finish so
// scrolling never has to rerun the noise or spectral calculations.
const angles = 1024;
const finishes = 32;
const grooves = 8;
const lobe = (x: number) => 1 / (1 + x * x);
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function makeStrip() {
  const colors = new Uint8ClampedArray(angles * finishes * grooves * 4);
  for (let i = 0; i < angles; i++) {
    const a = i / angles - .5;
    const key = lobe((a + .015) * 14);
    const flag = lobe((a - .073) * 19);
    const fill = lobe((a + .29) * 9);
    const light = 93 * key - 133 * flag + 24 * fill - 29 * lobe((a + .16) * 17);
    const cool = lobe((a - .137) * 12);
    const warm = lobe((a + .115) * 13);
    // Narrow diffraction orders, separated by a much wider neutral silver.
    const beam = lobe((a + .114) * 21) + .64 * lobe((a - .142) * 28);
    const hue = a * 37 + 1.25;
    const red = Math.cos(hue);
    const green = Math.cos(hue - 2.094);
    const blue = Math.cos(hue + 2.094);
    for (let f = 0; f < finishes; f++) {
      const strength = f / (finishes - 1);
      const silver = 224 + strength * (light - 23);
      for (let g = 0; g < grooves; g++) {
        const laser = beam * g / (grooves - 1);
        const p = ((f * grooves + g) * angles + i) * 4;
        colors[p] = silver + 14 * warm - 13 * cool + laser * (red * 106 + 7);
        colors[p + 1] = silver + 1 + 6 * cool + laser * (green * 88 + 7);
        colors[p + 2] = silver + 14 - 25 * warm + 11 * cool + laser * (blue * 102 + 3);
        colors[p + 3] = 255;
      }
    }
  }
  return new Uint32Array(colors.buffer);
}

let strip: Uint32Array | undefined;

// Repeatable relief at three scales, including fine directional roll marks.
function randomSequence(seed: number) {
  let state = Math.imul(seed + 3, 0x615b2a31);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state / 2147483648;
  };
}

function surface(seed: number) {
  const random = randomSequence(seed);
  const field = Float32Array.from({ length: 128 * 128 }, random);
  function sample(x: number, y: number) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = x - ix;
    const v = y - iy;
    const a = (iy & 127) << 7;
    const b = ((iy + 1) & 127) << 7;
    const i = ix & 127;
    const j = (ix + 1) & 127;
    return (field[a + i] * (1 - u) + field[a + j] * u) * (1 - v)
      + (field[b + i] * (1 - u) + field[b + j] * u) * v;
  }
  return { sample, random };
}

// When a sheet approaches the viewport, prepare a few scanlines per frame.
// A direct jump into a visible card always finishes it before the first paint.
function* emboss(map: Uint32Array, width: number, height: number, sill: number, index: number) {
  const { sample, random } = surface(index);
  const side = index % 2 ? -1 : 1;
  const reverse = index % 4 === 1 || index % 4 === 2;
  const bend = (reverse ? -1 : 1) * (1.35 + .46 * random());
  const centre = (reverse ? .29 : .75) + .15 * random();
  const axis = .48 + .18 * random();
  for (let y = 0; y < height; y++) {
    if (y && y % 80 === 0) yield;
    const t = y / width;
    const arc = (t - axis) ** 2 * bend - centre + .026 * Math.sin(13 * t + index);
    const distanceY = (t - sill + .18) ** 2;
    const lip = lobe((t - sill) * 19);
    const rim = Math.max(lip, lobe(t * 18), lobe((height - y) / width * 22));
    for (let x = 0; x < width; x++) {
      const u = side === 1 ? x / width : 1 - x / width;
      const edge = Math.min(u, 1 - u);
      if (t > .10 && t < sill - .05 && edge > .10) continue; // behind the image
      const polish = Math.max(rim, lobe(edge * 13));
      const fold = sample(u * 5, t * 5);
      const relief = .56 * sample(x * .33, y * .39) + .38 * random() + .21 * sample(x * .046, y * .85);
      const slope = .024 * fold + .009 * sample(u * 26, t * 27) + relief * (.023 + .027 * polish);
      const ray = u + arc + slope + .055 * lip;
      // The die is a set of concentric tracks. Preserve lighter, quieter
      // silver behind the printed copy, with more relief along the aperture.
      const radius = Math.sqrt((u - .23) ** 2 + distanceY);
      const groove = .5 + .5 * Math.cos(610 * radius);
      const stamp = clamp(.18 + .95 * polish + .31 * fold) * (.22 + .78 * groove);
      const strength = clamp(.35 + .57 * polish + .15 * fold + .25 * relief);
      const row = Math.round(strength * (finishes - 1)) * grooves + Math.round(stamp * (grooves - 1));
      map[y * width + x] = row * angles + (Math.round((.5 + ray * .78) * angles) & (angles - 1));
    }
  }
}

function expose(pixels: Uint32Array, map: Uint32Array, width: number, tilt: number, pitch: number) {
  const studio = strip ??= makeStrip();
  const mask = angles - 1;
  for (let start = 0; start < pixels.length; start += width) {
    const shift = Math.round(angles * (tilt + pitch * (start / pixels.length - .43)));
    for (let i = start; i < start + width; i++) {
      const code = map[i];
      pixels[i] = studio[(code & ~mask) | ((code + shift) & mask)];
    }
  }
}

export function createFoil(canvas: HTMLCanvasElement, index: number) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const aperture = canvas.parentElement?.querySelector<HTMLElement>(".tw-window");
  const size = canvas.clientWidth;
  if (!ctx || !aperture || !size || !canvas.clientHeight) return;
  const width = Math.min(720, Math.round(size * Math.max(1.25, window.devicePixelRatio)));
  const height = Math.round(width * canvas.clientHeight / size);
  const sill = (aperture.offsetTop + aperture.offsetHeight) / size;
  const map = new Uint32Array(width * height);
  const batches = emboss(map, width, height, sill, index);
  const frame = ctx.createImageData(width, height);
  const pixels = new Uint32Array(frame.data.buffer);
  let ready = false;
  const side = index % 2 ? -1 : 1;
  const random = randomSequence(index + 13);
  const flakes = Array.from({ length: 120 }, () => ({
    x: (.5 + .5 * random()) * width, y: (.5 + .5 * random()) * height, angle: random(),
  }));

  return (x: number, y: number, phase: number, visible: boolean) => {
    if (!ready) {
      while (!batches.next().done) {
        if (!visible) return false;
      }
      canvas.width = width;
      canvas.height = height;
      ready = true;
    }
    const tilt = -x * .205 * side + y * .061 + phase * .106;
    const pitch = .32 * y + phase * .18;
    expose(pixels, map, width, tilt, pitch);
    ctx.putImageData(frame, 0, 0);
    // A few tiny specular facets light up in sequence, independent of the ink.
    ctx.fillStyle = "#fff";
    for (const flake of flakes) {
      const intensity = 1 - Math.abs(flake.angle - tilt * 1.8 - pitch * .5) * 12;
      if (intensity <= 0) continue;
      const r = width * (.002 + .009 * intensity ** 3);
      const line = width * .0025;
      ctx.globalAlpha = intensity;
      ctx.fillRect(flake.x - line, flake.y - line, line * 2, line * 2);
      ctx.fillRect(flake.x - r, flake.y - line / 2, r * 2, line);
      ctx.fillRect(flake.x - line / 2, flake.y - r, line, r * 2);
    }
    ctx.globalAlpha = 1;
    return true;
  };
}
