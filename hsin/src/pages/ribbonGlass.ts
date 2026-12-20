type Three = typeof import("three");

// Work in CSS pixels (y up). The orthographic projection and the DOM share
// this coordinate system regardless of the drawing buffer's pixel ratio.
const vertexShader = /* glsl */ `
  attribute vec4 profile;
  varying vec3 vPoint, vNormal;
  varying vec2 vSection;
  varying vec4 vLens;

  void main() {
    vPoint = position;
    vNormal = normal;
    vSection = uv;
    vLens = profile;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uWord, uGrid;
  uniform vec4 uWordRect, uGridRect, uInk;
  uniform vec2 uSize;
  uniform float uFocus;
  varying vec3 vPoint, vNormal;
  varying vec2 vSection;
  varying vec4 vLens;

  float letter(vec2 p) {
    vec2 uv = (p - uWordRect.xy) / uWordRect.zw;
    vec2 outside = abs(uv - .5);
    return texture2D(uWord, uv).a * step(max(outside.x, outside.y), .5);
  }

  // CSS radial gradients use the farthest corner to size each ellipse.
  float wash(vec2 uv, vec2 centre, float endStop) {
    vec2 radii = 1.4142 * max(centre, 1. - centre);
    return max(0., 1. - length((uv - centre) / radii) / endStop);
  }

  // Fill in the page revealed by displaced strokes. Sample the actual curved
  // grid at the ray hit, including its independent CSS translation.
  vec3 paper(vec2 p) {
    vec2 topLeft = vec2(p.x, uSize.y - p.y);
    vec2 uv = topLeft / uSize;
    vec2 dir = vec2(.574, .819);
    float d = clamp(dot(topLeft, dir) / dot(uSize, dir), 0., 1.);
    vec3 mid = vec3(228.,230.,242.);
    vec3 base = d < .52 ? mix(vec3(204.,219.,234.), mid, d / .52)
                        : mix(mid, vec3(215.,226.,242.), (d - .52) / .48);
    base = mix(base, vec3(238.,223.,231.), wash(uv, vec2(.43,.02), .43));
    base = mix(base, vec3(222.,217.,238.), wash(uv, vec2(.86,.13), .57));
    base = mix(base, vec3(201.,216.,236.), wash(uv, vec2(.05,.88), .60));
    base = mix(base, vec3(248.,249.,255.), .80 * wash(uv, vec2(.48,.51), .62));
    vec2 gridUV = (p - uGridRect.xy) / uGridRect.zw;
    float grid = texture2D(uGrid, gridUV).a;
    float mask = .13 + .39 * smoothstep(.08, .83, length((gridUV - vec2(.51,.54)) / .74));
    return mix(base / 255., vec3(1.), mask * grid);
  }

  float band(float x, float width, float feather) {
    float aa = max(feather, .65 * fwidth(x));
    return (1. - smoothstep(width - aa, width + aa, abs(x))) * min(1., 2. * width / aa);
  }

  void main() {
    vec2 pixel = vPoint.xy + uSize * .5;
    float radius = vLens.x;
    float swell = vLens.y;
    float bevel = smoothstep(.68, .995, abs(vSection.x));
    // Retain a small amount of the cut face on the shoulders, leaving
    // continuous normals across the convex centre of each lens.
    vec3 facet = normalize(cross(dFdx(vPoint), dFdy(vPoint)));
    vec3 n = normalize(mix(normalize(vNormal), facet, .035 + .19 * bevel));
    float slope = 1. - clamp(n.z, 0., 1.);
    float rim = smoothstep(.11, .71, slope);
    vec3 bent = refract(vec3(0.,0.,-1.), n, 1. / 1.49);
    float path = radius * (1.55 + 1.93 * swell) * (1. - .74 * smoothstep(.09,.76,slope));
    vec2 offset = path * bent.xy / max(.5, -bent.z);
    // The second interface is canted along the tape. Its optical thickness
    // peaks at the crown and goes to zero on the lip. This bows even a
    // vertical stroke under a horizontal section, in reverse on the return.
    float crown = vSection.y * abs(vSection.y);
    offset += vLens.zw * (.52 * radius * swell * crown);
    vec2 hit = pixel + offset;
    vec3 ground = paper(hit);

    // Replace the straight glyph as well as drawing its displaced image.
    // Elsewhere, let the actual grid and the more distant fold show through.
    vec3 transmitted = ground;
    float cover = .11 + .68 * swell + .11 * rim;
    if (uInk.a > 0.) {
      vec2 split = offset * min(.04, 1.48 / max(1., length(offset)));
      vec3 hits = vec3(letter(hit - split), letter(hit), letter(hit + split));
      hits = mix(hits.ggg, hits, .57 + .25 * bevel);
      float ink = max(hits.r, max(hits.g, hits.b));
      float occlusion = smoothstep(0., .34, max(letter(pixel), ink));
      cover = mix(cover, 1., occlusion * smoothstep(0., .2, uInk.a));
      transmitted = mix(ground, uInk.rgb * .77, hits * uInk.a);
      // A faint, reversed return inside the rolled glass edge.
      transmitted *= 1. - .48 * rim * letter(pixel - .66 * offset) * uInk.a;
    }

    // Camera-space cards: wide white arcs with a crisp core, and dark
    // reflectors that sweep across the strip as its cross-section turns.
    vec3 pos = vPoint / min(uSize.x, uSize.y);
    vec3 ray = reflect(normalize(vec3(.36 * pos.xy, -1.)), n);
    float s = dot(ray, vec3(.82,-.31,-.48)) + .18 * pos.y;
    float t = dot(ray, vec3(-.38,.90,.22)) - .14 * pos.x;
    float flag = max(.57 * band(s + .71, .041, .055), .34 * band(t + .34, .034, .07));
    float arc = .76 * band(s + .54, .014, .011) + .20 * band(s + .49, .062, .075);
    arc += .86 * band(t - .64, .019, .017) + .32 * band(t - .59, .055, .06);

    // Build up premultiplied layers in display RGB, as on the cassette.
    vec4 glass = vec4(transmitted, 1.) * cover;
    float hue = .5 + .5 * sin(4.8 * s + 3.7 * t + 1.8 * vSection.x);
    vec3 pearl = mix(vec3(.23,.77,.96), vec3(.71,.39,.92), hue);
    float tint = .059 + .082 * swell + .16 * bevel + .19 * rim;
    glass = mix(glass, vec4(pearl, 1.), tint);
    float edge = band(slope - .46 + .07 * s, .046, .044);
    float fresnel = .045 + .93 * pow(slope, 5.);
    vec3 dark = mix(vec3(.033,.029,.078), vec3(.22,.16,.37), hue);
    glass = mix(glass, vec4(dark, 1.), min(.94, flag + .63 * edge + fresnel));
    // The inner caustic splits into narrow cyan and violet lips.
    float seam = abs(vSection.y) - .35 + .11 * ray.x;
    float cut = band(seam, .037, .029);
    vec3 spectrum = mix(vec3(.24,.86,1.), vec3(.99,.55,.93), .5 + .5 * ray.y);
    glass = mix(glass, vec4(spectrum, 1.), .65 * cut);
    float inner = abs(vSection.y) - .54 + .085 * ray.x + .07 * ray.y;
    glass = mix(glass, vec4(spectrum, 1.), .29 * band(inner - .046, .04, .037));
    float glint = .91 * band(seam + .069, .022, .024) + .73 * band(slope - .71, .065, .058);
    glint += .56 * band(inner, .016, .012);
    glass = mix(glass, vec4(1.), min(.995, arc + glint));
    // Keep the arcs visible above and below the front label, and quiet the
    // reflections directly behind its type while the project rings are up.
    vec2 centre = abs(pixel / uSize - vec2(.5, .53));
    float label = (1. - smoothstep(.27, .46, centre.x)) * (1. - smoothstep(.105, .26, centre.y));
    gl_FragColor = vec4(glass.rgb / glass.a, glass.a * (1. - .58 * label * uFocus));
  }
`;

// Both glass surfaces sample the same live heading, including its CSS baseline.
export function drawWord(ctx: CanvasRenderingContext2D, style: CSSStyleDeclaration, text: string, w: number, h: number) {
  ctx.resetTransform();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.textRendering = "geometricPrecision";
  const spacing = parseFloat(style.letterSpacing) || 0;
  const manual = spacing !== 0 && typeof ctx.letterSpacing !== "string";
  if (!manual) ctx.letterSpacing = spacing + "px";
  const metrics = ctx.measureText(text);
  const advance = metrics.width + (manual ? spacing * text.length : 0);
  ctx.scale(ctx.canvas.width / (advance || w), ctx.canvas.height / h);
  const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
  const baseline = (h + ascent - descent) / 2;
  if (manual) {
    let x = 0;
    for (const char of text) {
      ctx.fillText(char, x, baseline);
      x += ctx.measureText(char).width + spacing;
    }
  } else {
    ctx.fillText(text, 0, baseline);
  }
}

export function createRibbonGlass(THREE: Three, canvas: HTMLCanvasElement) {
  const stage = canvas.closest(".th-stage");
  const heading = stage?.querySelector<HTMLElement>("h1.th-word");
  const grid = stage?.querySelector<HTMLCanvasElement>("canvas.studio-grid");
  const stamp = document.createElement("canvas");
  const ctx = stamp.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const word = new THREE.CanvasTexture(stamp);
  const dots = grid ? new THREE.CanvasTexture(grid) : null;
  const gridRect = new THREE.Vector4(0, 0, 1, 1);
  const bounds = new THREE.Vector4(0, 0, 1, 1);
  const ink = new THREE.Vector4(.14, .137, .17, 0);
  const size = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: true,
    uniforms: {
      uGrid: { value: dots }, uGridRect: { value: gridRect },
      uWord: { value: word }, uWordRect: { value: bounds },
      uInk: { value: ink }, uSize: { value: size }, uFocus: { value: 0 },
    },
  });

  // Position and opacity track the DOM transform every frame. Keep the glyph
  // texture resident through scrolling, repainting only when its layout changes.
  let cached = "", gridWidth = 0, gridHeight = 0;
  function invalidate() { cached = ""; }
  document.fonts?.addEventListener("loadingdone", invalidate);
  const align = (w: number, h: number, focus: number) => {
    size.set(w, h);
    material.uniforms.uFocus.value = focus;
    const view = canvas.getBoundingClientRect();
    if (!view.width || !view.height) return;
    const sx = w / view.width, sy = h / view.height;
    if (grid && dots) {
      const box = grid.getBoundingClientRect();
      gridRect.set((box.left - view.left) * sx, (view.bottom - box.bottom) * sy,
        box.width * sx || 1, box.height * sy || 1);
      if (gridWidth !== grid.width || gridHeight !== grid.height) {
        dots.dispose();
        gridWidth = grid.width;
        gridHeight = grid.height;
        dots.needsUpdate = true;
      }
    }
    if (!heading) return;
    const style = getComputedStyle(heading);
    ink.w = Number(style.opacity);
    if (!ink.w) return;
    const rect = heading.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      ink.w = 0;
      return;
    }
    bounds.set((rect.left - view.left) * sx, (view.bottom - rect.bottom) * sy, rect.width * sx, rect.height * sy);
    const text = heading.textContent?.trim() ?? "";
    const width = parseFloat(style.width) || heading.offsetWidth;
    const height = parseFloat(style.height) || heading.offsetHeight;
    const key = [text, width, height, style.fontFamily, style.fontWeight, style.fontStyle,
      style.fontSize, style.letterSpacing, style.color].join("|");
    if (cached === key) return;
    const rgb = style.color.match(/[\d.]+/g)?.map(Number);
    if (rgb) ink.set(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, ink.w);
    const ratio = Math.min(2, 2304 / width, 1024 / height);
    const tw = Math.ceil(width * ratio), th = Math.ceil(height * ratio);
    if (stamp.width !== tw || stamp.height !== th) {
      word.dispose();
      stamp.width = tw;
      stamp.height = th;
    }
    drawWord(ctx, style, text, width, height);
    word.needsUpdate = true;
    cached = key;
  };

  return {
    material, align,
    dispose() {
      document.fonts?.removeEventListener("loadingdone", invalidate);
      dots?.dispose();
      word.dispose();
      material.dispose();
    },
  };
}
