import * as THREE from "three";
import {
  crystalLighting, crystalOutput, crystalPaper, crystalRefraction, crystalRim,
  crystalStudio, crystalTransmission, crystalVertex,
} from "../crystalGlass.ts";

const fragmentShader = /* glsl */ `
  uniform sampler2D uInside;
  uniform vec2 uSize;
  uniform mat3 normalMatrix;
  uniform mat4 projectionMatrix;
  varying vec3 vLocal, vEye, vNormal;
  varying vec2 vOptics;
  varying float vSlope;

  ${crystalStudio}

  ${crystalRim}

  vec3 boardRim(vec2 p) {
    return rimAt(p - vec2(.2575, 0.), vec2(2.9425, 3.7), .21);
  }

  ${crystalPaper}
  vec4 transmit(vec2 uv, bool lid) {
    vec4 core = lid ? texture2D(uInside, uv) : vec4(0.);
    return vec4(core.rgb + paper * (1. - core.a), 1. - core.a);
  }

  void main() {
    float part = floor(vOptics.x + .5);
    bool lid = part == 1. || part == 2.;
    bool board = part < 2.;
    vec3 ray = normalize(vEye);
    vec3 n = normalize(vNormal);
    if (dot(n, ray) > 0.) n = -n;
    vec2 uv = gl_FragCoord.xy / uSize;
    float path = vOptics.y;
    float slope = clamp(vSlope, 0., 1.);
    float edge = smoothstep(.01, .72, slope);
    float facet = edge;
    float frame = 0.;
    float horizontal = 0.;
    float pass = .985;
    float hinge = vLocal.x + 2.487;
    float channel = band(hinge, .009, .046) * (1. - smoothstep(3.53, 3.61, abs(vLocal.y)));

    // Roll the last fraction of the board towards the polished bevel.
    if (board) {
      vec3 rim = boardRim(vLocal.xy);
      frame = abs(rim.z);
      horizontal = abs(rim.y);
      float roll = 1. - smoothstep(.064, .158, frame);
      vec2 bend = rim.xy * roll * (.38 - 2.5 * frame);
      bend.x -= 8. * hinge * channel;
      n = normalize(n + normalMatrix * vec3(bend * (1. - edge), 0.));
      facet = max(edge, roll);
      path += .16 * roll;
    } else if (part == 2.) {
      facet = max(.34, edge * .8);
      edge = max(.09, edge * .72);
      pass = .92;
    }

    // Filter the compressed page edges in screen space. Neither the grooves
    // nor their changing normals extend onto the broad faces of the block.
    bool guard = part == 3. && path < .05;
    float pitch = (vLocal.z + .357) * (12. / .714);
    float pixel = fwidth(pitch);
    float resolve = 1. - smoothstep(.24, .55, pixel);
    float phase = 6.2831853 * pitch;
    float cut = part == 3. ? smoothstep(.28, .86, slope) : 0.;
    if (part == 3.) {
      if (!guard) n = normalize(n + normalMatrix[2] * (.025 * sin(phase) * resolve * cut));
      edge *= .43;
      facet *= .53;
      pass = .98;
    }

    ${crystalRefraction}
    vec2 scale = .5 * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / -vEye.z;
    ${crystalTransmission}
    if (lid && facet > .01) {
      vec2 spread = clamp(shift * .058, -scale * .018, scale * .018);
      vec4 imageB = transmit(hit + spread, lid);
      glass = mix(glass, imageB.rgb, vec3(.07,.26,.56));
      clarity = min(clarity, imageB.a);
    }
    ${crystalLighting}

    if (board) {
      float rimLight = band(r.x - r.z * .86, .068, .045);
      glass *= 1. - (.47 - .36 * rimLight) * band(frame - .105, .008, .022);
      glass *= 1. - .38 * band(frame - .052, .006, .018) * (1. - rimLight);
      glass += .29 * band(frame - .078, .005, .014);
      glass += .31 * band(frame - .132, .006, .016);
      glass *= 1. - .26 * channel;
      glass += .24 * channel * smoothstep(.002, .021, hinge);
      pass *= 1. - .28 * channel;
      if (lid) {
        // A broad diffuser sweeps across the blank cover as the book tilts.
        float across = r.z + .36 * r.x;
        float flare = .38 * band(across - .035, .038, .122)
                    + .18 * band(across - .161, .001, .009);
        glass = mix(glass, vec3(1.04,1.05,1.09), flare * (1. - facet));
        pass *= 1. - flare;
      }
    } else if (part == 2.) {
      glass = mix(glass, vec3(.79, .84, .94), .24);
      glass *= 1. - .44 * band(r.x + .58 + r.y * .56, .072, .11);
      glass += .37 * band(r.x + .36 + r.y * .56, .032, .095);
      glass += .21 * band(r.y + .67 * r.x - .46, .04, .09);
      float end = 3.7 - abs(vLocal.y);
      glass *= 1. - .38 * band(end - .059, .007, .023);
      glass += .25 * band(end - .086, .006, .019);
    } else if (part == 3.) {
      float seam = .5 + .5 * cos(phase);
      float groove = resolve * (.073 * sin(phase) - .098 * seam * seam);
      groove += (1. - resolve) * .056 * sin(phase * .5)
                * (1. - smoothstep(.55, 1., pixel));
      float returnLight = .13 * band(r.x - .38, .006, .051) + .085 * band(r.x - .21, .01, .046);
      vec3 leaves = mix(min(glass, .96), vec3(.65, .77, .94), .56);
      vec3 cutColor = guard ? mix(glass, vec3(.32, .53, .79), .54) + returnLight
                            : leaves + groove + returnLight;
      glass = mix(glass, cutColor, cut);
      if (guard) {
        float lip = abs(boardRim(vLocal.xy).z + .078);
        glass *= 1. - .31 * band(lip - .022, .005, .017);
        glass += .24 * band(lip - .047, .006, .016);
      }

      // Trace the refracted ray through the page block to the back cover.
      // Row multiplication undoes the view rotation; scale cancels in xy/z.
      if (slope < .28) {
        vec3 localRay = bent * normalMatrix;
        vec2 back = vLocal.xy + localRay.xy * (.784 / max(.25, -localRay.z));
        float cover = boardRim(back).z;
        float page = rimAt(back - vec2(.19, 0.), vec2(2.875, 3.57), .12).z;
        float face = 1. - smoothstep(.01, .28, slope);
        float wall = smoothstep(-.09, .025, page) * (1. - smoothstep(.0, .09, cover));
        float shade = .12 * wall + .22 * band(page, .008, .03)
                    + .28 * band(cover + .034, .009, .035);
        float glint = .30 * band(page + .031, .007, .022)
                    + .39 * band(cover, .006, .023);
        glass = mix(glass, vec3(.43, .61, .82), face * shade);
        glass = mix(glass, vec3(1.07), face * glint);
        pass *= 1. - face * (shade + glint);
      }
    } else if (part == 4.) {
      // A broad sheen follows the twist without sharp strip reflections.
      facet = 0.;
      pass = .61;
      glass = mix(paper, vec3(.6, .51, .92), .34 + .09 * grazing);
      glass += .04 * smoothstep(.15, .95, r.y);
    }

    // Finite strip lights and black flags slide along the polished edges.
    if ((board && frame < .14) || part == 2.) {
      vec2 light = vEye.xy + 1.85 * r.xy;
      float along = mix(light.y, light.x, horizontal);
      float dark = band(along + 2.08, .34, .13) + band(along + .13, .18, .09)
                 + band(along - 1.62, .43, .14) + band(along - 3.76, .23, .12);
      float white = band(along + 1.41, .16, .16) + band(along - .58, .37, .17)
                  + band(along - 2.58, .26, .21);
      float lane = board ? band(frame - .072, .031, .034)
                         : .72 * band(r.x + .58 + r.y * .56, .09, .19);
      glass = mix(glass, vec3(.041, .058, .116), .89 * lane * dark);
      glass = mix(glass, vec3(1.42), lane * white);
      pass *= 1. - lane * max(dark, white);
    }

    glass = shoulder(glass);
    float passthrough = clarity * pass * (1. - .82 * facet);
    passthrough *= smoothstep(.28, .81, glass.g);
    ${crystalOutput}
  }
`;

export function createBookGlass(inside: THREE.Texture, size: THREE.Vector2) {
  function material(target: THREE.Texture | null) {
    return new THREE.ShaderMaterial({
      // Never bind the texture being written during the inner pass.
      uniforms: { uInside: { value: target }, uSize: { value: size } },
      vertexShader: crystalVertex,
      fragmentShader,
      side: THREE.DoubleSide,
      blending: THREE.NoBlending,
      toneMapped: false,
    });
  }

  const inner = material(null);
  const front = material(inside);
  return {
    inner, front,
    dispose() {
      inner.dispose();
      front.dispose();
    },
  };
}
