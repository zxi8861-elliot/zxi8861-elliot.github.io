import{BufferGeometry as ze,BufferAttribute as K,BoxGeometry as k,Shape as $,Path as ke,Mesh as Re,ExtrudeGeometry as Se,Vector2 as ee,LatheGeometry as Ae,WebGLRenderer as Ie,LinearSRGBColorSpace as Ge,WebGLRenderTarget as Be,Scene as pe,PerspectiveCamera as Ce,Vector3 as Le,CanvasTexture as Pe,LinearFilter as Ue,ShaderMaterial as He,Vector4 as me}from"./three.module-DECzateg.js";import{d as Oe}from"./App-DrovzOLh.js";import"./index-HbVPMAEq.js";function Fe(t,a=!1){const e=t[0].index!==null,r=new Set(Object.keys(t[0].attributes)),s=new Set(Object.keys(t[0].morphAttributes)),n={},c={},d=t[0].morphTargetsRelative,u=new ze;u.morphTargetsRelative=d;let f=0;for(let i=0;i<t.length;++i){const h=t[i];let p=0,l=0;if(e!==(h.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const o in h.attributes){if(!r.has(o))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+'. All geometries must have compatible attributes; make sure "'+o+'" attribute exists among all geometries, or in none of them.'),null;n[o]===void 0&&(n[o]=[]),n[o].push(h.attributes[o]),p++}if(p!==r.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". Make sure all geometries have the same number of attributes."),null;if(d!==h.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const o in h.morphAttributes){if(!s.has(o))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+".  .morphAttributes must be consistent throughout all geometries."),null;if(h.morphAttributes[o].length!==t[0].morphAttributes[o].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+'. All geometries must have the same number of morph targets for the "'+o+'" morph attribute.'),null;c[o]===void 0&&(c[o]=[]),c[o].push(h.morphAttributes[o]),l++}if(l!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". Make sure all geometries have the same number of morph attributes."),null;if(a){let o;if(e)o=h.index.count;else if(h.attributes.position!==void 0)o=h.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". The geometry must have either an index or a position attribute"),null;u.addGroup(f,o,i),f+=o}}if(e){let i=0;const h=[];for(let p=0;p<t.length;++p){const l=t[p].index;for(let o=0;o<l.count;++o)h.push(l.getX(o)+i);i+=t[p].attributes.position.count}u.setIndex(h)}for(const i in n){const h=ge(n[i]);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+i+" attribute."),null;u.setAttribute(i,h)}for(const i in c){const h=c[i][0].length;if(h!==0){u.morphAttributes=u.morphAttributes||{},u.morphAttributes[i]=[];for(let p=0;p<h;++p){const l=[];for(let b=0;b<c[i].length;++b)l.push(c[i][b][p]);const o=ge(l);if(!o)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+i+" morphAttribute."),null;u.morphAttributes[i].push(o)}}}return u}function ge(t){let a,e,r,s=-1,n=0;for(let f=0;f<t.length;++f){const i=t[f];if(a===void 0&&(a=i.array.constructor),a!==i.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=i.itemSize),e!==i.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(r===void 0&&(r=i.normalized),r!==i.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=i.gpuType),s!==i.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;n+=i.count*e}const c=new a(n),d=new K(c,e,r);let u=0;for(let f=0;f<t.length;++f){const i=t[f];if(i.isInterleavedBufferAttribute){const h=u/e;for(let p=0,l=i.count;p<l;p++)for(let o=0;o<e;o++){const b=i.getComponent(p,o);d.setComponent(p+h,o,b)}}else c.set(i.array,u);u+=i.count*e}return s!==void 0&&(d.gpuType=s),d}const Ne=0,M=1,j=2,T=3,Ve=4,ve=5,Y=6,O=7,V=8,D=9,G=[-1,1];class J{geometries=[];add(a,e,r=0){if(!a.index){const n=a.attributes.position.count,c=new Uint16Array(n);for(let d=0;d<n;d++)c[d]=d;a.setIndex(new K(c,1))}a.deleteAttribute("uv");const s=new Float32Array(a.attributes.position.count*2);for(let n=0;n<s.length;n+=2)s[n]=e,s[n+1]=r;a.setAttribute("optics",new K(s,2)),this.geometries.push(a)}mesh(a){const e=Fe(this.geometries);return this.geometries.length=0,new Re(e,a)}}function g(t,a,e,r=0,s=0){const n=new $,c=r-t/2,d=r+t/2,u=s-a/2,f=s+a/2;return n.moveTo(c+e,f),n.lineTo(d-e,f),n.quadraticCurveTo(d,f,d,f-e),n.lineTo(d,u+e),n.quadraticCurveTo(d,u,d-e,u),n.lineTo(c+e,u),n.quadraticCurveTo(c,u,c,u+e),n.lineTo(c,f-e),n.quadraticCurveTo(c,f,c+e,f),n}function Q(t,a,e){const r=new ke;return r.absarc(t,a,e,0,2*Math.PI),r}function x(t,a,e,r,s=8){return new Se(t,{depth:e-2*r,bevelSize:r,bevelThickness:r,bevelSegments:r<.32?2:3,bevelEnabled:r>0,curveSegments:s}).translate(0,0,a-e/2+r)}function y(t,a,e,r,s,n=72){const c=r/2,d=s,u=d*.28,f=[[a-d,-c],[a-u,-c+u],[a,-c+d],[a,c-d],[a-u,c-u],[a-d,c],[a-d-u,c],[t+d+u,c],[t+d,c],[t+u,c-u],[t,c-d],[t,-c+d],[t+d,-c],[a-d,-c]].map(([h,p])=>new ee(h,p)),i=Math.min(n,Math.ceil(14+a*6));return new Ae(f,i).rotateX(Math.PI/2).translate(0,0,e)}function be(t,a,e,r){const s=(t+a)/2,n=e-6.2,c=[[a-.3,n],[a,n+.3],[a,e-r-.2],[a-.18,e-r],[s+.14,e],[s-.14,e],[t+.18,e-r],[t,e-r-.2],[t,n+.3],[t+.3,n],[a-.3,n]].map(([u,f])=>new ee(u,f)),d=new Ae(c,24).rotateX(Math.PI/2).toNonIndexed();return d.computeVertexNormals(),d}function X(t,a){for(const e of G)t.holes.push(Q(e*23.6,-26.8,2.45+a)),t.holes.push(g(3.75+2*a,5.2+2*a,1+a,e*12.1,-26.3));t.holes.push(g(11.8+2*a,4.35+2*a,.65+a,0,-27.1))}function xe(t,a,e,r){t.add(y(1.64,2.42,5.79,.74,.24,36).translate(a,e,0),M,6),t.add(y(1.35,1.78,5.94,.31,.09,36).translate(a,e,0),O),t.add(y(.02,1.49,5.95,.62,.28,40).translate(a,e,0),T);for(let s=0;s<2;s++)t.add(new k(1.7,.32,.04).rotateZ(r+s*Math.PI/2).translate(a,e,6.27),Y)}function ye(t,a){const e=new $,r=-t/2,s=t/2,n=8.58;return e.absarc(0,0,n+a,r,s),e.absarc(n*Math.cos(s),n*Math.sin(s),a,s,s+Math.PI),e.absarc(0,0,n-a,s,r,!0),e.absarc(n*Math.cos(r),n*Math.sin(r),a,r+Math.PI,r+Math.PI*2),e}function we(t,a){const e=new J;e.add(y(12,t,0,5.75,.45,120),Ve,t-12),e.add(y(t-.25,t+.03,2.85,.32,.09,120),O),e.add(y(t+.08,t+.84,0,6.7,.28,120),M,8),e.add(be(10.75,12.65,3.56,.38),j,12),e.add(y(10.5,10.84,3.41,.34,.09),T),e.add(be(6.55,10.56,3.3,.72),j,15),e.add(y(5.74,7.15,.09,7.52,.51,96),M,9),e.add(y(5.73,6.12,3.67,.37,.12),T);for(let r=0;r<6;r++){const s=Math.PI*r/3;if(e.add(x(g(1.72,2.15,.48,0,5.32),0,7.28,.36,4).rotateZ(s),j,11),e.add(x(g(1.34,1.66,.31,0,5.13),3.67,.22,.09,3).rotateZ(s),T),r%2)e.add(x(ye(.62,.43),3.39,.22,.09,4).rotateZ(s),T),e.add(x(ye(.62,.32),3.51,.04,0,4).rotateZ(s),O);else for(let n=-1;n<=1;n++)e.add(new k(n===0?1.62:1,.22,.07).translate(8.79,0,3.34).rotateZ(s+.116*n),T)}return e.mesh(a)}function We(t,a){const e=new J,r=new J,s=g(98.5,62,3.1),n=g(98.2,61.7,3);X(s,.68),X(n,.87);for(const l of G)s.holes.push(Q(l*20.8,2,8.36)),n.holes.push(Q(l*20.8,2,8.56));const c=g(99,62.5,3.3);c.holes.push(g(95.9,59.4,2.2));for(const l of G)e.add(x(c,l*2.1,4.19,.49),M,12);const d=g(99.76,63.26,3.78);d.holes.push(g(98.4,61.9,3.15)),e.add(x(d,0,.18,.05),T);for(const l of[-27,-15.6,0,15.6,27]){const o=l===0?13.2:8.4,b=g(o+.8,7.8,.95);b.holes.push(g(o,6.7,.64)),e.add(x(b,0,.56,.16,4).rotateX(Math.PI/2).translate(l,-31.73,0),T),e.add(x(g(o,6.74,.64),0,.12,0,4).rotateX(Math.PI/2).translate(l,-31.8,0),V),e.add(new k(o-.72,.09,.47).translate(l,-31.91,-1.7),T)}e.add(new k(6.5,.16,3.1).translate(0,-31.9,.63),O);const u=g(90.2,42.8,4.8,0,2.1);u.holes.push(g(89.7,42.3,4.55,0,2.1)),e.add(x(u,-2.6,1.4,.21),M,6);for(const l of G){for(const w of G){const P=l*45.28,S=w*27.12;e.add(y(1.1,3.1,0,8.05,.65,40).translate(P,S,0),M,11),xe(r,P,S,l*.5+w*.86)}for(const w of[11.2,32])e.add(x(g(.38,5.46,.18,l*w,26.88),0,7.6,.13,3),M,6);e.add(x(g(10,1.2,.55,l*36.9,29.3),0,7,.19),M,8);for(let w=0;w<7;w++)e.add(new k(.64,.39,7.72).translate(l*48.95,w*1.13-3.4,0),T);const o=l*39.45,b=-23.24;e.add(y(.3,3.12,0,7.78,.59,48).translate(o,b,0),M,7),e.add(y(.12,1.81,3.8,.32,.14,36).translate(o,b,0),T),e.add(y(.16,.64,3.97,.13,.054,22).translate(o,b,0),Y),e.add(y(2.86,3.19,3.67,.46,.13,40).translate(o,b,0),O);const L=l<0?.129:.225;e.add(new k(.38,24.2,5.6).rotateZ(l*L).translate(o+l*(3.18-Math.sin(L)*12.1),b+11.56,0),V),e.add(new k(9.1,.32,5.5).rotateZ(l*.36).translate(l*35.28,-27.84,0),V),e.add(new k(30.96,.33,5.5).translate(l*15.47,-29.43,0),V);for(const w of[9,16.4,28.65])e.add(x(g(.5,7.6,.2,l*w,-25.3),0,7.5,.16,3),M,11)}const f=new $;f.moveTo(-33.97,-31),f.lineTo(-30.35,-20.46),f.quadraticCurveTo(-30,-19.24,-28.8,-19.24),f.lineTo(28.8,-19.24),f.quadraticCurveTo(30,-19.24,30.35,-20.46),f.lineTo(33.97,-31),f.closePath(),X(f,.64),r.add(x(f,6.45,1.34,.63,10),ve,9);for(const l of G){r.add(y(2.45,3.35,6.97,.67,.29,48).translate(l*23.6,-26.8,0),D);const o=g(5.31,6.78,1.71,l*12.1,-26.3);o.holes.push(g(4.25,5.7,1.25,l*12.1,-26.3)),r.add(x(o,7.08,.42,.16,5),D)}const i=g(13.2,5.78,1.2,0,-27.1);i.holes.push(g(12.2,4.75,.95,0,-27.1)),r.add(x(i,7.08,.42,.16,4),D),xe(r,0,-14.28,.44);for(let l=-7;l<=7;l++){const o=l%5===0?1.55:.78;r.add(new k(.135,o,.025).translate(l*1.18,-21.9+o/2,7.13),Y)}const h=[we(18.52,t),we(16.12,t)];h.forEach((l,o)=>l.position.set(G[o]*20.8,2,0)),e.add(x(s,-4.9,1.8,.72,16),Ne,9),r.add(x(n,4.95,1.9,.88,16),ve,3.6);const p=e.mesh(t);return p.renderOrder=1,{body:p,cover:r.mesh(a),reels:h}}const qe=`
  attribute vec2 optics;
  varying vec3 vLocal, vEye, vNormal;
  varying vec2 vOptics;
  varying float vSlope;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.);
    vLocal = position;
    vEye = eye.xyz;
    vNormal = normalMatrix * normal;
    vOptics = optics;
    vSlope = 1. - abs(normal.z);
    gl_Position = projectionMatrix * eye;
  }
`,Ze=`
  uniform sampler2D uWord, uInside, uPrint;
  uniform vec4 uWordRect, uInk;
  uniform vec2 uSize;
  uniform mat3 normalMatrix;
  varying vec3 vLocal, vEye, vNormal;
  varying vec2 vOptics;
  varying float vSlope;

  // The studio is a set of broad diffusers, narrow white strips and black
  // flags at different angles. All reflections stay in camera space.
  float band(float p, float width, float fade) {
    return 1. - smoothstep(width, width + fade, abs(p));
  }
  vec3 studio(vec3 r) {
    float s = dot(r, vec3(.82, -.31, -.48));
    float t = dot(r, vec3(-.38, .9, .22));
    vec3 light = mix(vec3(.17,.21,.28), vec3(.85,.89,.94), .5 + r.y * .5);
    light += vec3(.3,.27,.25) * band(t + .49,.13,.14);
    light *= 1. - .96 * band(s + .49,.12,.052);
    light *= 1. - .94 * band(t + .18,.064,.023);
    light *= 1. - .91 * band(t - .76,.073,.054);
    light += vec3(1.28,1.38,1.49) * band(s + .29,.009,.027);
    light += vec3(.75,.86,.96) * band(t - .07,.055,.12);
    light += vec3(1.27,1.18,1.11) * band(s - .62,.052,.044);
    light += vec3(.98,1.,1.12) * band(t + .68,.014,.017);
    return light;
  }

  vec3 shoulder(vec3 c) {
    vec3 high = max(c - .885, 0.);
    return min(c, .885) + high / (1. + 8.7 * high);
  }

  float wordAt(vec2 uv) {
    return texture2D(uWord, (uv - uWordRect.xy) / uWordRect.zw).a * uInk.a;
  }

  // Reconstruct the colour over a neutral reference. Alpha here measures
  // how much of the real page can pass through both panes without a glyph.
  const vec3 paper = vec3(.88,.895,.94);
  vec4 transmit(vec2 uv, bool lid) {
    float ink = wordAt(uv);
    vec4 core = lid ? texture2D(uInside, uv) : vec4(0.);
    return vec4(core.rgb + mix(paper, uInk.rgb, ink) * (1. - core.a),
                (1. - core.a) * (1. - ink));
  }

  // Outward direction and signed distance along the rounded perimeter.
  vec3 rimAt(vec2 p, vec2 halfSize, float r) {
    vec2 d = max(abs(p) - halfSize + r, 0.);
    float len = length(d);
    return vec3(sign(p) * d / max(len, .001), len - r);
  }

  void main() {
    float part = floor(vOptics.x + .5);
    bool lid = part == 5.;
    bool plate = lid || part == 0.;
    bool spool = part == 2. || part == 4.;
    vec2 p = vLocal.xy;
    vec3 n = normalize(vNormal);
    vec3 ray = normalize(vEye);
    vec2 uv = gl_FragCoord.xy / uSize;
    float slope = clamp(vSlope, 0., 1.);
    float edge = smoothstep(.01, .72, slope);

    if (part == 3. || part >= 6.) {
      vec3 env = studio(reflect(ray, n));
      vec3 silver = vec3(.25,.27,.31) + min(env,1.6) * .61;
      if (part == 3. && vLocal.z > 6.) {
        vec2 center = abs(p.y) > 21. ? sign(p) * vec2(45.28,27.12) : vec2(0.,-14.28);
        float cut = dot(p - center, vec2(.75,-.66)) + ray.x;
        silver += .3 * band(cut + .65, .15, .3) - .19 * band(cut - .94, .15, .41);
      }
      if (part == 6.) silver = vec3(.125,.134,.18) + .065 * env;
      if (part == 7.) silver = .23 * env + vec3(.09,.10,.16);
      if (part == 8.) {
        float glint = .33 * band(vLocal.z + .38,.06,1.72);
        silver = vec3(.12,.14,.21) + .066 * env + glint;
      }
      if (part == 9.) silver = vec3(.305,.33,.41) + .49 * env + .19 * edge;
      gl_FragColor = vec4(shoulder(silver), 1.);
      return;
    }

    // The broad pressed shoulders lead into the modelled bevels. Bend the
    // normal in object space so light and type move together as the case tips.
    float path = vOptics.y;
    float facet = edge, frame = 0., inset = 0., spindle = 0.;
    float radius = p.x < 0. ? 19.36 : 16.96;
    vec2 fold = vec2(0.);
    vec2 radial = vec2(0.);
    if (plate) {
      vec3 rail = rimAt(p, vec2(48.6,30.4), 3.25);
      vec3 windowRim = rimAt(p - vec2(0.,2.65), vec2(45.52,20.81), 4.2);
      frame = abs(rail.z);
      inset = windowRim.z;
      vec2 spoke = p - vec2(sign(p.x) * 20.8, 2.);
      spindle = length(spoke);
      vec2 axis = spoke / max(spindle, 1.);
      float bevel = band(rail.z + 1.08, .99, .36);
      float lip = band(inset - .26, .48, .46);
      float collar = band(spindle - 9.43, .67, 1.52);
      float slopeOut = .24 * (rail.z + 1.08) + .29 * smoothstep(-1.26,-1.15,rail.z);
      vec2 bend = rail.xy * bevel * slopeOut - windowRim.xy * lip * .34;
      bend += axis * collar * (.24 * (spindle - 9.43) - .19);
      fold = rail.xy * bevel * (rail.z + 1.08) + windowRim.xy * lip * inset;
      fold += axis * collar * (spindle - 9.43);
      facet = max(edge, max(bevel, max(.68 * lip, .82 * collar)));
      path += 2.4 * smoothstep(-.42,.55,inset) + 4.3 * bevel + 2.4 * lip;
      if (lid) {
        path += 1.7 * collar + .42 * cos(.19 * p.y - .043 * p.x);
      } else {
        float flange = band(spindle - radius, .45, 4.1);
        bend += axis * flange * .37;
        bend.x += .12 * cos(p.y * .22 + p.x * .08);
        path += 4. * flange + 3.2 * band(p.y + 15., .4, 2.9);
      }
      n = normalize(n + normalMatrix * vec3(bend * (1. - edge), 0.));
    } else if (spool) {
      radius = length(p);
      vec2 axis = p / max(radius, 1.);
      radial = (normalMatrix * vec3(axis, 0.)).xy;
      if (part == 4.) {
        // The clear flange bows across the radial width of the wound film.
        float across = (radius - 12.) / vOptics.y - .5;
        fold = axis * across * vOptics.y;
        n = normalize(n + normalMatrix * vec3(axis * across * (1. - edge), 0.));
        facet = max(edge, .28 + 1.3 * abs(across));
        path += 6.;
      } else {
        fold = axis * (radius - (radius < 7. ? 5.32 : radius < 10.7 ? 8.55 : 11.7));
        facet = max(edge, .86);
      }
    }

    vec3 r = reflect(ray, n);
    vec3 env = min(studio(r), vec3(1.47));
    float ndv = clamp(-dot(n, ray), 0., 1.);
    float grazing = pow(1. - ndv, 3.);
    vec3 bent = refract(ray, n, .665);
    vec2 travel = bent.xy / max(.28, -bent.z) - ray.xy / -ray.z;
    vec2 scale = (240. / -vEye.z) / vec2(132.,106.);
    vec2 shift = travel * scale * path;
    vec2 hit = uv + shift;
    vec4 imageA = transmit(hit, lid);
    vec3 glass = imageA.rgb;
    float clarity = imageA.a;
    // On the reels, spend the second sample on the nearly parallel flange
    // behind the cuts. Fine strokes stay continuous through the silver film.
    float flangeInk = 0.;
    if (facet > .01) {
      if (spool) {
        vec2 axis = normalMatrix[2].xy;
        vec2 offset = -3.2 * (axis + ray.xy) - .85 * (n.xy - axis);
        flangeInk = wordAt(uv + scale * offset);
      } else {
        vec2 spread = clamp(shift * .058, -scale * .29, scale * .29);
        vec4 imageB = transmit(hit + spread, lid);
        glass = mix(glass, imageB.rgb, vec3(.07,.26,.56));
        clarity = min(clarity, imageB.a);
      }
      // Reverse the distance across each cut on the reflected path.
      vec2 mirror = r.xy * (path + 3.) - 2. * (normalMatrix * vec3(fold, 0.)).xy;
      float echo = wordAt(uv + mirror * scale) * facet;
      glass = mix(glass, uInk.rgb * .57, (spool ? .55 : .83) * echo);
      clarity *= 1. - echo;
    }

    // In the dark flags keep reflected ink black. Only a strip light
    // crossing the cut can wash out a stroke or light up the side wall.
    float flag = 1. - smoothstep(.08,.44,env.g);
    float strip = smoothstep(.9,1.45,env.g);
    float loss = .009 * length(travel) * path + .105 * edge;
    glass *= exp(-vec3(1.22,.87,.52) * loss);
    glass *= 1. - facet * (.47 * flag + .17 * band(slope - .32,.035,.17));
    float reflectance = .024 + .31 * edge + .29 * grazing + facet * (.11 + .31 * strip);
    glass = mix(glass, env, min(.9, reflectance));

    if (part == 1. && (abs(p.x) > 46. || abs(p.y) > 29.)) {
      // Thin internal returns and a dark reflected flag on the edge face.
      float z = vLocal.z;
      glass *= 1. - .58 * band(z + 2.96, .11, .56) * edge;
      glass += .27 * band(z - 2.8 + r.y, .13, .46) * edge;
    }
    if (plate) {
      float contour = dot(r, vec3(.82,-.31,-.48));
      if (!lid) {
        // Contact shadows on the rear wall and the moulded light guide.
        float ao = .25 * band(spindle - radius - .45,.42,2.5);
        ao += .17 * band(spindle - 7.8,.41,1.);
        ao += .27 * band(frame, .14, 2.8);
        ao += .27 * band(length(abs(p) - vec2(45.28,27.12)) - 3.,.1,1.2);
        glass = mix(glass, vec3(.12,.15,.21), min(ao, .8));
        glass += .16 * band(spindle - radius - 1., .12, .64);
      } else {
        // A broad softbox reflected on the face, with a narrow edge to it.
        float flare = .105 * band(contour + .235,.004,.059);
        flare += .21 * band(contour + .197,.001,.007);
        flare += .08 * band(contour - .094,.019,.11);
        flare += .055 * band((p.y + p.x * .32) * .04 - .43 + ray.x, .014, .24);
        glass *= 1. - .12 * band(spindle - 8.53,.05,.68);
        glass *= 1. - .07 * band(17.5 + p.y, .17, 1.87);
        glass = mix(glass, vec3(1.,1.02,1.05), flare * (1. - facet));
        glass *= 1. - .38 * band(frame,.044,.16);
        glass += .27 * band(frame - .31,.042,.13);
        glass *= 1. - .28 * band(inset,.042,.13);
        glass += .21 * band(inset + .23,.065,.12);
        if (p.y > 23. && p.y < 31.) {
          float a = texture2D(uPrint, vec2(.5 + p.x / 100., (p.y - 23.) / 8.)).a;
          vec3 ink = mix(vec3(.09,.10,.14), vec3(1.), 1. - smoothstep(.43,.49,glass.g));
          glass = mix(glass, ink, a * .96);
          clarity *= 1. - a;
        }
      }
    } else if (part == 4.) {
      // Satin tape: stationary strip lights sweep the turning, grooved foil.
      float groove = cos(radius * 11.) * (1. - smoothstep(1.9, 3.9, fwidth(radius) * 11.));
      float phi = atan(radial.y, radial.x) * 2. - 1.45 + r.x * .65;
      float silk = .47 + .29 * sin(phi) + .17 * cos(phi * 3. + 1.1) + .071 * groove;
      vec3 foil = mix(vec3(.095,.13,.19), vec3(.79,.84,.91), silk);
      foil += vec3(.55,.61,.66) * pow(abs(cos(phi + .45)), 13.);
      foil += vec3(.33,.29,.26) * pow(abs(sin(phi - .09)), 23.);
      foil *= 1. - .43 * band(radius - 12., .42, 1.4);
      glass = mix(glass, foil, .7 - .32 * facet);
      glass *= 1. - edge * (.19 + .41 * band(vLocal.z + 1.79, .22, .89));
    } else if (part == 2.) {
      float side = dot(radial, vec2(.87,-.49));
      glass *= mix(vec3(.54,.64,.76), vec3(.98,.99,1.), .5 + .5 * side);
      glass += vec3(.17,.22,.25) * band(side + r.y * .24, .018,.14);
      glass *= 1. - .38 * band(radius - 9.86,.051,.24);
    }
    if (spool) {
      float transmission = .73 - .24 * edge - .19 * strip;
      glass = mix(glass, uInk.rgb * .68, transmission * flangeInk);
    }
    glass = shoulder(glass);
    // Leave the page grid visible in clear regions. Both passes store
    // premultiplied colour. Block the original DOM stroke under a bent one.
    float passthrough = 0.;
    if (plate) {
      passthrough = clarity * (1. - wordAt(uv)) * (lid ? .9 : .74);
      passthrough *= (1. - .87 * facet) * smoothstep(.48,.83,glass.g);
    }
    gl_FragColor = vec4(clamp(glass - paper * passthrough, 0., 1. - passthrough), 1. - passthrough);
  }
`;function _(t,a){const e=document.createElement("canvas");e.width=t,e.height=a;const r=e.getContext("2d");if(!r)throw new Error("Canvas 2D unavailable");const s=new Pe(e);return s.generateMipmaps=!1,s.minFilter=Ue,{ctx:r,texture:s}}function Te(t){t.clearRect(0,0,1600,128),t.textBaseline="middle",t.textAlign="center",t.letterSpacing="0px",t.font='500 65px "Inter Tight Variable", sans-serif',t.fillText("A",194,64),t.font='550 54px "Inter Tight Variable", sans-serif',t.letterSpacing="8px",t.fillText("HSIN",804,64,208),t.letterSpacing="2px",t.font='500 45px "Inter Tight Variable", sans-serif',t.fillText("C-90",1360,64)}function _e(t,a){const e=document.createElement("canvas"),r=e.getContext("webgl2",{alpha:!0,antialias:!0});if(!r)return;const s=matchMedia("(pointer: coarse)"),n=s.matches?_(1152,512):_(1792,768),c=_(1600,128),d=new Ie({canvas:e,context:r,alpha:!0,antialias:!0});d.outputColorSpace=Ge;const u=new Be(1,1,{samples:s.matches?0:2}),f=new pe,i=new pe;i.background=u.texture;const h=new Ce(360/Math.PI*Math.atan(53/240),132/106,150,320);h.position.z=240;const p=new me(.14,.137,.17,0),l=new me(0,0,1,1),o=new ee;function b(m){return new He({uniforms:{uWord:{value:n.texture},uInside:{value:m?u.texture:null},uPrint:{value:c.texture},uSize:{value:o},uWordRect:{value:l},uInk:{value:p}},vertexShader:qe,fragmentShader:Ze})}const L=b(!1),w=b(!0),{body:P,reels:S,cover:te}=We(L,w);f.add(P,...S),i.add(te);const ae=t.closest(".th-intro"),A=ae?.querySelector(".th-word"),F=t.querySelector("svg"),re=()=>Number(ae?.style.getPropertyValue("--exit"))||0,R=new Le(0,0,re()),oe=R.clone(),ne=R.clone();let U=!0,se=0,H=0,ie=0,W=0,le=0,ce=!1;d.debug.onShaderError=()=>{ce=!0};function de(m){m.pointerType!=="touch"&&(R.x=2*m.clientX/window.innerWidth-1,R.y=1-2*m.clientY/window.innerHeight)}function N(){R.x=R.y=0}function q(){if(!U)return;const m=Math.min(2,Math.max(1.45,devicePixelRatio)),v=Math.max(1,Math.round(Math.min(t.clientWidth*m,s.matches?900:1536)));if(v!==o.x&&(o.set(v,Math.round(v*106/132)),d.setSize(o.x,o.y,!1),u.setSize(o.x,o.y)),A){const E=getComputedStyle(A),I=E.color.match(/[\d.]+/g)?.map(Number);I&&p.set(I[0]/255,I[1]/255,I[2]/255,p.w);const C=parseFloat(E.width)||A.offsetWidth,z=parseFloat(E.height)||A.offsetHeight;Oe(n.ctx,E,A.textContent?.trim()??"",C,z),n.texture.needsUpdate=!0}}function Me(){if(!A)return;const m=A.getBoundingClientRect(),v=t.getBoundingClientRect();if(p.w=Number(getComputedStyle(A).opacity),!v.width||!v.height||!m.width||!m.height){p.w=0;return}l.set((m.left-v.left)/v.width,(v.bottom-m.bottom)/v.height,m.width/v.width,m.height/v.height)}function ue(m){if(!U||(se=requestAnimationFrame(ue),m-H<(s.matches?32:16)&&H))return;const v=H?Math.min(.075,(m-H)/1e3):0;H=m,ie+=v,R.z=re(),oe.lerp(R,1-Math.exp(-v*16)),ne.lerp(oe,1-Math.exp(-v*8));const{x:E,y:I,z:C}=ne,z=ie*.98,Ee=Math.sin(z)+.16*Math.sin(2*z-.6),fe=Math.sin(z-1.18);f.rotation.set(-.383-I*.102+.042*Math.sin(z-.58)-1.02*C,.305+E*.135+.047*Math.sin(z*.63+.38)-.22*C,.337+E*.025+.019*fe-.115*C,"ZXY"),f.position.set(.7+E*.84+.4*fe,1.1+1.58*Ee+.54*I,1.6*Math.sin(z-.85)),i.position.copy(f.position),i.quaternion.copy(f.quaternion),W+=((a()?3.7:0)-W)*(1-Math.exp(-v*6)),le+=W*v;const he=le+2.1*C+.13*E+.046*Math.sin(z-1.55);S[0].rotation.z=-he,S[1].rotation.z=.51-he*18.52/16.12;try{Me(),d.setRenderTarget(u),d.render(f,h),d.setRenderTarget(null),d.render(i,h),(ce||r?.isContextLost())&&B()}catch{B()}}const Z=new ResizeObserver(q);function B(){if(U){U=!1,cancelAnimationFrame(se),Z.disconnect(),window.removeEventListener("pointermove",de),window.removeEventListener("blur",N),document.removeEventListener("pointerleave",N),e.removeEventListener("webglcontextlost",B);for(const m of[P,...S,te])m.geometry.dispose();for(const m of[L,w,u,n.texture,c.texture,d])m.dispose();e.remove(),F&&(F.style.visibility=""),r?.isContextLost()||d.forceContextLoss()}}try{e.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none",e.addEventListener("webglcontextlost",B),t.append(e),Te(c.ctx),q(),Z.observe(t),A&&Z.observe(A),document.fonts.ready.then(()=>{U&&(Te(c.ctx),c.texture.needsUpdate=!0,q())}),window.addEventListener("pointermove",de,{passive:!0}),window.addEventListener("blur",N),document.addEventListener("pointerleave",N),F&&(F.style.visibility="hidden"),ue(performance.now())}catch{B()}return B}export{_e as mountCrystal};
