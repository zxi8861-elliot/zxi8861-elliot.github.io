// Unit rounded boxes. The basis is orthogonal but instance scales vary per axis.
export const glassVertex = /* glsl */ `
attribute vec4 optical;
varying vec4 vOptical;
varying vec3 vPoint, vNormal, vSize, vWorld;
varying mat3 vBasis;
void main() {
  mat3 axes = mat3(instanceMatrix);
  vSize = vec3(length(axes[0]), length(axes[1]), length(axes[2]));
  vBasis = mat3(axes[0]/vSize.x, axes[1]/vSize.y, axes[2]/vSize.z);
  vNormal = vBasis * (normal / vSize);
  vPoint = position;
  vOptical = optical;
  vec4 world = instanceMatrix * vec4(position, 1.);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * world;
}`;

export const glassFragment = /* glsl */ `
uniform vec3 dye;
uniform float sweep;
varying vec4 vOptical;
varying vec3 vPoint, vNormal, vSize, vWorld;
varying mat3 vBasis;

float strip(float x, float radius, float blur) {
  return 1. - smoothstep(radius, radius + blur, abs(x));
}

// Trace the view through the front and the first interior wall. Most of the
// light passes straight through a flat face. Only long paths pick up colour.
void main() {
  vec3 n = normalize(vNormal);
  vec3 ray = vec3(0.,0.,-1.);
  vec3 through = refract(ray, n, 1./1.48);
  vec3 local = (through * vBasis) / vSize;
  vec3 paths = (.5 - sign(local)*vPoint) / max(abs(local), vec3(.000001));
  float depth = max(0.,min(paths.x,min(paths.y,paths.z)));
  vec3 exitPoint = vPoint + depth*local;
  vec3 rear = vBasis * (sign(local)*step(paths,vec3(depth+.0001)));
  float internal = 1.-smoothstep(.64,.79,abs(dot(rear,through)));
  float ink = clamp(vOptical.x,0.,1.);
  float angle = 1.-clamp(n.z,0.,1.);
  float fresnel = .038+.962*pow(angle,5.);
  float path = min(1.55,depth/max(vSize.z,1.));
  float body = 1.-exp(-(.06+.42*ink*ink+.12*ink)*(.35+.65*path));
  float absorption = body+.21*internal+.12*angle;
  vec3 tint = mix(vec3(.56,.75,.92),dye,.49+.38*ink);
  vec3 a = abs(vPoint);
  float rim = max(min(a.x,a.y), min(max(a.x,a.y),a.z));
  float edge = smoothstep(.41,.485,rim);
  vec2 art = (vWorld.xy-vec2(500.,-500.))*.001;
  vec2 p = art + .067*vOptical.zw;
  vec3 reflected = reflect(ray,n);
  vec3 bounce = reflect(through,rear);
  float sky = strip(dot(reflected.xy,vec2(.88,-.46))+p.x+.32,.022,.115);
  float key = strip(reflected.y+.34*reflected.x+p.y-.38,.009,.045);
  float returning = strip(bounce.x+bounce.y*.6+p.x+.3*exitPoint.y,.012,.079);
  float focus = strip(rim-.463,.003,.014);
  float moving = strip(dot(art,vec2(.87,-.49))+vWorld.z*.00021+vOptical.z*.022-sweep,.004,.049);
  float shine = fresnel*.52 + edge*(.12+.44*sky+.35*key)
                + focus*(.23+.4*returning) + .12*key + .18*internal*returning
                + moving*(.09+.35*edge);
  // The inner facet picks up the project colour. Its outer lip stays clear.
  float lip = strip(rim-.427,.006,.020);
  float directional = smoothstep(-.55,.75,dot(n.xy,vec2(-.66,.75))+.3*vOptical.z);
  absorption = min(.84,absorption + lip*(.07+.17*(1.-directional)));
  tint *= 1.-.19*internal-.11*lip;
  shine += edge*directional*.26 + focus*(.11+.22*directional);
  float spec = min(shine,.95);
  vec3 light = mix(vec3(1.04,1.05,1.08),vec3(1.,.9,.83),sky*edge);
  light += vec3(-.09,.012,.06)*focus*returning;
  float alpha = mix(absorption,1.,spec);
  vec3 premul = mix(tint*absorption,light,spec);
  gl_FragColor = vec4(premul/alpha,alpha*vOptical.y);
}`;

export const shadowVertex = /* glsl */ `
attribute vec4 optical;
varying vec2 vOffset;
varying float vStrength;
void main() {
  vec3 center = instanceMatrix[3].xyz;
  float lift = clamp(center.z/240., 0., 1.);
  vec2 size = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
  vec2 axis = instanceMatrix[0].xy / max(.001, length(instanceMatrix[0].xy));
  vec2 offset = mat2(axis, vec2(-axis.y,axis.x)) *
                (position.xy * (size + 16. + lift*15.) * 1.42);
  center.xy += offset + vec2(-4., -9.)*(1. + lift);
  vOffset = position.xy*2.;
  vStrength = optical.y*(.065 - .045*lift);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(center,1.);
}`;

export const shadowFragment = /* glsl */ `
varying vec2 vOffset;
varying float vStrength;
void main() {
  vec2 d = max(abs(vOffset)-.16, 0.);
  gl_FragColor = vec4(.12,.28,.48, vStrength*(1.-smoothstep(0.,.84,length(d))));
}`;
