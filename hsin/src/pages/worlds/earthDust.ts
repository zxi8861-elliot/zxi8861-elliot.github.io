import * as THREE from "three";
import { earthLight, releaseField } from "./hearaShaders";

// All positions are functions of the same progress, even the smaller trailing
// shards. No history buffer to invalidate on reverse scroll or resize.
const vertex = `
${releaseField}
attribute vec3 origin;
attribute vec2 mapUV;
attribute vec3 variation;
uniform float dissolve, radius, size;
varying vec2 sourceUV, facetUV;
varying vec3 sourceNormal, facet;
varying float opacity;
mat2 turn(float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void main(){
  float seed=variation.x, grain=variation.y, tail=variation.z;
  vec3 n=normalize(normalMatrix*origin);
  float start=releaseAt(origin);
  float reveal=smoothstep(max(.05,start-.14),start,dissolve);
  float travel=smoothstep(start-.035,.94+.06*grain,dissolve);
  float t=travel*(1.-tail*.065);

  // Curl each latitude into the next, gathering the fragments in ribbons.
  // Keep the outer envelope bounded independently of the number of turns.
  vec3 p=n;
  float band=sin(11.*n.y+2.3*n.x+1.5*n.z);
  p.xz=turn(t*(.52+.45*band+.42*seed))*p.xz;
  p.y-=.078*t*band;
  p=normalize(p);
  float spin=1.6+.84*n.y+.58*band+.6*(seed-.5);
  p.xy=turn(t*spin)*p.xy;
  float shell=.54+.32*grain+.14*(.5+.5*band);
  vec3 spread=vec3(.446,.399,.45)*shell;
  vec3 center=p*mix(vec3(radius+.002),spread,t)+vec3(-.08,-.084,0.)*t;

  // Orient the long axis along the flow, exposing the side and end facets.
  float angle=atan(p.y,p.x+.00001)+1.571+seed*.64-.32;
  mat2 yaw=turn(.32+grain*.65+t*2.5);
  mat2 roll=turn(angle);
  float width=size*(.54+seed*seed*1.24)*(1.-.36*tail)*reveal;
  width*=1.-.31*travel;
  vec3 corner=position*width*vec3(1.+(1.1+seed)*sin(3.14159*t),.84,.72);
  corner.yz=yaw*corner.yz;
  corner.xy=roll*corner.xy;
  facet=normal;
  facet.yz=yaw*facet.yz;
  facet.xy=roll*facet.xy;
  sourceNormal=n;
  sourceUV=mapUV;
  facetUV=uv;
  opacity=reveal*(.96-.23*t)*mix(.52,1.,smoothstep(-.3,.35,p.z));
  if(tail>0.) opacity*=smoothstep(.04,.32,travel)*(.72-.23*tail);
  vec3 view=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz+center+corner;
  gl_Position=projectionMatrix*vec4(view,1.);
}`;

const fragment = `
${earthLight}
varying vec2 sourceUV, facetUV;
varying vec3 sourceNormal, facet;
varying float opacity;
void main(){
  if(opacity<.01) discard;
  vec3 n=sourceNormal;
  n.z=abs(n.z);
  vec3 color=clamp(earthColor(sourceUV,n),0.,1.);
  vec2 margin=min(facetUV,1.-facetUV);
  float edge=1.-smoothstep(.01,.105,min(margin.x,margin.y));
  float lit=max(0.,dot(facet,normalize(vec3(.57,.74,.36))));
  float glint=pow(lit,12.)+.32*edge*lit;
  vec3 glass=mix(vec3(.026,.12,.27),color,.65+.29*abs(facet.z));
  glass*=.82+.28*lit-.14*edge;
  glass=mix(glass,vec3(.96,.99,1.),min(.93,glint));
  gl_FragColor=vec4(glass,opacity);
}`;

export function createEarthDust(radius: number, uniforms: THREE.ShaderMaterial["uniforms"]) {
  const count = 14400;
  const total = count + 2 * (count / 6);
  const origins = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const variation = new Float32Array(total * 3);
  // Equal area samples with the same seam and handedness as SphereGeometry.
  // One crystal in six leaves two progressively smaller beads on its path.
  for (let i = 0, j = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count;
    const r = Math.sqrt(1 - y * y);
    const u = (i * .61803398875) % 1;
    const phi = u * Math.PI * 2;
    const seed = (i * .754877666) % 1;
    const grain = (i * .569840291) % 1;
    for (let tail = i % 6 === 0 ? 2 : 0; tail >= 0; tail--, j++) {
      origins.set([-r * Math.cos(phi), y, r * Math.sin(phi)], j * 3);
      uv.set([u, .5 + Math.asin(y) / Math.PI], j * 2);
      variation.set([seed, grain, tail], j * 3);
    }
  }
  const box = new THREE.BoxGeometry();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = box.index;
  geometry.attributes = box.attributes;
  box.dispose();
  geometry.setAttribute("origin", new THREE.InstancedBufferAttribute(origins, 3));
  geometry.setAttribute("mapUV", new THREE.InstancedBufferAttribute(uv, 2));
  geometry.setAttribute("variation", new THREE.InstancedBufferAttribute(variation, 3));
  geometry.instanceCount = total;
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, radius: { value: radius }, size: { value: .009 } },
    vertexShader: vertex, fragmentShader: fragment, transparent: true
  }));
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return mesh;
}
