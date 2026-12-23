import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { crystalStudio, crystalVertex } from "../crystalGlass";
import type { CameraKit } from "./cameraGlass";

const pi = Math.PI;
const tau = 2 * pi;

// Two faces of the engraved globe enclose the spindle. The sea is clear;
// opaque parts of the movement naturally occlude the far hemisphere.
const globeFragment = /* glsl */ `
  varying vec3 vNormal, vEye;
  varying vec2 vOptics;
  uniform sampler2D uMap;
  uniform bool uBack;
  ${crystalStudio}
  void main() {
    vec2 uv = vOptics + vec2(.171,0.);
    vec2 pixel = 1.0 / vec2(textureSize(uMap,0));
    float h = texture2D(uMap,uv).r;
    float a = texture2D(uMap,uv+pixel).r;
    float b = texture2D(uMap,uv-pixel).r;
    float land = smoothstep(.0006,.008,h);
    vec3 n = normalize(vNormal);
    vec3 r = reflect(normalize(vEye),n);
    float key = .5+.5*dot(n,normalize(vec3(-.62,.71,.28)));
    float rim = pow(1.-abs(dot(n,normalize(vEye))),2.);
    float coastline = smoothstep(.001,.007,a)-smoothstep(.001,.007,b);
    vec3 ice = mix(vec3(.31,.40,.53),vec3(.90,.94,1.),key);
    ice += clamp((a-b)*3.4,-.23,.24)+.135*coastline+.11*sqrt(h);
    vec3 sea = mix(vec3(.041,.112,.228),vec3(.19,.43,.68),key);
    vec3 color = mix(sea,ice,land);
    float alpha = mix(.34+.24*rim,.88,land);
    if(uBack){
      color = mix(vec3(.21,.32,.46),vec3(.12,.21,.33),land);
      alpha = mix(.12,.41,land);
    }else{
      color += (.04+.13*rim)*studio(r);
    }
    gl_FragColor=vec4(shoulder(color)*alpha,alpha);
  }
`;

function wheel(profile: number[][]) {
  return new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),80);
}

function combine(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

// Matching pitch and alternating teeth. The openings cut through both faces.
function gear(k: CameraKit, parent: THREE.Group, x: number, y: number, teeth: number, dark: boolean) {
  const root = new THREE.Group();
  parent.add(root);
  const r = teeth * .034;
  root.position.set(x,y,0);
  const shape = new THREE.Shape();
  for (let i=0;i<teeth;i++) {
    for(const [t,offset] of [[0,-.054],[.15,.048],[.42,.048],[.57,-.054]]){
      const angle = tau*(i+t)/teeth;
      const px = Math.cos(angle)*(r+offset), py = Math.sin(angle)*(r+offset);
      if(i===0 && t===0) shape.moveTo(px,py);
      else shape.lineTo(px,py);
    }
  }
  shape.closePath();
  shape.holes.push(new THREE.Path().absarc(0,0,.104,0,tau));
  for(let i=0;i<6;i++){
    const angle = tau*i/6;
    const hole = new THREE.Path();
    hole.absarc(0,0,r*.72,angle+.11,angle+.93,false);
    hole.absarc(0,0,r*.39,angle+.86,angle+.18,true);
    hole.closePath();
    shape.holes.push(hole);
  }
  const metal = new THREE.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false,curveSegments:8});
  k.add(metal.translate(0,0,-.04).rotateX(-pi/2),dark?"ink":"alloy",0,0,0,root);
  k.add(new THREE.TorusGeometry(r-.11,.013,6,64).rotateX(pi/2),dark?"alloy":"ink",0,.045,0,root);
  k.add(new THREE.CylinderGeometry(.128,.128,.24,24),"smoke",0,0,0,root);
  k.add(new THREE.CylinderGeometry(.084,.084,.265,20),"alloy",0,0,0,root);
  return root;
}

function pedestal(k: CameraKit) {
  // A cut-crystal watch case with a clear window over the movement.
  k.add(wheel([[.01,-4.02],[1.93,-4.02],[2.08,-3.93],[2.13,-3.81],[2.13,-3.48],
    [2.05,-3.39],[1.86,-3.39],[1.84,-3.45],[1.84,-3.9],[.01,-3.9]]),"rim");
  k.add(new THREE.CylinderGeometry(1.89,1.89,.05,80),"clear",0,-3.431,0).renderOrder=4;
  k.add(new THREE.CylinderGeometry(1.97,1.97,.096,80),"ink",0,-3.969,0);
  k.add(new THREE.CylinderGeometry(1.79,1.79,.045,80),"etched",0,-3.884,0);
  k.add(wheel([[.14,-3.51],[.67,-3.51],[.72,-3.4],[.62,-3.32],[.42,-3.26],
    [.26,-3.08],[.23,-2.69],[.36,-2.61],[.36,-2.48],[.18,-2.42],[.14,-3.51]]),"clear");
  k.add(new THREE.CylinderGeometry(.135,.19,1.03,32),"ink",0,-3,0);
  const wheels = new THREE.Group();
  k.root.add(wheels);
  wheels.position.set(-.31,-3.669,.19);
  const left = gear(k,wheels,-.48,0,26,false);
  const right = gear(k,wheels,.948,0,16,false);
  for (const [r,y,w] of [[2.07,-3.92,.042],[2.076,-3.44,.025],[1.8,-3.49,.038],[.54,-3.32,.03],[.26,-2.82,.04],[.32,-2.58,.05]]) {
    k.add(new THREE.TorusGeometry(r,w,8,96).rotateX(pi/2),"smoke",0,y,0);
  }
  const knurl = [];
  for(let i=0;i<96;i++) {
    knurl.push(new THREE.BoxGeometry(.032,i%4===0?.19:.105,.032).translate(0,0,2.099).rotateY(tau*i/96));
  }
  k.add(combine(knurl),"ink",0,-3.696,0);
  return (turn:number)=>{
    left.rotation.y=turn*2;
    right.rotation.y=(.93*pi-turn*2*26)/16;
  };
}

export function atlas(k: CameraKit, relief: THREE.Texture) {
  k.root.rotation.set(.318,-.27,-.035,"ZXY");
  const axis = new THREE.Group();
  axis.position.y=.69;
  axis.rotation.z=.402;
  k.root.add(axis);
  const shell = new THREE.SphereGeometry(2.674,112,72);
  k.add(shell,"pane",0,0,0,axis);
  const map = new THREE.SphereGeometry(2.508,104,68);
  map.setAttribute("optics",map.getAttribute("uv"));
  const faces = [true,false].map(back=>{
    const face = k.add(map,"clear",0,0,0,axis);
    face.renderOrder=back?-8:5;
    face.material=new THREE.ShaderMaterial({
      vertexShader:crystalVertex,fragmentShader:globeFragment,
      uniforms:{uMap:{value:relief},uBack:{value:back}},
      side:back?THREE.BackSide:THREE.FrontSide,transparent:true,depthWrite:false,
      premultipliedAlpha:true,toneMapped:false,
    });
    const material = face.material;
    map.addEventListener("dispose", () => material.dispose());
    return face;
  });

  // Axial gearbox visible through the ocean. Twin collars lock the latitude
  // drum to the spindle, with a separate graduated equatorial bezel.
  k.add(new THREE.CylinderGeometry(.101,.101,6.2,32),"ink",0,0,0,axis);
  k.add(new THREE.CylinderGeometry(.186,.186,4.86,40),"clear",0,0,0,axis);
  const engine = gear(k,axis,0,.04,22,true);
  for(const sign of [-1,1]) {
    const hub = new THREE.Group();
    if(sign<0) hub.rotation.x=pi;
    axis.add(hub);
    k.add(wheel([[.11,2.36],[.21,2.45],[.32,2.69],[.31,2.77],[.175,2.84],
      [.14,3.02],[.18,3.06],[.18,3.29],[0,3.29]]),"ink",0,0,0,hub);
    k.add(new THREE.CylinderGeometry(.246,.246,.465,32),"smoke",0,1.91,0,hub);
    for(const [y,r] of [[.29,.21],[1.71,.25],[2.11,.25],[2.78,.27],[3.25,.176]]){
      k.add(new THREE.CylinderGeometry(r,r,.056,32),"alloy",0,y,0,hub);
    }
    k.add(new THREE.CylinderGeometry(.32,.23,.16,32),"ink",0,.202,0,hub);
    k.add(new THREE.CylinderGeometry(.28,.28,.05,32),"alloy",0,.29,0,hub);
  }

  const arc = new THREE.Shape();
  arc.absarc(0,0,3.22,pi/2,pi*1.5,false);
  arc.absarc(0,0,2.95,pi*1.5,pi/2,true);
  arc.closePath();
  k.add(new THREE.ExtrudeGeometry(arc,{depth:.21,bevelThickness:.042,bevelSize:.04,
    bevelSegments:3,curveSegments:64}).translate(0,0,-.105),"rim",0,0,0,axis);
  const ticks = [];
  for(let i=1;i<90;i++){
    const len=i%5===0?.19:.087;
    ticks.push(new THREE.BoxGeometry(len,i%5===0?.028:.014,.024)
      .translate(-2.956-len/2,0,.15).rotateZ((i-45)*pi/90));
  }
  k.add(combine(ticks),"ink",0,0,0,axis);
  k.add(new THREE.TorusGeometry(3.192,.029,8,120,pi).rotateZ(pi/2),"ink",0,0,.113,axis);

  // Outer marks share the front pass depth buffer: the hemisphere hides
  // the rear arc but the foreground ticks stay sharp against the map.
  const dial = new THREE.Group();
  axis.add(dial);
  k.add(wheel([[2.75,-.112],[2.857,-.112],[2.89,-.08],[2.89,.08],[2.857,.112],
    [2.75,.112],[2.75,-.112]]),"rim",0,0,0,dial);
  const divisions = [];
  for(let i=0;i<120;i++){
    const major=i%10===0;
    divisions.push(new THREE.BoxGeometry(major?.068:.018,major?.155:.072,.022)
      .translate(0,major?0:.036,2.896).rotateY(tau*i/120));
  }
  k.add(combine(divisions),"ink",0,0,0,dial).layers.set(1);
  k.add(new THREE.TorusGeometry(2.869,.022,6,140).rotateX(pi/2),"ink",0,-.106,0,dial).layers.set(1);
  const drive = pedestal(k);
  function update(progress:number) {
    const turn=THREE.MathUtils.smootherstep(progress,0,1)*1.93;
    for (const face of faces) face.rotation.y=.012-turn;
    dial.rotation.y=turn*.63;
    engine.rotation.y=-turn;
    drive(turn);
  }
  update(0);
  return update;
}
