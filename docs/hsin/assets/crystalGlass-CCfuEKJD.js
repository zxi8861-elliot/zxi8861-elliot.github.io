import{BufferGeometry as v,BufferAttribute as b}from"./three.module-DECzateg.js";function R(s,m=!1){const o=s[0].index!==null,d=new Set(Object.keys(s[0].attributes)),f=new Set(Object.keys(s[0].morphAttributes)),u={},l={},p=s[0].morphTargetsRelative,i=new v;i.morphTargetsRelative=p;let n=0;for(let e=0;e<s.length;++e){const r=s[e];let a=0,c=0;if(o!==(r.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const t in r.attributes){if(!d.has(t))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+'. All geometries must have compatible attributes; make sure "'+t+'" attribute exists among all geometries, or in none of them.'),null;u[t]===void 0&&(u[t]=[]),u[t].push(r.attributes[t]),a++}if(a!==d.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+". Make sure all geometries have the same number of attributes."),null;if(p!==r.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const t in r.morphAttributes){if(!f.has(t))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+".  .morphAttributes must be consistent throughout all geometries."),null;if(r.morphAttributes[t].length!==s[0].morphAttributes[t].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+'. All geometries must have the same number of morph targets for the "'+t+'" morph attribute.'),null;l[t]===void 0&&(l[t]=[]),l[t].push(r.morphAttributes[t]),c++}if(c!==f.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+". Make sure all geometries have the same number of morph attributes."),null;if(m){let t;if(o)t=r.index.count;else if(r.attributes.position!==void 0)t=r.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+e+". The geometry must have either an index or a position attribute"),null;i.addGroup(n,t,e),n+=t}}if(o){let e=0;const r=[];for(let a=0;a<s.length;++a){const c=s[a].index;for(let t=0;t<c.count;++t)r.push(c.getX(t)+e);e+=s[a].attributes.position.count}i.setIndex(r)}for(const e in u){const r=h(u[e]);if(!r)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+e+" attribute."),null;i.setAttribute(e,r)}for(const e in l){const r=l[e][0].length;if(r!==0){i.morphAttributes=i.morphAttributes||{},i.morphAttributes[e]=[];for(let a=0;a<r;++a){const c=[];for(let g=0;g<l[e].length;++g)c.push(l[e][g][a]);const t=h(c);if(!t)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+e+" morphAttribute."),null;i.morphAttributes[e].push(t)}}}return i}function h(s){let m,o,d,f=-1,u=0;for(let n=0;n<s.length;++n){const e=s[n];if(m===void 0&&(m=e.array.constructor),m!==e.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(o===void 0&&(o=e.itemSize),o!==e.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(d===void 0&&(d=e.normalized),d!==e.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(f===-1&&(f=e.gpuType),f!==e.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;u+=e.count*o}const l=new m(u),p=new b(l,o,d);let i=0;for(let n=0;n<s.length;++n){const e=s[n];if(e.isInterleavedBufferAttribute){const r=i/o;for(let a=0,c=e.count;a<c;a++)for(let t=0;t<o;t++){const g=e.getComponent(a,t);p.setComponent(a+r,t,g)}}else l.set(e.array,i);i+=e.count*o}return f!==void 0&&(p.gpuType=f),p}const G=`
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
`,y=`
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
`.trim(),x="const vec3 paper = vec3(.88,.895,.94);",w=`
  // Outward direction and signed distance along the rounded perimeter.
  vec3 rimAt(vec2 p, vec2 halfSize, float r) {
    vec2 d = max(abs(p) - halfSize + r, 0.);
    float len = length(d);
    return vec3(sign(p) * d / max(len, .001), len - r);
  }
`.trim(),A=`
    vec3 r = reflect(ray, n);
    vec3 env = min(studio(r), vec3(1.47));
    float ndv = clamp(-dot(n, ray), 0., 1.);
    float grazing = pow(1. - ndv, 3.);
    vec3 bent = refract(ray, n, .665);
    vec2 travel = bent.xy / max(.28, -bent.z) - ray.xy / -ray.z;
`.trim(),z=`
    vec2 shift = travel * scale * path;
    vec2 hit = uv + shift;
    vec4 imageA = transmit(hit, lid);
    vec3 glass = imageA.rgb;
    float clarity = imageA.a;
`.trim(),k=`
    float flag = 1. - smoothstep(.08,.44,env.g);
    float strip = smoothstep(.9,1.45,env.g);
    float loss = .009 * length(travel) * path + .105 * edge;
    glass *= exp(-vec3(1.22,.87,.52) * loss);
    glass *= 1. - facet * (.47 * flag + .17 * band(slope - .32,.035,.17));
    float reflectance = .024 + .31 * edge + .29 * grazing + facet * (.11 + .31 * strip);
    glass = mix(glass, env, min(.9, reflectance));
`.trim(),E="gl_FragColor = vec4(clamp(glass - paper * passthrough, 0., 1. - passthrough), 1. - passthrough);",B=`
  uniform sampler2D uWord, uInside, uPrint;
  uniform vec4 uWordRect, uInk;
  uniform vec2 uSize;
  uniform mat3 normalMatrix;
  varying vec3 vLocal, vEye, vNormal;
  varying vec2 vOptics;
  varying float vSlope;

  ${y}

  float wordAt(vec2 uv) {
    return texture2D(uWord, (uv - uWordRect.xy) / uWordRect.zw).a * uInk.a;
  }

  // Reconstruct the colour over a neutral reference. Alpha here measures
  // how much of the real page can pass through both panes without a glyph.
  ${x}
  vec4 transmit(vec2 uv, bool lid) {
    float ink = wordAt(uv);
    vec4 core = lid ? texture2D(uInside, uv) : vec4(0.);
    return vec4(core.rgb + mix(paper, uInk.rgb, ink) * (1. - core.a),
                (1. - core.a) * (1. - ink));
  }

  ${w}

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

    ${A}
    vec2 scale = (240. / -vEye.z) / vec2(132.,106.);
    ${z}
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
    ${k}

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
    ${E}
  }
`;export{k as a,E as b,B as c,x as d,A as e,w as f,y as g,z as h,G as i,R as m};
