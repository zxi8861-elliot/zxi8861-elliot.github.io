import * as THREE from "three";

const count = 18000;
type Surface = {
  geometry: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  start: number;
  areas: Float64Array;
  weight: number;
};

// Keep the samples local to the rotating book, including any nested geometry.
function surfacesOf(root: THREE.Group) {
  const surfaces: Surface[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const part = new THREE.Matrix4();
  root.traverse((source) => {
    if (!(source instanceof THREE.Mesh)) return;
    const geometry: THREE.BufferGeometry = source.geometry;
    const { index, attributes: { position, optics }, drawRange } = geometry;
    if (!position || !optics) return;
    const { start } = drawRange;
    const stop = Math.min(index?.count ?? position.count, start + drawRange.count);
    if (stop - start < 3) return;
    const instances = source instanceof THREE.InstancedMesh ? source.count : 1;
    for (let instance = 0; instance < instances; instance++) {
      const matrix = new THREE.Matrix4();
      if (source instanceof THREE.InstancedMesh) source.getMatrixAt(instance, matrix);
      for (let node: THREE.Object3D | null = source; node && node !== root; node = node.parent) {
        matrix.premultiply(node.matrixAutoUpdate
          ? part.compose(node.position, node.quaternion, node.scale)
          : node.matrix);
      }
      const areas = new Float64Array(Math.floor((stop - start) / 3));
      let weight = 0;
      for (let i = 0; i < areas.length; i++) {
        const j = start + i * 3;
        const first = index ? index.getX(j) : j;
        a.fromBufferAttribute(position, first).applyMatrix4(matrix);
        b.fromBufferAttribute(position, index ? index.getX(j + 1) : j + 1).applyMatrix4(matrix);
        c.fromBufferAttribute(position, index ? index.getX(j + 2) : j + 2).applyMatrix4(matrix);
        const normal = b.sub(a).cross(c.sub(a));
        // Preserve the skinny ribbon and the cut edges among the broad faces.
        const detail = optics.getX(first) === 4 ? 3 : 1;
        weight += detail * (normal.length() + Math.hypot(normal.x, normal.y));
        areas[i] = weight;
      }
      if (weight > 0) surfaces.push({ geometry, start, matrix, areas, weight });
    }
  });
  return surfaces;
}

// The closed binding is rigid. Bake barycentric samples once, including the
// part ID from optics.x, so reversing progress follows exactly the same path.
function bindSamples(root: THREE.Group, anchor: THREE.InstancedBufferAttribute, seed: THREE.InstancedBufferAttribute) {
  const surfaces = surfacesOf(root);
  const total = surfaces.reduce((sum, s) => sum + s.weight, 0);
  const point = new THREE.Vector3(), v = new THREE.Vector3();
  let state = 0x43727973;
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
  let allocated = 0, end = 0;
  for (const { geometry, areas, start, matrix, weight } of surfaces) {
    const { index, attributes: { position, optics } } = geometry;
    const first = end;
    allocated += weight;
    end = Math.round(count * allocated / total);
    let triangle = 0;
    for (let i = first; i < end; i++) {
      const area = (i - first + random()) / (end - first) * weight;
      while (triangle < areas.length - 1 && areas[triangle] <= area) triangle++;
      const r = Math.sqrt(random()), u = random() * r;
      const j = start + triangle * 3;
      const a = index ? index.getX(j) : j;
      point.fromBufferAttribute(position, a).multiplyScalar(1 - r);
      point.addScaledVector(v.fromBufferAttribute(position, index ? index.getX(j + 1) : j + 1), u);
      point.addScaledVector(v.fromBufferAttribute(position, index ? index.getX(j + 2) : j + 2), r - u);
      point.applyMatrix4(matrix);
      anchor.setXYZW(i, point.x, point.y, point.z, optics.getX(a));
      seed.setXYZW(i, random(), random(), random(), random());
    }
  }
  return end;
}

const vertexShader = /* glsl */ `
  attribute vec4 anchor;
  attribute vec4 seed;
  uniform float amount;
  uniform float time;
  uniform float compact;
  varying vec4 dye;
  varying vec3 grain;
  varying float spread;

  mat2 spin(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, s, -s, c);
  }

  void main() {
    float reveal = smoothstep(0.05 + seed.x * 0.19, 0.38, amount);
    float t = smoothstep(0.39 + 0.13 * seed.y, 0.94 + 0.06 * seed.x, amount);
    float phase = seed.z * 6.2831853;
    float lift = seed.w * 2.0 - 1.0;
    // Two arms in the cover plane. Let the book pose supply most of the
    // foreshortening and peel the grains toward the viewer along local +Z.
    float arm = step(0.5, seed.z);
    float depth = fract(seed.z * 2.0) * 2.0 - 1.0;
    float u = pow(seed.y, 0.68);
    float span = sin(3.14159265 * u);
    float veil = pow(seed.x, 5.0);
    float drift = 0.08 * sin(time * 0.38 + u * 2.0);
    float angle = arm * 3.14159265 - 3.95 * (1.0 - u) - 0.09 + drift;
    float width = 0.11 + 0.25 * span + veil * (0.34 + 0.65 * span);
    float r = 0.76 + 3.46 * u + width * lift;
    angle += depth * (0.035 + 0.19 * veil) + arm * 0.15 * span;
    vec3 vortex = vec3(r * cos(angle), r * sin(angle), depth * (0.25 + 0.72 * veil));
    vortex.z += 0.18 * sin(2.0 * angle + time * 0.46);
    vortex.yz = spin(0.14) * vortex.yz;
    vortex.xz = spin(0.16) * vortex.xz;
    vec3 p = anchor.xyz;
    p.xy = spin(t * (1.95 - 0.26 * length(p.xy))) * p.xy;
    p = mix(p, vortex, t);
    p.z += sin(t * 3.14159265) * (lift + 0.45);
    float glint = pow(fract(seed.x * 7.0 + seed.z * 5.0), 10.0);
    spread = smoothstep(0.12, 0.94, t);
    float size = (0.022 + 0.018 * seed.x + 0.042 * glint) * mix(1.0, 1.09 + 0.24 * compact, spread);
    size *= 0.65 + 0.35 * reveal;
    vec3 chip = position * vec3(1.0, 0.86, 1.16 + 0.22 * t);
    chip.xy = spin(phase + t * 3.0) * chip.xy;
    chip.xz = spin(angle + 1.3 + lift * 0.58) * chip.xz;
    grain = mat3(modelViewMatrix) * chip;

    // Direct LinearSRGB output. Darker binding and page edges stay legible
    // against the light stage while the covers catch cool white glints.
    float part = anchor.w;
    vec3 ice = vec3(0.92, 0.96, 1.0);
    vec3 lilac = vec3(0.77, 0.72, 0.97);
    vec3 indigo = mix(vec3(0.10, 0.13, 0.31), vec3(0.44, 0.49, 0.79), seed.x);
    float rim = smoothstep(0.92, 1.0, max(abs(anchor.x) / 3.2, abs(anchor.y) / 3.7));
    float shade = part == 2.0 || part == 5.0 ? 0.86 : part == 3.0 ? 0.52 : 0.26;
    vec3 glass = part == 4.0 ? lilac : mix(ice, indigo, max(shade, rim * 0.85));
    vec3 ink = mix(indigo, lilac, 0.46 * seed.w);
    vec3 color = mix(glass, ink, spread * (0.76 + 0.10 * compact));
    color = mix(color, ice, glint);
    float opacity = mix(0.68, 0.75 + 0.08 * compact - 0.23 * veil, t) + 0.19 * glint;
    opacity *= 1.0 - t * 0.38 * smoothstep(0.79, 1.0, u);
    dye = vec4(color, reveal * min(0.97, opacity));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + chip * size, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 grain;
  varying vec4 dye;
  varying float spread;
  void main() {
    float edge = smoothstep(0.22, 0.9, length(grain.xy));
    float glow = smoothstep(0.1, 1.0, grain.z + 0.22 * grain.y);
    vec3 frost = mix(dye.rgb, vec3(1.0), mix(0.24, 0.09, spread) * glow);
    gl_FragColor = vec4(frost, dye.a * (1.0 - mix(0.72, 0.49, spread) * edge));
    #include <colorspace_fragment>
  }
`;

export function createBookDust(root: THREE.Group) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([
    1,0,0, 0,0,1, -1,0,0, 0,0,-1, 0,1,0, 0,-1,0,
  ], 3));
  geometry.setIndex([4,1,0, 4,2,1, 4,3,2, 4,0,3, 5,0,1, 5,1,2, 5,2,3, 5,3,0]);
  const anchor = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  const seed = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  geometry.setAttribute("anchor", anchor);
  geometry.setAttribute("seed", seed);
  geometry.instanceCount = bindSamples(root, anchor, seed);
  const uniforms = { amount: { value: 0 }, time: { value: 0 }, compact: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.layers.set(1);
  mesh.onBeforeRender = renderer => {
    uniforms.compact.value = 1 - THREE.MathUtils.smoothstep(renderer.domElement.clientWidth, 340, 600);
  };
  mesh.frustumCulled = false;
  mesh.renderOrder = 100;
  mesh.visible = false;
  let disposed = false;

  function update(amount: number, time: number) {
    if (disposed) return;
    mesh.visible = amount > 0.05 && geometry.instanceCount > 0;
    if (!mesh.visible) return;
    uniforms.amount.value = amount;
    uniforms.time.value = time;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    mesh.visible = false;
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
  }

  return { mesh, update, dispose };
}
