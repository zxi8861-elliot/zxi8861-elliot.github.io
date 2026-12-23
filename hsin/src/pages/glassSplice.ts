import type * as Three from "three";
import { paintSource } from "./spliceSource";

// Both faces of the cut use the same indexed glass cells. At the endpoints
// their fronts tessellate the exact two live WebGL frames. In transit, sweep
// the cells in rows around the moving spine of the physical tape.
const vertex = /* glsl */ `
uniform sampler2D beforeMap, afterMap;
uniform vec4 origin, destination;
uniform float phase, cells;
uniform vec3 rail[33];
uniform vec3 dye;
varying vec2 chipUV;
varying vec3 local, n, colour;
varying vec4 optics;
float hash(float i) { return fract(sin(i * 37.17 + 13.8) * 4375.13); }
mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void main() {
  float index = float(gl_InstanceID);
  vec2 cell = vec2(mod(index, cells), floor(index / cells));
  vec2 uv = (cell + .5) / cells;
  float seed = hash(index), rand = hash(index + 185.);
  float bias = .36 * (uv.x - .5) + .28 * (uv.y - .5) + .11 * (seed - .5);
  // Clamp the leading and trailing rows to the assembled pose at both ends.
  float clock = phase + bias * .59 * smoothstep(0.,.23,min(phase,1.-phase));
  float outflow = smoothstep(.005, .49, clock);
  float inflow = smoothstep(.51, .995, clock);
  float flow = smoothstep(0., 1., phase);
  float release = min(1., outflow * 1.65) * min(1., (1.-inflow)*1.65);
  float travel = outflow * (1. - inflow);
  float swap = smoothstep(.34,.66,phase + bias * .37);
  vec2 centre = uv - .5;
  vec3 start = vec3(origin.xy + centre * origin.zw, 0.);
  vec3 end = vec3(destination.xy + centre * destination.zw, 0.);
  float s = 32. * clamp(.5 + 1.055 * (centre.x + .09 * centre.y)
      + (flow-.5)*.32 + (seed-.5)*.008, 0., .999);
  int j = int(s);
  vec3 path = mix(rail[j],rail[j+1],fract(s));
  vec2 axis = normalize(rail[j+1].xy-rail[j].xy+vec2(.00001));
  vec2 across = vec2(-axis.y,axis.x);
  float scale = mix(origin.w, destination.w, flow);
  float free = pow(rand, 9.);
  float arc = (s * .23 + phase * 4. + centre.y * 1.8);
  float breadth = .31 + .10 * cos(arc);
  float flare = (hash(index + 73.) - .5) * (.013 + free * .39);
  path.xy += scale * (across * (breadth * centre.y + flare)
        + axis * ((seed-.5) * (.008 + .12 * free)));
  path.z += scale * (.25 * centre.y * sin(arc) + .024 * (seed - .5) + .19 * free);
  // Bend the outermost spray back into the stage before it reaches navigation.
  vec2 view = vec2(1./projectionMatrix[0][0],1./projectionMatrix[1][1]);
  vec2 edge = max(abs(path.xy)-view*.66,vec2(0.));
  path.xy -= sign(path.xy)*edge*(edge/(edge+view*.19));
  vec3 p = mix(mix(start, path, outflow), end, inflow);
  p.xy += scale * sin(travel*3.14159) * (centre * .30 + vec2(rand-.5,seed-.5)*(.04+free*.14));
  vec2 dims = mix(origin.zw, destination.zw, flow);
  vec2 size = mix(dims, vec2(scale * (.91 + rand*.24 + free*.27)), release) / cells;
  local = position;
  n = normal;
  vec3 offset = position * vec3(size, size.x*(.24+.56*seed)*release);
  mat2 yaw = spin(release*(sin(arc)*.6 + (seed-.5)*.64 + free*phase*5.));
  mat2 pitch = spin(release*(.52*cos(arc) + (rand-.5)*.8));
  mat2 bank = spin(release * (atan(axis.y,abs(axis.x)+.001) * sign(axis.x) + (hash(index+33.)-.5)*.19 + free*3.));
  offset.xz = yaw * offset.xz; n.xz = yaw * n.xz;
  offset.yz = pitch * offset.yz; n.yz = pitch * n.yz;
  offset.xy = bank * offset.xy; n.xy = bank * n.xy;
  // Sample from within each chip even when only its edge faces the camera.
  vec2 texel = uv + position.xy * (1. - .65 * release) / cells;
  chipUV = texel;
  vec4 a = texture2D(beforeMap, uv);
  vec4 b = texture2D(afterMap, uv);
  float density = mix(a.a,b.a,swap);
  // A moving reflection travels along the same sequence of glass facets.
  float beam = sin(arc + 3.2 * phase + 2.7 * centre.y);
  colour = mix(dye * (.6+.48*beam), vec3(.79,.85,1.), .25 * seed);
  colour += .56 * pow(max(0.,beam),15.);
  optics = vec4(swap,release,density,seed);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p+offset,1.);
}`;

const fragment = /* glsl */ `
uniform sampler2D beforeMap, afterMap;
varying vec2 chipUV;
varying vec3 local, n, colour;
varying vec4 optics;
void main(){
  float t = optics.x, free = optics.y;
  vec4 sampleColour = mix(texture2D(beforeMap,chipUV), texture2D(afterMap,chipUV), t);
  float strength = mix(sampleColour.a, optics.z, free * .89);
  if (strength < .008) discard;
  vec3 tint = sampleColour.rgb / max(.001, sampleColour.a);
  vec3 v = abs(local);
  float bevel = max(min(v.x,v.y),min(max(v.x,v.y),v.z));
  float edge = smoothstep(.36,.495,bevel);
  float lip = 1.-smoothstep(.008,.055,abs(bevel-.42));
  float side = 1. - abs(n.z);
  vec3 ray = reflect(vec3(0.,0.,-1.),normalize(n));
  float key = exp(-34.*abs(ray.y+.5*ray.x-.32));
  float ribbon = .5+.5*sin(local.y*1.44+ray.x*5.+ray.y*3.);
  float glint = smoothstep(.45,.93, dot(normalize(vec3(-.4,.75,.54)),ray));
  float sky = clamp(.58 + .4*n.y - .25*n.x + local.y*.35,0.,1.);
  vec3 glass = mix(colour * (.37+.52*ribbon),vec3(.92,.97,1.),sky*sky*ribbon);
  glass += vec3(.00,.058,.12)*lip;
  glass = mix(glass,tint,.06+.08*optics.w);
  glass *= 1.-.32*lip-.21*side;
  glass = mix(glass,vec3(1.,.98,1.),clamp(edge*(.38+.52*sky)+key*.85+glint*.58+.33*pow(ribbon,9.),0.,1.));
  float alpha = mix(sampleColour.a, smoothstep(.008,.29,strength)*(.61+.32*edge+.3*key+.17*side),free);
  gl_FragColor = vec4(mix(tint,glass,free),min(alpha,1.));
}`;

type Frame = { canvas: HTMLCanvasElement; texture: Three.CanvasTexture };
export function createSplice(THREE: typeof Three, stage: HTMLElement, renderer: Three.WebGLRenderer) {
  const rail = Array.from({length:33}, () => new THREE.Vector3());
  const cells = matchMedia("(pointer: coarse)").matches ? 40 : 58;
  const uniforms = {
    rail: { value: rail }, cells: { value: cells }, phase: { value: 0 },
    beforeMap: { value: null as Three.Texture | null }, afterMap: { value: null as Three.Texture | null },
    origin: { value: new THREE.Vector4() }, destination: { value: new THREE.Vector4() },
    dye: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: true,
  });
  const geometry = new THREE.BoxGeometry(1,1,1);
  const mesh = new THREE.InstancedMesh(geometry, material, cells*cells);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = false;
  const frames = new Map<number, Frame>();
  const colours = [0x9fbff9,0x80b0ff,0x287cff,0x68bad6,0xa895ee,0x73bfb8,
    0xe393a1,0x728dec,0xe8a47c,0xe3c485,0x72bfd9,0x9d94e8];
  function capture(i: number, rect: Three.Vector4, box: DOMRect, refresh: boolean) {
    const canvas = stage.querySelector<HTMLCanvasElement>(i === 0 ? ".th-object canvas" :
      '[data-track="'+i+'"] .ws-model canvas');
    if (!canvas) return null;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    rect.set(bounds.left + bounds.width/2 - box.left - box.width/2,
      box.top + box.height/2 - bounds.top - bounds.height/2, bounds.width, bounds.height);
    let frame = frames.get(i);
    if (frame?.canvas !== canvas || refresh) {
      if (!paintSource(canvas)) return null;
    }
    if (frame?.canvas !== canvas) {
      frame?.texture.dispose();
      const texture = new THREE.CanvasTexture(canvas);
      texture.premultiplyAlpha = true;
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      // Upload while the source drawing buffer is still valid, before paint.
      renderer.initTexture(texture);
      frame = { canvas, texture };
      frames.set(i,frame);
    } else if (refresh) {
      frame.texture.needsUpdate = true;
      renderer.initTexture(frame.texture);
    }
    return frame.texture;
  }
  function clear() {
    mesh.visible = false;
    delete stage.dataset.splicing;
    for (const frame of frames.values()) frame.texture.dispose();
    frames.clear();
    uniforms.beforeMap.value = uniforms.afterMap.value = null;
  }
  function update(cut: number, count: number, points: Float32Array, stride: number) {
    const step = Math.floor(cut), t = cut-step;
    if (step >= count || t <= .13 || t >= .87) {
      if (mesh.visible || frames.size) clear();
      return;
    }
    for (const [i, frame] of frames) {
      if (i !== step && i !== step+1) {
        frame.texture.dispose();
        frames.delete(i);
      }
    }
    const box = stage.getBoundingClientRect();
    // Reacquire nearby live poses for the last few percent, including a
    // reversed scroll mid-stroke. Never re-upload both textures per frame.
    const a = capture(step, uniforms.origin.value, box, t < .185);
    const b = capture(step+1, uniforms.destination.value, box, t > .815);
    if (!a || !b) {
      mesh.visible = false;
      delete stage.dataset.splicing;
      return;
    }
    uniforms.beforeMap.value = a;
    uniforms.afterMap.value = b;
    const phase = (t-.13)/.74;
    uniforms.phase.value = phase;
    const from = colours[step], to = colours[step+1];
    for (let c=0; c<3; c++) {
      const shift = (2-c)*8;
      uniforms.dye.value.setComponent(c, (((from >> shift)&255)*(1-phase)+((to >> shift)&255)*phase)/255);
    }
    // Traverse the same spline in screen space. Its tangent steers the
    // particle rows even as the user changes direction mid-transition.
    for (let i=0; i<rail.length; i++) {
      const row = Math.round((.21+.58*i/(rail.length-1))*(points.length/stride-1));
      const j = row * stride;
      rail[i].set(points[j],points[j+1],points[j+2]);
    }
    mesh.visible = true;
  }
  return {
    mesh, update, clear,
    dispose() { clear(); geometry.dispose(); mesh.dispose(); material.dispose(); },
  };
}
