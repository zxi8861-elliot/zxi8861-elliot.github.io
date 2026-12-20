import {
  BoxGeometry, BufferAttribute, BufferGeometry, ExtrudeGeometry, LatheGeometry, Mesh,
  Path, Shape, Vector2, type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The shell is 100 units across. Its front is +Z. Keep the profile and optical
// path of each part together, even when batching them into a single draw.
const BACK = 0, GLASS = 1, HUB = 2, SILVER = 3, WIND = 4, COVER = 5, INK = 6, SEAL = 7;
const FILM = 8, GUIDE = 9;
const sides = [-1, 1];

class Parts {
  geometries: BufferGeometry[] = [];

  add(geometry: BufferGeometry, finish: number, thickness = 0) {
    // Retain the shared vertices of turned parts when batching with extrusions.
    if (!geometry.index) {
      const count = geometry.attributes.position.count;
      const index = new Uint16Array(count);
      for (let i = 0; i < count; i++) index[i] = i;
      geometry.setIndex(new BufferAttribute(index, 1));
    }
    geometry.deleteAttribute("uv");
    const optics = new Float32Array(geometry.attributes.position.count * 2);
    for (let i = 0; i < optics.length; i += 2) {
      optics[i] = finish;
      optics[i + 1] = thickness;
    }
    geometry.setAttribute("optics", new BufferAttribute(optics, 2));
    this.geometries.push(geometry);
  }

  mesh(material: Material) {
    const geometry = mergeGeometries(this.geometries);
    this.geometries.length = 0;
    return new Mesh(geometry, material);
  }
}

function roundRect(w: number, h: number, r: number, x = 0, y = 0) {
  const shape = new Shape();
  const a = x - w / 2, b = x + w / 2, c = y - h / 2, d = y + h / 2;
  shape.moveTo(a + r, d);
  shape.lineTo(b - r, d);
  shape.quadraticCurveTo(b, d, b, d - r);
  shape.lineTo(b, c + r);
  shape.quadraticCurveTo(b, c, b - r, c);
  shape.lineTo(a + r, c);
  shape.quadraticCurveTo(a, c, a, c + r);
  shape.lineTo(a, d - r);
  shape.quadraticCurveTo(a, d, a + r, d);
  return shape;
}

function bore(x: number, y: number, r: number) {
  const path = new Path();
  path.absarc(x, y, r, 0, 2 * Math.PI);
  return path;
}

function cast(shape: Shape, z: number, depth: number, bevel: number, curves = 8) {
  return new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: bevel < .32 ? 2 : 3, bevelEnabled: bevel > 0, curveSegments: curves,
  }).translate(0, 0, z - depth / 2 + bevel);
}

// Turn a chamfered hollow cylinder on the spindle axis. A short flat before
// each bevel keeps a bright, narrow break between the polished facets.
function ring(inner: number, outer: number, z: number, height: number, bevel: number, segments = 72) {
  const h = height / 2, b = bevel, k = b * .28;
  const profile = [
    [outer - b, -h], [outer - k, -h + k], [outer, -h + b], [outer, h - b],
    [outer - k, h - k], [outer - b, h], [outer - b - k, h],
    [inner + b + k, h], [inner + b, h], [inner + k, h - k], [inner, h - b],
    [inner, -h + b], [inner + b, -h], [outer - b, -h],
  ].map(([x, y]) => new Vector2(x, y));
  const steps = Math.min(segments, Math.ceil(14 + outer * 6));
  return new LatheGeometry(profile, steps).rotateX(Math.PI / 2).translate(0, 0, z);
}

// The two slopes of the crown meet under the index marks. Keep the cuts
// planar so adjacent faces return different parts of the heading as it turns.
function cutHub(inner: number, outer: number, top: number, bevel: number) {
  const mid = (inner + outer) / 2, bottom = top - 6.2;
  const profile = [
    [outer - .3, bottom], [outer, bottom + .3], [outer, top - bevel - .2],
    [outer - .18, top - bevel], [mid + .14, top], [mid - .14, top],
    [inner + .18, top - bevel], [inner, top - bevel - .2],
    [inner, bottom + .3], [inner + .3, bottom], [outer - .3, bottom],
  ].map(([r, z]) => new Vector2(r, z));
  const hub = new LatheGeometry(profile, 24).rotateX(Math.PI / 2).toNonIndexed();
  hub.computeVertexNormals();
  return hub;
}

function deckHoles(shape: Shape, margin: number) {
  for (const s of sides) {
    shape.holes.push(bore(s * 23.6, -26.8, 2.45 + margin));
    shape.holes.push(roundRect(3.75 + 2 * margin, 5.2 + 2 * margin, 1 + margin, s * 12.1, -26.3));
  }
  shape.holes.push(roundRect(11.8 + 2 * margin, 4.35 + 2 * margin, .65 + margin, 0, -27.1));
}

function screw(parts: Parts, x: number, y: number, angle: number) {
  parts.add(ring(1.64, 2.42, 5.79, .74, .24, 36).translate(x, y, 0), GLASS, 6);
  parts.add(ring(1.35, 1.78, 5.94, .31, .09, 36).translate(x, y, 0), SEAL);
  parts.add(ring(.02, 1.49, 5.95, .62, .28, 40).translate(x, y, 0), SILVER);
  for (let i = 0; i < 2; i++) {
    parts.add(new BoxGeometry(1.7, .32, .04).rotateZ(angle + i * Math.PI / 2).translate(x, y, 6.27), INK);
  }
}

// A ring of milled recesses just outside the six drive teeth. The polished
// edge and inset follow the hub, rather than a texture on the static cover.
function indexArc(span: number, halfWidth: number) {
  const shape = new Shape();
  const start = -span / 2, end = span / 2, r = 8.58;
  shape.absarc(0, 0, r + halfWidth, start, end);
  shape.absarc(r * Math.cos(end), r * Math.sin(end), halfWidth, end, end + Math.PI);
  shape.absarc(0, 0, r - halfWidth, end, start, true);
  shape.absarc(r * Math.cos(start), r * Math.sin(start), halfWidth, start + Math.PI, start + Math.PI * 2);
  return shape;
}

function spindle(radius: number, material: Material) {
  const p = new Parts();
  // Wound film, edge foil, transparent flanges and the faceted drive bush.
  p.add(ring(12, radius, 0, 5.75, .45, 120), WIND, radius - 12);
  p.add(ring(radius - .25, radius + .03, 2.85, .32, .09, 120), SEAL);
  p.add(ring(radius + .08, radius + .84, 0, 6.7, .28, 120), GLASS, 8);
  p.add(cutHub(10.75, 12.65, 3.56, .38), HUB, 12);
  p.add(ring(10.5, 10.84, 3.41, .34, .09), SILVER);
  p.add(cutHub(6.55, 10.56, 3.3, .72), HUB, 15);
  p.add(ring(5.74, 7.15, .09, 7.52, .51, 96), GLASS, 9);
  p.add(ring(5.73, 6.12, 3.67, .37, .12), SILVER);
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI * i / 3;
    p.add(cast(roundRect(1.72, 2.15, .48, 0, 5.32), 0, 7.28, .36, 4).rotateZ(angle), HUB, 11);
    p.add(cast(roundRect(1.34, 1.66, .31, 0, 5.13), 3.67, .22, .09, 3).rotateZ(angle), SILVER);
    if (i % 2) {
      p.add(cast(indexArc(.62, .43), 3.39, .22, .09, 4).rotateZ(angle), SILVER);
      p.add(cast(indexArc(.62, .32), 3.51, .04, 0, 4).rotateZ(angle), SEAL);
    } else {
      for (let j = -1; j <= 1; j++) {
        p.add(new BoxGeometry(j === 0 ? 1.62 : 1, .22, .07)
          .translate(8.79, 0, 3.34).rotateZ(angle + .116 * j), SILVER);
      }
    }
  }
  return p.mesh(material);
}

export function buildCartridge(inside: Material, outside: Material) {
  const core = new Parts(), lid = new Parts();
  const back = roundRect(98.5, 62, 3.1);
  const front = roundRect(98.2, 61.7, 3);
  deckHoles(back, .68);
  deckHoles(front, .87);
  for (const s of sides) {
    back.holes.push(bore(s * 20.8, 2, 8.36));
    front.holes.push(bore(s * 20.8, 2, 8.56));
  }
  // Two halves of the perimeter wall, with a thin parting line.
  const wall = roundRect(99, 62.5, 3.3);
  wall.holes.push(roundRect(95.9, 59.4, 2.2));
  for (const s of sides) {
    core.add(cast(wall, s * 2.1, 4.19, .49), GLASS, 12);
  }
  const seam = roundRect(99.76, 63.26, 3.78);
  seam.holes.push(roundRect(98.4, 61.9, 3.15));
  core.add(cast(seam, 0, .18, .05), SILVER);

  // Lower edge ports. Expose the narrow film running behind the guides
  // and the pressure pad, even when looking up from beneath the shell.
  for (const x of [-27, -15.6, 0, 15.6, 27]) {
    const width = x === 0 ? 13.2 : 8.4;
    const socket = roundRect(width + .8, 7.8, .95);
    socket.holes.push(roundRect(width, 6.7, .64));
    core.add(cast(socket, 0, .56, .16, 4).rotateX(Math.PI / 2).translate(x, -31.73, 0), SILVER);
    core.add(cast(roundRect(width, 6.74, .64), 0, .12, 0, 4)
      .rotateX(Math.PI / 2).translate(x, -31.8, 0), FILM);
    core.add(new BoxGeometry(width - .72, .09, .47).translate(x, -31.91, -1.7), SILVER);
  }
  core.add(new BoxGeometry(6.5, .16, 3.1).translate(0, -31.9, .63), SEAL);
  // Reinforcement and guide rails inside the case.
  const window = roundRect(90.2, 42.8, 4.8, 0, 2.1);
  window.holes.push(roundRect(89.7, 42.3, 4.55, 0, 2.1));
  core.add(cast(window, -2.6, 1.4, .21), GLASS, 6);
  for (const s of sides) {
    for (const t of sides) {
      const x = s * 45.28, y = t * 27.12;
      core.add(ring(1.1, 3.1, 0, 8.05, .65, 40).translate(x, y, 0), GLASS, 11);
      screw(lid, x, y, s * .5 + t * .86);
    }
    for (const dx of [11.2, 32]) {
      core.add(cast(roundRect(.38, 5.46, .18, s * dx, 26.88), 0, 7.6, .13, 3), GLASS, 6);
    }
    core.add(cast(roundRect(10, 1.2, .55, s * 36.9, 29.3), 0, 7, .19), GLASS, 8);
    for (let i = 0; i < 7; i++) {
      core.add(new BoxGeometry(.64, .39, 7.72).translate(s * 48.95, i * 1.13 - 3.4, 0), SILVER);
    }

    // The film feeds from the outside tangent of each roll to a lower idler.
    const x = s * 39.45, y = -23.24;
    core.add(ring(.3, 3.12, 0, 7.78, .59, 48).translate(x, y, 0), GLASS, 7);
    core.add(ring(.12, 1.81, 3.8, .32, .14, 36).translate(x, y, 0), SILVER);
    core.add(ring(.16, .64, 3.97, .13, .054, 22).translate(x, y, 0), INK);
    core.add(ring(2.86, 3.19, 3.67, .46, .13, 40).translate(x, y, 0), SEAL);
    const a = s < 0 ? .129 : .225;
    core.add(new BoxGeometry(.38, 24.2, 5.6).rotateZ(s * a)
      .translate(x + s * (3.18 - Math.sin(a) * 12.1), y + 11.56, 0), FILM);
    core.add(new BoxGeometry(9.1, .32, 5.5).rotateZ(s * .36).translate(s * 35.28, -27.84, 0), FILM);
    core.add(new BoxGeometry(30.96, .33, 5.5).translate(s * 15.47, -29.43, 0), FILM);
    for (const tx of [9, 16.4, 28.65]) {
      core.add(cast(roundRect(.5, 7.6, .2, s * tx, -25.3), 0, 7.5, .16, 3), GLASS, 11);
    }
  }

  const apron = new Shape();
  apron.moveTo(-33.97, -31);
  apron.lineTo(-30.35, -20.46);
  apron.quadraticCurveTo(-30, -19.24, -28.8, -19.24);
  apron.lineTo(28.8, -19.24);
  apron.quadraticCurveTo(30, -19.24, 30.35, -20.46);
  apron.lineTo(33.97, -31);
  apron.closePath();
  deckHoles(apron, .64);
  lid.add(cast(apron, 6.45, 1.34, .63, 10), COVER, 9);
  for (const s of sides) {
    lid.add(ring(2.45, 3.35, 6.97, .67, .29, 48).translate(s * 23.6, -26.8, 0), GUIDE);
    const slot = roundRect(5.31, 6.78, 1.71, s * 12.1, -26.3);
    slot.holes.push(roundRect(4.25, 5.7, 1.25, s * 12.1, -26.3));
    lid.add(cast(slot, 7.08, .42, .16, 5), GUIDE);
  }
  const pad = roundRect(13.2, 5.78, 1.2, 0, -27.1);
  pad.holes.push(roundRect(12.2, 4.75, .95, 0, -27.1));
  lid.add(cast(pad, 7.08, .42, .16, 4), GUIDE);
  screw(lid, 0, -14.28, .44);

  // Fine calibration marks, printed on the plane of the cover.
  for (let i = -7; i <= 7; i++) {
    const h = i % 5 === 0 ? 1.55 : .78;
    lid.add(new BoxGeometry(.135, h, .025).translate(i * 1.18, -21.9 + h / 2, 7.13), INK);
  }
  const reels = [spindle(18.52, inside), spindle(16.12, inside)];
  reels.forEach((reel, i) => reel.position.set(sides[i] * 20.8, 2, 0));
  // Draw each large plate behind its details. The depth test can skip
  // refraction on the rear wall where it is hidden by the two spools.
  core.add(cast(back, -4.9, 1.8, .72, 16), BACK, 9);
  lid.add(cast(front, 4.95, 1.9, .88, 16), COVER, 3.6);
  const body = core.mesh(inside);
  body.renderOrder = 1;
  return { body, cover: lid.mesh(outside), reels };
}
