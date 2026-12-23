import * as THREE from "three";
import {
  crystalLighting, crystalOutput, crystalPaper, crystalRefraction,
  crystalStudio, crystalTransmission,
} from "../crystalGlass.ts";
import { createGlassKit, type Kit } from "./glassKit.ts";

const kinds = {
  clear: 0, smoke: 1, ink: 2, alloy: 3, iris: 4, pupil: 5,
  film: 6, etched: 7, shell: 8, pane: 9, optic: 10, rim: 11,
} as const;
export type CameraKind = keyof typeof kinds;
export interface CameraKit extends Omit<Kit, "add"> {
  add(geometry: THREE.BufferGeometry, kind: CameraKind, x?: number, y?: number, z?: number,
    parent?: THREE.Object3D): THREE.Mesh;
}

const varyings = /* glsl */ `
  varying vec3 vLocal, vEye, vNormal;
  varying vec2 vOptics, vLeaf;
`;

const vertexShader = /* glsl */ `
  attribute vec2 optics;
  ${varyings}
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.);
    vEye = eye.xyz;
    vLocal = position;
    vNormal = normalMatrix * normal;
    vOptics = optics;
    vLeaf = uv;
    gl_Position = projectionMatrix * eye;
  }
`;

const fragmentShader = /* glsl */ `
  uniform int uKind;
  uniform sampler2D uInside;
  uniform vec2 uSize;
  uniform mat4 projectionMatrix;
  uniform mat3 normalMatrix;
  ${varyings}

  ${crystalStudio}
  ${crystalPaper}
  vec4 transmit(vec2 uv, bool lid) {
    vec4 core = lid ? texture2D(uInside, uv) : vec4(0.);
    return vec4(core.rgb + paper * (1. - core.a), 1. - core.a);
  }

  // A finite patch on the studio's t = .07 diffuser. Its two reflections
  // move in opposite directions on the convex and concave optical surfaces.
  float diffuser(vec3 r, float focus) {
    vec3 delta = r - normalize(vec3(-.77, -.37, .54));
    float across = dot(delta, vec3(-.38, .9, .22));
    return exp(-focus * (dot(delta, delta) + 4. * across * across));
  }

  float fillLight(vec3 r) {
    vec3 delta = r - normalize(vec3(.19, -.10, .98));
    float across = dot(delta, vec3(.82, -.31, -.48));
    return exp(-18. * (dot(delta, delta) + 3. * across * across));
  }

  void main() {
    vec3 ray = normalize(vEye);
    vec3 n = normalize(vNormal);
    if (dot(n, ray) > 0.) n = -n;
    ${crystalRefraction}

    float slope = 1. - ndv;
    float edge = max(.56 * vOptics.x, .69 * smoothstep(.14, .9, slope));
    float facet = max(.86 * vOptics.x, smoothstep(.38, .98, slope));
    if (uKind == ${kinds.ink} || uKind == ${kinds.alloy}) {
      vec3 pigment = uKind == ${kinds.ink}
        ? vec3(.059, .066, .086) + env * (.061 + .12 * facet)
        : vec3(.67, .69, .72) + env * .31 + .08 * n.y;
      gl_FragColor = vec4(shoulder(pigment), 1.);
      return;
    }
    if (uKind == ${kinds.iris}) {
      // The leaves share one mesh, but each retains its own curled UVs.
      // Recover the sweep direction from the constant-radius tangent.
      vec3 tangent = dFdx(vEye) * dFdy(vLeaf.y) - dFdy(vEye) * dFdx(vLeaf.y);
      vec3 grain = tangent / max(length(tangent), 1.e-9);
      float sheen = dot(grain, normalize(vec3(-.77, -.37, .54) - ray));
      vec3 steel = vec3(.055, .074, .114) + vec3(.17, .19, .22) * exp(-10. * sheen * sheen);
      steel += (.055 + .16 * facet) * env + .07 * diffuser(r, 5.);
      steel *= .56 + .44 * smoothstep(.0, .38, vLeaf.x);
      steel += .14 * (1. - smoothstep(.0, .045, vLeaf.x));
      gl_FragColor = vec4(shoulder(steel), 1.);
      return;
    }
    if (uKind == ${kinds.pupil}) {
      vec3 back = normalize(normalMatrix * vec3(vLocal.xy * 1.36, 1.));
      vec3 echo = reflect(ray, back);
      vec3 deep = vec3(.014, .024, .052) + vec3(.034, .076, .13) * diffuser(echo, 4.);
      deep += vec3(.18, .29, .36) * diffuser(echo, 96.);
      deep += vec3(.09, .08, .17) * fillLight(echo);
      gl_FragColor = vec4(deep, 1.);
      return;
    }

    bool lid = uKind >= ${kinds.shell};
    bool optic = uKind == ${kinds.optic};
    bool rim = uKind == ${kinds.rim};
    // A thin front wall keeps the film transport and engravings in register.
    // The return and the objective have substantially longer optical paths.
    float unit = 1. / max(length(vNormal), .001);
    float path = clamp(.42 * vOptics.y, .04, .105) + facet * .21;
    if (rim) path = .18 + .31 * facet;
    if (optic) path = .44;
    path *= unit;
    vec2 uv = gl_FragCoord.xy / uSize;
    vec2 scale = .5 * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / -vEye.z;
    ${crystalTransmission}
    if (lid && (optic || rim || facet > .01)) {
      vec2 spread = clamp(shift * .069, -scale * .014, scale * .014);
      vec4 imageB = transmit(hit + spread, lid);
      glass = mix(glass, imageB.rgb, vec3(.04, .31, .78));
      clarity = min(clarity, imageB.a);
    }

    if (optic) {
      vec2 p = vLocal.xy / 1.04;
      vec3 rear = normalize(normalMatrix * vec3(-.61 * p, 1.));
      vec3 echo = reflect(ray, rear);
      // A coated objective suppresses the sharp studio flags. The aperture
      // remains the actual refracted image from the first pass.
      glass *= vec3(.83, .91, .98);
      glass += vec3(.009, .022, .049) + vec3(.056, .12, .18) * diffuser(r, 3.2);
      glass += vec3(.30, .50, .61) * diffuser(r, 26.);
      glass += vec3(.49, .49, .52) * diffuser(r, 155.);
      glass += vec3(.19, .12, .31) * diffuser(echo, 17.);
      glass += vec3(.22, .27, .34) * diffuser(echo, 93.);
      float fill = fillLight(r);
      glass += vec3(.21, .18, .33) * fill + vec3(.42, .47, .51) * pow(fill, 5.);
      glass += vec3(.08, .14, .19) * fillLight(echo);
      glass += (.026 + .27 * grazing) * env;
      glass = shoulder(glass);
      float passthrough = clarity * .86 * smoothstep(.33, .84, glass.g);
      ${crystalOutput}
      return;
    }

    ${crystalLighting}
    float pass = .955;
    if (uKind == ${kinds.smoke}) {
      float density = (.87 + .27 * slope + .15 * flag) * (1. - .51 * strip);
      glass *= exp(-vec3(1.29, 1.17, 1.03) * density);
      glass += env * (.061 + .18 * facet);
      pass = .28;
    } else if (uKind == ${kinds.etched}) {
      // A pale blue-grey between clear sheet glass and dense smoked glass.
      float density = (.32 + .31 * slope + .25 * flag) * (1. - .67 * strip);
      glass *= exp(-vec3(1.19, .94, .72) * density);
      glass += env * (.08 + .15 * facet);
      pass = .54;
    } else if (uKind == ${kinds.film}) {
      // Dense emulsion near the perforations, lighter across the frame.
      float margin = smoothstep(.68, .73, abs(vLocal.y));
      glass *= mix(vec3(.77,.82,.91), vec3(.34,.4,.51), margin);
      glass += .092 * env;
      pass = mix(.66, .28, margin);
    } else if (uKind == ${kinds.clear}) {
      glass *= vec3(.965, .979, .993);
      pass = .86;
    } else if (rim) {
      glass = mix(glass, env, .11 + .12 * edge);
      pass = .81;
    } else if (uKind == ${kinds.pane}) {
      glass *= vec3(.92, .963, .988);
      pass = .83;
    }
    if (uKind == ${kinds.shell} || uKind == ${kinds.clear}) {
      float polish = max(edge, facet);
      glass *= 1. - .38 * polish * (1. - smoothstep(.22, .74, env.g));
      glass += .43 * polish * smoothstep(.82, 1.39, env.g);
    }

    // Intersect the reflected ray with a softbox at finite distance so
    // even a planar cover catches only a portion of the light at a time.
    vec2 light = vEye.xy + 3.6 * r.xy;
    float sweep = dot(light, vec2(.51, -.86)) + 1.44;
    float aa = clamp(fwidth(sweep), .032, .28);
    float flare = .17 * band(sweep, .08, .8) + .19 * band(sweep - .46, .012, aa);
    flare *= (1. - .8 * facet) * (1. - .63 * smoothstep(.08, .27, aa));
    glass = shoulder(mix(glass, vec3(1.1, 1.11, 1.14), flare));
    float passthrough = clarity * pass * (1. - .87 * facet) * (1. - flare);
    if (uKind != ${kinds.smoke}) passthrough *= smoothstep(.24, .83, glass.g);
    ${crystalOutput}
    // The passes have separate depth buffers. Keep the projecting barrel
    // in front of the bore bevel and suppress a second image of solid marks
    // when the displaced ray crosses their silhouette.
    if (uKind == ${kinds.shell}) {
      vec4 direct = texture2D(uInside, uv);
      float solid = smoothstep(.92, 1., max(direct.a, 1. - clarity));
      gl_FragColor = mix(gl_FragColor, direct, solid);
    }
  }
`;

export function createCameraKit(inside: THREE.Texture, size: THREE.Vector2): CameraKit {
  const kit = createGlassKit(inside, size);
  const materials = new Map<CameraKind, THREE.ShaderMaterial>();

  function add(geometry: THREE.BufferGeometry, kind: CameraKind, x = 0, y = 0, z = 0,
    parent: THREE.Object3D = kit.root) {
    const outer = kinds[kind] >= kinds.shell;
    // Keep the shared geometry registry, bevel attributes and pass selection.
    const mesh = kit.add(geometry, outer ? "shell" : "glass", x, y, z, parent);
    let material = materials.get(kind);
    if (!material) {
      // Internal glass blends over the opaque mechanism. The second pass
      // already contains its background and must replace the pixel exactly.
      const blend = kind === "clear" || kind === "smoke" || kind === "film" || kind === "etched";
      material = new THREE.ShaderMaterial({
        uniforms: {
          uKind: { value: kinds[kind] },
          uInside: { value: outer ? inside : null },
          uSize: { value: size },
        },
        vertexShader,
        fragmentShader,
        transparent: blend,
        premultipliedAlpha: true,
        blending: blend ? THREE.NormalBlending : THREE.NoBlending,
        depthWrite: !blend,
        side: blend ? THREE.FrontSide : THREE.DoubleSide,
        toneMapped: false,
      });
      materials.set(kind, material);
    }
    mesh.material = material;
    return mesh;
  }

  function dispose() {
    kit.dispose();
    materials.forEach(material => material.dispose());
    materials.clear();
  }

  return { ...kit, add, dispose };
}
