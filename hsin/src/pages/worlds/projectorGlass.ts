import * as THREE from "three";
import {
  crystalVertex, crystalStudio, crystalPaper, crystalRim, crystalRefraction,
  crystalTransmission, crystalLighting, crystalOutput,
} from "../crystalGlass";

// The front window is in the refraction pass. The other panes blend over
// the mechanism in the first pass and must never sample their own target.
const fragment = /* glsl */ `
  varying vec3 vLocal, vEye, vNormal;
  uniform sampler2D uInside;
  uniform vec2 uSize;
  uniform mat3 normalMatrix;
  uniform mat4 projectionMatrix;
  uniform vec2 uHalf;
  uniform float uRadius;
  ${crystalStudio}
  ${crystalPaper}
  ${crystalRim}
  vec4 transmit(vec2 at, bool lid) {
    vec4 inner = lid ? texture2D(uInside,at) : vec4(0.);
    return vec4(inner.rgb + paper*(1.-inner.a),1.-inner.a);
  }

  void main(){
    vec3 ray=normalize(vEye);
    vec3 n=normalize(vNormal);
    if (dot(n,ray)>0.) n=-n;
    vec2 p=vLocal.xy;
    vec3 rim=rimAt(p,uHalf,uRadius);
    float d=-rim.z;
    float shoulderBand=band(d-.09,.062,.065);
    float lip=band(d-.178,.018,.038);
    float edge=max(shoulderBand,.63*lip);
    vec2 curve=rim.xy*(shoulderBand*(.34-4.*d)+.23*lip);
    #ifdef FRONT
      vec2 delta=p-vec2(-.61,0.);
      float socket=length(delta)-1.19;
      float collar=band(socket-.108,.055,.068);
      curve+=normalize(delta)*collar*(.39-3.8*socket);
      edge=max(edge,.92*collar);
    #endif
    // Pressed rim and a recessed central window, as on the cassette.
    float faceWeight=abs(dot(n,normalize(normalMatrix[2])));
    n=normalize(n+normalMatrix*vec3(curve,0.)*faceWeight);
    ${crystalRefraction}
    float slope=1.-ndv;
    float facet=max(edge,.85*(1.-faceWeight));
    float aa=clamp(fwidth(d),.004,.047);
    vec2 uv=gl_FragCoord.xy/uSize;
    vec2 scale=.5*vec2(projectionMatrix[0][0],projectionMatrix[1][1])/-vEye.z;
    float path=(.076+.22*facet+.072*lip)/max(.001,length(vNormal));
    #ifdef FRONT
      const bool lid=true;
    #else
      const bool lid=false;
    #endif
    ${crystalTransmission}
    #ifdef FRONT
      // The projecting lens is in front of the window. Preserve its bore
      // and keep the fine teeth in register across the edge of the cut.
      vec4 direct=transmit(uv,true);
      vec2 split=clamp(shift*.072,-scale*.019,scale*.019);
      vec4 echo=transmit(hit+split,true);
      glass=mix(glass,echo.rgb,vec3(.025,.22,.66)*facet);
      float stay=max(1.-smoothstep(.005,.083,socket),
        (1.-min(direct.a,clarity))*(1.-.42*facet));
      glass=mix(glass,direct.rgb,stay);
      clarity=mix(clarity,direct.a,stay);
    #endif
    ${crystalLighting}
    // Two finite rectangular softboxes and a narrow dark return. Reflect
    // their edges along the bevel while leaving the middle near colourless.
    vec3 light=r+.125*vec3(vEye.xy,vEye.z+22.);
    float u=dot(light,vec3(.8,-.42,-.36));
    float v=dot(light,vec3(-.29,.86,.34));
    float w=clamp(fwidth(u),.007,.09);
    float key=.33*band(u+.19,.018,w)+.17*band(u+.075,.044,.18);
    float fill=.27*band(v+.61,.009,w)+.12*band(v+.68,.063,.16);
    float flare=clamp(key+fill+.055*strip,0.,.56);
    glass*=1.-.18*facet*flag;
    glass+=facet*(.32*strip+.21*band(u-.36,.036,.11));
    glass*=1.-.22*band(d-.154,.005,aa);
    glass+=.29*band(d-.124,.008,aa);
    float pass=.976;
    #ifdef FRONT
      glass+=.21*band(socket-.14,.009,aa);
      glass*=1.-.22*band(socket-.175,.004,aa);
      flare*=.36+.64*clarity;
      if(socket<.015) flare*=.12;
    #else
      // A tilted clear return must not become a whole panel of grey.
      vec3 tint=vec3(.962,.979,.998);
      glass=mix(paper*tint,glass,.17+.83*facet);
      float returnEdge=band(u-.5,.038,.14)*band(v+.24,.36,.25);
      glass*=1.-returnEdge*(.08+.15*facet);
      flare*=.23+.77*facet;
      pass=.905;
    #endif
    glass=shoulder(mix(glass,vec3(1.085,1.105,1.15),flare));
    float passthrough=clarity*pass*(1.-.9*facet)*(1.-flare)*smoothstep(.21,.84,glass.g);
    ${crystalOutput}
  }
`;

// Plates keep their unrotated local coordinates for the moulded perimeter.
export function polish(mesh: THREE.Mesh, w: number, h: number, radius: number, front=false) {
  const base = mesh.material as THREE.ShaderMaterial;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uInside: base.uniforms.uInside, uSize: base.uniforms.uSize,
      uHalf: { value: new THREE.Vector2(w/2,h/2) }, uRadius:{value:radius},
    },
    defines: front ? {FRONT:1} : {},
    vertexShader: crystalVertex, fragmentShader: fragment,
    transparent: !front, depthWrite: front, premultipliedAlpha: true,
    blending: front ? THREE.NoBlending : THREE.NormalBlending,
    side: front ? THREE.DoubleSide : THREE.FrontSide, toneMapped:false,
  });
  mesh.material = material;
  mesh.geometry.addEventListener("dispose", () => material.dispose());
  return mesh;
}
