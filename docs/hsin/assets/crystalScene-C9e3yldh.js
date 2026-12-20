import{BufferGeometry as ze,BufferAttribute as _,BoxGeometry as M,Shape as J,Path as Se,Mesh as ke,ExtrudeGeometry as Re,Vector2 as Q,LatheGeometry as Ae,WebGLRenderer as Ie,LinearSRGBColorSpace as Be,WebGLRenderTarget as Ge,Scene as me,PerspectiveCamera as Ce,Vector3 as Le,CanvasTexture as Pe,LinearFilter as Ue,ShaderMaterial as He,Vector4 as pe}from"./three.module-DECzateg.js";function Oe(t,a=!1){const e=t[0].index!==null,r=new Set(Object.keys(t[0].attributes)),s=new Set(Object.keys(t[0].morphAttributes)),o={},c={},l=t[0].morphTargetsRelative,u=new ze;u.morphTargetsRelative=l;let f=0;for(let i=0;i<t.length;++i){const h=t[i];let m=0,d=0;if(e!==(h.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const n in h.attributes){if(!r.has(n))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+'. All geometries must have compatible attributes; make sure "'+n+'" attribute exists among all geometries, or in none of them.'),null;o[n]===void 0&&(o[n]=[]),o[n].push(h.attributes[n]),m++}if(m!==r.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". Make sure all geometries have the same number of attributes."),null;if(l!==h.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const n in h.morphAttributes){if(!s.has(n))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+".  .morphAttributes must be consistent throughout all geometries."),null;if(h.morphAttributes[n].length!==t[0].morphAttributes[n].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+'. All geometries must have the same number of morph targets for the "'+n+'" morph attribute.'),null;c[n]===void 0&&(c[n]=[]),c[n].push(h.morphAttributes[n]),d++}if(d!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". Make sure all geometries have the same number of morph attributes."),null;if(a){let n;if(e)n=h.index.count;else if(h.attributes.position!==void 0)n=h.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". The geometry must have either an index or a position attribute"),null;u.addGroup(f,n,i),f+=n}}if(e){let i=0;const h=[];for(let m=0;m<t.length;++m){const d=t[m].index;for(let n=0;n<d.count;++n)h.push(d.getX(n)+i);i+=t[m].attributes.position.count}u.setIndex(h)}for(const i in o){const h=ge(o[i]);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+i+" attribute."),null;u.setAttribute(i,h)}for(const i in c){const h=c[i][0].length;if(h!==0){u.morphAttributes=u.morphAttributes||{},u.morphAttributes[i]=[];for(let m=0;m<h;++m){const d=[];for(let b=0;b<c[i].length;++b)d.push(c[i][b][m]);const n=ge(d);if(!n)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+i+" morphAttribute."),null;u.morphAttributes[i].push(n)}}}return u}function ge(t){let a,e,r,s=-1,o=0;for(let f=0;f<t.length;++f){const i=t[f];if(a===void 0&&(a=i.array.constructor),a!==i.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=i.itemSize),e!==i.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(r===void 0&&(r=i.normalized),r!==i.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=i.gpuType),s!==i.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;o+=i.count*e}const c=new a(o),l=new _(c,e,r);let u=0;for(let f=0;f<t.length;++f){const i=t[f];if(i.isInterleavedBufferAttribute){const h=u/e;for(let m=0,d=i.count;m<d;m++)for(let n=0;n<e;n++){const b=i.getComponent(m,n);l.setComponent(m+h,n,b)}}else c.set(i.array,u);u+=i.count*e}return s!==void 0&&(l.gpuType=s),l}const We=0,A=1,D=2,T=3,Fe=4,ve=5,$=6,P=7,F=8,Z=9,R=[-1,1];class K{geometries=[];add(a,e,r=0){if(!a.index){const o=a.attributes.position.count,c=new Uint16Array(o);for(let l=0;l<o;l++)c[l]=l;a.setIndex(new _(c,1))}a.deleteAttribute("uv");const s=new Float32Array(a.attributes.position.count*2);for(let o=0;o<s.length;o+=2)s[o]=e,s[o+1]=r;a.setAttribute("optics",new _(s,2)),this.geometries.push(a)}mesh(a){const e=Oe(this.geometries);return this.geometries.length=0,new ke(e,a)}}function g(t,a,e,r=0,s=0){const o=new J,c=r-t/2,l=r+t/2,u=s-a/2,f=s+a/2;return o.moveTo(c+e,f),o.lineTo(l-e,f),o.quadraticCurveTo(l,f,l,f-e),o.lineTo(l,u+e),o.quadraticCurveTo(l,u,l-e,u),o.lineTo(c+e,u),o.quadraticCurveTo(c,u,c,u+e),o.lineTo(c,f-e),o.quadraticCurveTo(c,f,c+e,f),o}function Y(t,a,e){const r=new Se;return r.absarc(t,a,e,0,2*Math.PI),r}function x(t,a,e,r,s=8){return new Re(t,{depth:e-2*r,bevelSize:r,bevelThickness:r,bevelSegments:r<.32?2:3,bevelEnabled:r>0,curveSegments:s}).translate(0,0,a-e/2+r)}function y(t,a,e,r,s,o=72){const c=r/2,l=s,u=l*.28,f=[[a-l,-c],[a-u,-c+u],[a,-c+l],[a,c-l],[a-u,c-u],[a-l,c],[a-l-u,c],[t+l+u,c],[t+l,c],[t+u,c-u],[t,c-l],[t,-c+l],[t+l,-c],[a-l,-c]].map(([h,m])=>new Q(h,m)),i=Math.min(o,Math.ceil(14+a*6));return new Ae(f,i).rotateX(Math.PI/2).translate(0,0,e)}function be(t,a,e,r){const s=(t+a)/2,o=e-6.2,c=[[a-.3,o],[a,o+.3],[a,e-r-.2],[a-.18,e-r],[s+.14,e],[s-.14,e],[t+.18,e-r],[t,e-r-.2],[t,o+.3],[t+.3,o],[a-.3,o]].map(([u,f])=>new Q(u,f)),l=new Ae(c,24).rotateX(Math.PI/2).toNonIndexed();return l.computeVertexNormals(),l}function j(t,a){for(const e of R)t.holes.push(Y(e*23.6,-26.8,2.45+a)),t.holes.push(g(3.75+2*a,5.2+2*a,1+a,e*12.1,-26.3));t.holes.push(g(11.8+2*a,4.35+2*a,.65+a,0,-27.1))}function xe(t,a,e,r){t.add(y(1.64,2.42,5.79,.74,.24,36).translate(a,e,0),A,6),t.add(y(1.35,1.78,5.94,.31,.09,36).translate(a,e,0),P),t.add(y(.02,1.49,5.95,.62,.28,40).translate(a,e,0),T);for(let s=0;s<2;s++)t.add(new M(1.7,.32,.04).rotateZ(r+s*Math.PI/2).translate(a,e,6.27),$)}function ye(t,a){const e=new J,r=-t/2,s=t/2,o=8.58;return e.absarc(0,0,o+a,r,s),e.absarc(o*Math.cos(s),o*Math.sin(s),a,s,s+Math.PI),e.absarc(0,0,o-a,s,r,!0),e.absarc(o*Math.cos(r),o*Math.sin(r),a,r+Math.PI,r+Math.PI*2),e}function we(t,a){const e=new K;e.add(y(12,t,0,5.75,.45,120),Fe,t-12),e.add(y(t-.25,t+.03,2.85,.32,.09,120),P),e.add(y(t+.08,t+.84,0,6.7,.28,120),A,8),e.add(be(10.75,12.65,3.56,.38),D,12),e.add(y(10.5,10.84,3.41,.34,.09),T),e.add(be(6.55,10.56,3.3,.72),D,15),e.add(y(5.74,7.15,.09,7.52,.51,96),A,9),e.add(y(5.73,6.12,3.67,.37,.12),T);for(let r=0;r<6;r++){const s=Math.PI*r/3;if(e.add(x(g(1.72,2.15,.48,0,5.32),0,7.28,.36,4).rotateZ(s),D,11),e.add(x(g(1.34,1.66,.31,0,5.13),3.67,.22,.09,3).rotateZ(s),T),r%2)e.add(x(ye(.62,.43),3.39,.22,.09,4).rotateZ(s),T),e.add(x(ye(.62,.32),3.51,.04,0,4).rotateZ(s),P);else for(let o=-1;o<=1;o++)e.add(new M(o===0?1.62:1,.22,.07).translate(8.79,0,3.34).rotateZ(s+.116*o),T)}return e.mesh(a)}function Ne(t,a){const e=new K,r=new K,s=g(98.5,62,3.1),o=g(98.2,61.7,3);j(s,.68),j(o,.87);for(const d of R)s.holes.push(Y(d*20.8,2,8.36)),o.holes.push(Y(d*20.8,2,8.56));const c=g(99,62.5,3.3);c.holes.push(g(95.9,59.4,2.2));for(const d of R)e.add(x(c,d*2.1,4.19,.49),A,12);const l=g(99.76,63.26,3.78);l.holes.push(g(98.4,61.9,3.15)),e.add(x(l,0,.18,.05),T);for(const d of[-27,-15.6,0,15.6,27]){const n=d===0?13.2:8.4,b=g(n+.8,7.8,.95);b.holes.push(g(n,6.7,.64)),e.add(x(b,0,.56,.16,4).rotateX(Math.PI/2).translate(d,-31.73,0),T),e.add(x(g(n,6.74,.64),0,.12,0,4).rotateX(Math.PI/2).translate(d,-31.8,0),F),e.add(new M(n-.72,.09,.47).translate(d,-31.91,-1.7),T)}e.add(new M(6.5,.16,3.1).translate(0,-31.9,.63),P);const u=g(90.2,42.8,4.8,0,2.1);u.holes.push(g(89.7,42.3,4.55,0,2.1)),e.add(x(u,-2.6,1.4,.21),A,6);for(const d of R){for(const w of R){const G=d*45.28,z=w*27.12;e.add(y(1.1,3.1,0,8.05,.65,40).translate(G,z,0),A,11),xe(r,G,z,d*.5+w*.86)}for(const w of[11.2,32])e.add(x(g(.38,5.46,.18,d*w,26.88),0,7.6,.13,3),A,6);e.add(x(g(10,1.2,.55,d*36.9,29.3),0,7,.19),A,8);for(let w=0;w<7;w++)e.add(new M(.64,.39,7.72).translate(d*48.95,w*1.13-3.4,0),T);const n=d*39.45,b=-23.24;e.add(y(.3,3.12,0,7.78,.59,48).translate(n,b,0),A,7),e.add(y(.12,1.81,3.8,.32,.14,36).translate(n,b,0),T),e.add(y(.16,.64,3.97,.13,.054,22).translate(n,b,0),$),e.add(y(2.86,3.19,3.67,.46,.13,40).translate(n,b,0),P);const B=d<0?.129:.225;e.add(new M(.38,24.2,5.6).rotateZ(d*B).translate(n+d*(3.18-Math.sin(B)*12.1),b+11.56,0),F),e.add(new M(9.1,.32,5.5).rotateZ(d*.36).translate(d*35.28,-27.84,0),F),e.add(new M(30.96,.33,5.5).translate(d*15.47,-29.43,0),F);for(const w of[9,16.4,28.65])e.add(x(g(.5,7.6,.2,d*w,-25.3),0,7.5,.16,3),A,11)}const f=new J;f.moveTo(-33.97,-31),f.lineTo(-30.35,-20.46),f.quadraticCurveTo(-30,-19.24,-28.8,-19.24),f.lineTo(28.8,-19.24),f.quadraticCurveTo(30,-19.24,30.35,-20.46),f.lineTo(33.97,-31),f.closePath(),j(f,.64),r.add(x(f,6.45,1.34,.63,10),ve,9);for(const d of R){r.add(y(2.45,3.35,6.97,.67,.29,48).translate(d*23.6,-26.8,0),Z);const n=g(5.31,6.78,1.71,d*12.1,-26.3);n.holes.push(g(4.25,5.7,1.25,d*12.1,-26.3)),r.add(x(n,7.08,.42,.16,5),Z)}const i=g(13.2,5.78,1.2,0,-27.1);i.holes.push(g(12.2,4.75,.95,0,-27.1)),r.add(x(i,7.08,.42,.16,4),Z),xe(r,0,-14.28,.44);for(let d=-7;d<=7;d++){const n=d%5===0?1.55:.78;r.add(new M(.135,n,.025).translate(d*1.18,-21.9+n/2,7.13),$)}const h=[we(18.52,t),we(16.12,t)];h.forEach((d,n)=>d.position.set(R[n]*20.8,2,0)),e.add(x(s,-4.9,1.8,.72,16),We,9),r.add(x(o,4.95,1.9,.88,16),ve,3.6);const m=e.mesh(t);return m.renderOrder=1,{body:m,cover:r.mesh(a),reels:h}}const Ve=`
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
`,qe=`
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
`;function X(t,a){const e=document.createElement("canvas");e.width=t,e.height=a;const r=e.getContext("2d");if(!r)throw new Error("Canvas 2D unavailable");const s=new Pe(e);return s.generateMipmaps=!1,s.minFilter=Ue,{ctx:r,texture:s}}function Te(t){t.clearRect(0,0,1600,128),t.textBaseline="middle",t.textAlign="center",t.letterSpacing="0px",t.font='500 65px "Inter Tight Variable", sans-serif',t.fillText("A",194,64),t.font='550 54px "Inter Tight Variable", sans-serif',t.letterSpacing="8px",t.fillText("HSIN",804,64,208),t.letterSpacing="2px",t.font='500 45px "Inter Tight Variable", sans-serif',t.fillText("C-90",1360,64)}function De(t,a,e){const r=getComputedStyle(a),s=a.offsetWidth,o=a.offsetHeight,c=a.textContent?.trim();if(t.clearRect(0,0,t.canvas.width,t.canvas.height),!c||!s||!o)return;const l=r.color.match(/[\d.]+/g)?.map(Number);l&&e.set(l[0]/255,l[1]/255,l[2]/255,1),t.save(),t.font=`${r.fontStyle} ${r.fontWeight} ${r.fontSize} ${r.fontFamily}`,t.letterSpacing=r.letterSpacing==="normal"?"0px":r.letterSpacing;const u=t.measureText(c);t.scale(t.canvas.width/(u.width||s),t.canvas.height/o);const f=(o+u.fontBoundingBoxAscent-u.fontBoundingBoxDescent)/2;t.fillText(c,0,f),t.restore()}function je(t,a){const e=document.createElement("canvas"),r=e.getContext("webgl2",{alpha:!0,antialias:!0});if(!r)return;const s=matchMedia("(pointer: coarse)"),o=s.matches?X(1152,512):X(1792,768),c=X(1600,128),l=new Ie({canvas:e,context:r,alpha:!0,antialias:!0});l.outputColorSpace=Be;const u=new Ge(1,1,{samples:s.matches?0:2}),f=new me,i=new me;i.background=u.texture;const h=new Ce(360/Math.PI*Math.atan(53/240),132/106,150,320);h.position.z=240;const m=new pe(.14,.137,.17,0),d=new pe(0,0,1,1),n=new Q;function b(p){return new He({uniforms:{uWord:{value:o.texture},uInside:{value:p?u.texture:null},uPrint:{value:c.texture},uSize:{value:n},uWordRect:{value:d},uInk:{value:m}},vertexShader:Ve,fragmentShader:qe})}const B=b(!1),w=b(!0),{body:G,reels:z,cover:ee}=Ne(B,w);f.add(G,...z),i.add(ee);const te=t.closest(".th-intro"),S=te?.querySelector(".th-word"),U=t.querySelector("svg"),ae=()=>Number(te?.style.getPropertyValue("--exit"))||0,E=new Le(0,0,ae()),re=E.clone(),oe=E.clone();let C=!0,ne=0,L=0,se=0,N=0,ie=0,le=!1;l.debug.onShaderError=()=>{le=!0};function ce(p){p.pointerType!=="touch"&&(E.x=2*p.clientX/window.innerWidth-1,E.y=1-2*p.clientY/window.innerHeight)}function H(){E.x=E.y=0}function V(){if(!C)return;const p=Math.min(2,Math.max(1.45,devicePixelRatio)),v=Math.max(1,Math.round(Math.min(t.clientWidth*p,s.matches?900:1536)));v!==n.x&&(n.set(v,Math.round(v*106/132)),l.setSize(n.x,n.y,!1),u.setSize(n.x,n.y)),S&&De(o.ctx,S,m),o.texture.needsUpdate=!0}function Me(){if(!S)return;const p=S.getBoundingClientRect(),v=t.getBoundingClientRect();if(m.w=Number(getComputedStyle(S).opacity),!v.width||!v.height||!p.width||!p.height){m.w=0;return}d.set((p.left-v.left)/v.width,(v.bottom-p.bottom)/v.height,p.width/v.width,p.height/v.height)}function de(p){if(!C||(ne=requestAnimationFrame(de),p-L<(s.matches?32:16)&&L))return;const v=L?Math.min(.075,(p-L)/1e3):0;L=p,se+=v,E.z=ae(),re.lerp(E,1-Math.exp(-v*16)),oe.lerp(re,1-Math.exp(-v*8));const{x:O,y:ue,z:W}=oe,k=se*.98,Ee=Math.sin(k)+.16*Math.sin(2*k-.6),fe=Math.sin(k-1.18);f.rotation.set(-.383-ue*.102+.042*Math.sin(k-.58)-1.02*W,.305+O*.135+.047*Math.sin(k*.63+.38)-.22*W,.337+O*.025+.019*fe-.115*W,"ZXY"),f.position.set(.7+O*.84+.4*fe,1.1+1.58*Ee+.54*ue,1.6*Math.sin(k-.85)),i.position.copy(f.position),i.quaternion.copy(f.quaternion),N+=((a()?3.7:0)-N)*(1-Math.exp(-v*6)),ie+=N*v;const he=ie+2.1*W+.13*O+.046*Math.sin(k-1.55);z[0].rotation.z=-he,z[1].rotation.z=.51-he*18.52/16.12;try{Me(),l.setRenderTarget(u),l.render(f,h),l.setRenderTarget(null),l.render(i,h),(le||r?.isContextLost())&&I()}catch{I()}}const q=new ResizeObserver(V);function I(){if(C){C=!1,cancelAnimationFrame(ne),q.disconnect(),window.removeEventListener("pointermove",ce),window.removeEventListener("blur",H),document.removeEventListener("pointerleave",H),e.removeEventListener("webglcontextlost",I);for(const p of[G,...z,ee])p.geometry.dispose();for(const p of[B,w,u,o.texture,c.texture,l])p.dispose();e.remove(),U&&(U.style.visibility=""),r?.isContextLost()||l.forceContextLoss()}}try{e.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none",e.addEventListener("webglcontextlost",I),t.append(e),Te(c.ctx),V(),q.observe(t),S&&q.observe(S),document.fonts.ready.then(()=>{C&&(Te(c.ctx),c.texture.needsUpdate=!0,V())}),window.addEventListener("pointermove",ce,{passive:!0}),window.addEventListener("blur",H),document.addEventListener("pointerleave",H),U&&(U.style.visibility="hidden"),de(performance.now())}catch{I()}return I}export{je as mountCrystal};
