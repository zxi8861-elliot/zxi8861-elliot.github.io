import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  crystalLighting, crystalOutput, crystalPaper, crystalRefraction,
  crystalStudio, crystalTransmission, crystalVertex,
} from "../crystalGlass.ts";

const kinds = { glass: 0, edge: 1, ink: 2, frost: 3, shell: 4, lens: 5 } as const;
export type Kind = keyof typeof kinds;

export interface Kit {
  root: THREE.Group;
  add(geometry: THREE.BufferGeometry, kind: Kind, x?: number, y?: number, z?: number,
    parent?: THREE.Object3D): THREE.Mesh;
  box(w: number, h: number, d: number, r: number): THREE.BufferGeometry;
  plate(w: number, h: number, d: number, r: number, bevel?: number): THREE.BufferGeometry;
  dispose(): void;
}

const fragmentShader = /* glsl */ `
  uniform int uKind;
  uniform sampler2D uInside;
  uniform vec2 uSize;
  uniform mat4 projectionMatrix;
  varying vec3 vEye, vNormal;
  varying vec2 vOptics;

  ${crystalStudio}

  ${crystalPaper}
  vec4 transmit(vec2 uv, bool lid) {
    vec4 core = lid ? texture2D(uInside, uv) : vec4(0.);
    return vec4(core.rgb + paper * (1. - core.a), 1. - core.a);
  }

  void main() {
    bool lid = uKind == ${kinds.shell} || uKind == ${kinds.lens};
    bool lens = uKind == ${kinds.lens};
    vec3 n = normalize(vNormal);
    vec3 ray = normalize(vEye);
    if (dot(ray, n) > 0.) n = -n;
    ${crystalRefraction}

    // Use the view angle on arbitrary curved surfaces. Only moulded edges
    // get an extra facet, so rotating a sphere never reveals local axes.
    float slope = 1. - ndv;
    float bevel = vOptics.x * .83;
    float edge = max(.68 * smoothstep(.16, .88, slope), .58 * bevel);
    float facet = max(edge, max(bevel, smoothstep(.56, .96, slope)));
    if (uKind == ${kinds.ink}) {
      vec3 pigment = vec3(.066, .093, .155) + env * (.095 + .27 * facet);
      gl_FragColor = vec4(shoulder(pigment), 1.);
      return;
    }

    // The inverse-transpose normal carries the reciprocal normal scale.
    // Bound the optical path on large domes to keep fine mechanisms legible.
    float depth = vOptics.y / max(length(vNormal), .001);
    float path = lens ? clamp(depth * .72, .12, .76) : clamp(depth * .46, .045, .34);
    path *= 1. + .63 * facet;
    vec2 uv = gl_FragCoord.xy / uSize;
    vec2 scale = .5 * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / -vEye.z;
    ${crystalTransmission}
    if (lid && facet > .015) {
      // The shorter wavelengths bend a little further on a polished cut.
      vec3 blue = refract(ray, n, .643);
      vec2 delta = blue.xy / max(.28, -blue.z) - bent.xy / max(.28, -bent.z);
      vec2 spread = scale * clamp(delta * (path + .13 * facet), -.03, .03);
      vec4 second = transmit(hit + spread, true);
      glass = mix(glass, second.rgb, vec3(.02, .36, .91));
      clarity = min(clarity, second.a);
    }
    ${crystalLighting}

    // Tint the transmitted light, preserving the studio reflections. The
    // effective path grows on oblique faces and shortens under strip lights.
    float density = (.84 + .52 * slope + .27 * flag) * (1. - .59 * strip);
    float pass = lens ? .92 : .975;
    if (uKind == ${kinds.glass}) {
      glass *= exp(-vec3(.045, .026, .009) * density);
      pass = .90;
    } else if (uKind == ${kinds.edge}) {
      glass *= exp(-vec3(.39, .285, .17) * density);
      pass = .57;
    } else if (uKind == ${kinds.frost}) {
      glass *= exp(-vec3(.137, .086, .042) * density);
      pass = .72;
    }

    // Narrow dark returns border the moving softboxes on polished cuts.
    float across = dot(r, vec3(.82, -.31, -.48)) + .033 * vEye.x;
    float along = dot(r, vec3(-.38, .9, .22)) + .045 * vEye.y;
    float dark = band(across + .48, .065, .052) + band(along - .76, .045, .051);
    float shine = band(across + .29, .014, .035) + band(along + .68, .02, .035);
    // Finite softboxes give even parallel faces a travelling reflection.
    // Feather their narrow lips by the projected pixel width on small curves.
    vec2 light = vEye.xy + 3.6 * r.xy;
    float sweep = dot(light, vec2(.51, -.86));
    float crossLight = dot(light, vec2(.91, .41));
    float aa = clamp(fwidth(sweep), .035, .23);
    float soft = band(sweep + 2.65, .19, .92) + band(sweep - 2.18, .09, .62);
    float lip = band(sweep + 2.12, .026, aa) + band(sweep - 2.56, .014, aa);
    float shade = max(band(sweep + 1.89, .042, aa + .13),
                      .53 * band(crossLight - 2.4, .064, .26));
    float flare = .23 * soft + .19 * lip + .19 * band(along - .24, .045, .14);
    float reflection = .48 * facet * min(dark, 1.) + (.075 + .15 * facet) * shade;
    glass = mix(glass, vec3(.055, .088, .16), reflection);
    glass += .52 * facet * min(shine, 1.);
    // A curved surface sweeps through more of the studio per pixel.
    flare *= (1. - .65 * facet) * (lid ? .76 : 1.) * (1. - .4 * smoothstep(.07, .21, aa));
    glass = mix(glass, vec3(1.13, 1.14, 1.16), flare);
    glass = shoulder(glass);
    float passthrough = clarity * pass * (1. - .83 * facet) * (1. - flare) * (1. - reflection);
    passthrough *= smoothstep(.26, .82, glass.g);
    ${crystalOutput}
  }
`;

// The optical attributes describe the shape, never the material. One geometry
// can therefore be used by both passes and by differently scaled instances.
function prepare(geometry: THREE.BufferGeometry) {
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  const depth = Math.min(size.x, size.y, size.z);
  const normals = geometry.getAttribute("normal");
  const optics = new THREE.BufferAttribute(new Float32Array(normals.count * 2), 2);
  const box = geometry instanceof RoundedBoxGeometry;
  // The first cap normal follows any rotations baked into the extrusion.
  const axis = geometry instanceof THREE.ExtrudeGeometry
    ? new THREE.Vector3().fromBufferAttribute(normals, 0) : null;
  const normal = new THREE.Vector3();
  for (let i = 0; i < normals.count; i++) {
    let bevel = 0;
    if (box) {
      const flat = Math.max(Math.abs(normals.getX(i)), Math.abs(normals.getY(i)), Math.abs(normals.getZ(i)));
      bevel = THREE.MathUtils.smoothstep(1 - flat, .003, .18);
    } else if (axis) {
      const z = Math.abs(normal.fromBufferAttribute(normals, i).dot(axis));
      bevel = THREE.MathUtils.smoothstep(1 - z, .003, .18) * (.48 + .52 * THREE.MathUtils.smoothstep(z, 0, .42));
    }
    optics.setXY(i, bevel, depth);
  }
  geometry.setAttribute("optics", optics);
}

export function createGlassKit(inside: THREE.Texture, size: THREE.Vector2): Kit {
  const root = new THREE.Group();
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Map<Kind, THREE.ShaderMaterial>();

  function own(geometry: THREE.BufferGeometry) {
    geometries.add(geometry);
    return geometry;
  }

  function add(geometry: THREE.BufferGeometry, kind: Kind, x = 0, y = 0, z = 0,
    parent: THREE.Object3D = root) {
    own(geometry);
    if (!geometry.hasAttribute("optics")) prepare(geometry);
    const outer = kind === "shell" || kind === "lens";
    let material = materials.get(kind);
    if (!material) {
      material = new THREE.ShaderMaterial({
        uniforms: {
          uKind: { value: kinds[kind] },
          uInside: { value: outer ? inside : null },
          uSize: { value: size },
        },
        vertexShader: crystalVertex,
        fragmentShader,
        blending: THREE.NoBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      materials.set(kind, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.layers.set(outer ? 1 : 0);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function box(w: number, h: number, d: number, r: number) {
    const radius = Math.min(r, w / 2, h / 2, d / 2);
    return own(radius > 0 ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d));
  }

  function plate(w: number, h: number, d: number, r: number, bevel = Math.min(.055, d * .27)) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    const lip = Math.max(0, Math.min(bevel, d * .49, radius * .95));
    const x = w / 2 - radius, y = h / 2 - radius;
    const arc = radius - lip;
    const shape = new THREE.Shape();
    if (arc > 0) {
      const q = Math.PI / 2;
      shape.absarc(x, y, arc, 0, q, false);
      shape.absarc(-x, y, arc, q, 2 * q, false);
      shape.absarc(-x, -y, arc, 2 * q, 3 * q, false);
      shape.absarc(x, -y, arc, 3 * q, 4 * q, false);
    } else {
      shape.moveTo(x, y);
      shape.lineTo(-x, y);
      shape.lineTo(-x, -y);
      shape.lineTo(x, -y);
    }
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: d - 2 * lip, bevelEnabled: lip > 0, bevelThickness: lip,
      bevelSize: lip, bevelSegments: 4, curveSegments: 8,
    });
    return own(geometry.translate(0, 0, lip - d / 2));
  }

  function dispose() {
    root.clear();
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    geometries.clear();
    materials.clear();
  }

  return { root, add, box, plate, dispose };
}
