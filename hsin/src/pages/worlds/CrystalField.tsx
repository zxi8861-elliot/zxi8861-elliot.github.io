import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { glassVertex, glassFragment, shadowVertex, shadowFragment } from "./crystalShaders";
import type { Blueprint, Chip } from "./crystalTypes";
import type { WorldProps } from "./types";
import tools from "./toolCrystals";
import play from "./playCrystals";
import other from "./otherCrystals";

const designs: Record<string, [Blueprint, number]> = {
  "ai-ppt-lab": [tools, 0x369fff],
  isnap: [tools, 0x007aff],
  ipaste: [tools, 0x994aff],
  "penguin-todo": [play, 0x00dfaa],
  baoda: [play, 0xff9008],
  "mainline-rush": [other, 0x00bbff],
  "furry-miles": [other, 0xff4214],
  "home-anywhere": [other, 0xffb432],
  "lingua-float": [other, 0x00cfeb],
  muldo: [other, 0x7041ff],
};

const { smoothstep, clamp } = THREE.MathUtils;
const padding = 100;

function createLayer(canvas: HTMLCanvasElement, chips: Chip[], color: number, fail: () => void) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: false });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, depth: false });
  renderer.debug.onShaderError = fail;
  const camera = new THREE.OrthographicCamera(-padding, 1000+padding, padding, -1000-padding, 1, 4000);
  camera.position.z = 2000;
  const scene = new THREE.Scene();
  const data = new THREE.InstancedBufferAttribute(new Float32Array(chips.length*4), 4);
  const sweep = { value: -1 };
  const paint = { transparent: true, depthWrite: false, depthTest: false };
  const glass = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, .092),
    new THREE.ShaderMaterial({
      ...paint, vertexShader: glassVertex, fragmentShader: glassFragment,
      uniforms: { dye: { value: new THREE.Color(color).convertLinearToSRGB() }, sweep },
    }), chips.length);
  const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(),
    new THREE.ShaderMaterial({ ...paint, vertexShader: shadowVertex, fragmentShader: shadowFragment }),
    chips.length);
  shadow.instanceMatrix = glass.instanceMatrix;
  glass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  data.setUsage(THREE.DynamicDrawUsage);
  for (const mesh of [shadow, glass]) {
    mesh.frustumCulled = false;
    mesh.geometry.setAttribute("optical", data);
    scene.add(mesh);
  }
  glass.renderOrder = 1;
  // A mounted canvas alone doesn't tell us whether the glass draw was submitted.
  glass.onAfterRender = () => {
    if (!canvas.hidden && !context.isContextLost() && renderer.info.render.calls > 0) {
      canvas.dataset.renderedChips = String(glass.count);
      glass.onAfterRender = () => {};
    }
  };
  const matrix = new THREE.Object3D();
  const pieces = chips.map((c, i) => {
    const seed = Math.sin(i*71.13 + c.x*.03 + c.y*.018);
    const spin = Math.cos(i*47.81 + c.z*.02);
    const angle = Math.atan2(c.y-500, c.x-500) + 1.25*seed;
    return {
      c, index: i, seed, spin, z: c.z, dx: 0, dy: 0, vx: 0, vy: 0, scatter: 0,
      flyX: Math.cos(angle)*(235+125*spin), flyY: Math.sin(angle)*(240+120*spin),
    };
  });
  const pointer = { x: 0, y: 0, inside: false };
  const hit = { x: 0, y: 0, time: -Infinity };
  let last = 0;
  let settled = false;
  let lastProgress = Infinity;
  let lastLive = false;
  function render(now: number, { progress, active, reduced }: WorldProps) {
    const dt = clamp((now-last)*.001, .001, .032);
    last = now;
    const distance = Math.abs(progress);
    const live = active && !reduced;
    sweep.value = live ? ((now % 6500) / 4200) * 1.7 - .85 : -1;
    // Only update the light uniform while the geometry is at rest.
    if (settled && lastProgress === progress && lastLive === live) {
      renderer.render(scene, camera);
      return false;
    }
    lastProgress = progress;
    lastLive = live;
    if (!live) {
      pointer.inside = false;
      hit.time = -Infinity;
    }
    const age = (now-hit.time)*.001;
    let moving = age < .84;
    for (const piece of pieces) {
      const { c, seed, spin } = piece;
      let x = 0, y = 0;
      if (pointer.inside) {
        const ax = c.x-pointer.x, ay = c.y-pointer.y;
        const r = Math.hypot(ax, ay);
        const force = (1-smoothstep(r, 0, 165))*44/Math.max(r, 22);
        x = ax*force;
        y = ay*force;
      }
      if (age < .84) {
        const ax = c.x-hit.x, ay = c.y-hit.y;
        const r = Math.hypot(ax, ay);
        const t = age-r/850;
        if (t >= 0 && t < .25) {
          const force = 96*Math.sin(t*Math.PI*4)*(1-smoothstep(r, 0, 500))/Math.max(16, r);
          x += ax*force;
          y += ay*force;
        }
      }
      // Damped spring in artwork units. A resting cursor needs no animation loop.
      const damp = Math.exp(-19*dt);
      piece.vx = (piece.vx + (x-piece.dx)*520*dt)*damp;
      piece.vy = (piece.vy + (y-piece.dy)*520*dt)*damp;
      piece.dx += piece.vx*dt;
      piece.dy += piece.vy*dt;
      if (reduced || (Math.abs(x-piece.dx)+Math.abs(y-piece.dy)<.04 &&
          Math.abs(piece.vx)+Math.abs(piece.vy)<.35)) {
        piece.dx = x;
        piece.dy = y;
        piece.vx = piece.vy = 0;
      } else moving = true;

      const f = reduced ? 0 : smoothstep(distance, .17+.055*(1+seed), .61+.06*spin);
      piece.scatter = f;
      piece.z = c.z + f*spin*290 + Math.hypot(piece.dx, piece.dy)*.76;
    }

    // Three only sorts entire meshes. Update attributes and transforms together.
    pieces.sort((a,b) => a.z-b.z || a.index-b.index);
    pieces.forEach(({ c, seed, spin, scatter: f, flyX, flyY, dx, dy, z }, i) => {
      const scale = 1-.55*f;
      matrix.position.set(c.x+dx+f*flyX, -c.y-dy-f*(flyY-125*Math.sign(progress)), z);
      matrix.rotation.set((c.rx ?? 0) + dy*.009 + f*spin*4,
        (c.ry ?? 0) + dx*.009 + f*seed*4, -(c.rz ?? 0) + f*spin*3);
      matrix.scale.set(c.w*scale, c.h*scale, c.d*scale);
      matrix.updateMatrix();
      glass.setMatrixAt(i, matrix.matrix);
      data.setXYZW(i, c.ink ?? .35, (c.alpha ?? 1)*(1-smoothstep(distance, .49+.04*seed, .74)), seed, spin);
    });
    glass.instanceMatrix.needsUpdate = data.needsUpdate = true;
    renderer.render(scene, camera);
    settled = !moving;
    return moving;
  }

  return {
    pointer, hit, render,
    disturb() { settled = false; },
    resize() {
      const size = Math.min(1800, Math.ceil(canvas.clientWidth*clamp(window.devicePixelRatio, 1.25, 2)));
      if (size && (canvas.width !== size || canvas.height !== size)) renderer.setSize(size, size, false);
    },
    dispose() {
      for (const mesh of [glass, shadow]) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
      // React can replay layout effects on the same canvas (Suspense / Fast
      // Refresh). Losing its context here would also disable the next renderer.
      queueMicrotask(() => {
        if (!canvas.isConnected && !context.isContextLost()) renderer.forceContextLoss();
      });
    },
  };
}

export default function CrystalField(props: WorldProps) {
  const surface = useRef<HTMLCanvasElement>(null);
  const current = useRef(props);
  const wake = useRef<() => void>(() => {});
  const id = props.project.id;
  useLayoutEffect(() => {
    current.current = props;
    wake.current();
  }, [props.progress, props.active, props.reduced, id]);

  useLayoutEffect(() => {
    const canvas = surface.current!;
    const art = canvas.closest<HTMLElement>(".ws-art");
    if (!art || !designs[id]) return;
    canvas.hidden = false;
    delete canvas.dataset.renderedChips;
    const [blueprint, color] = designs[id];
    let layer: ReturnType<typeof createLayer>;
    let frame = 0, timer = 0, visible = true, failed = false;
    let disposed = false;
    function request() {
      if (disposed || failed) return;
      window.clearTimeout(timer);
      if (!frame && visible && !document.hidden && Math.abs(current.current.progress)<.74)
        frame = requestAnimationFrame(draw);
    }
    function fail() {
      if (disposed) return;
      failed = true;
      canvas.hidden = true;
      delete canvas.dataset.renderedChips;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    }
    function draw(now: number) {
      if (disposed || failed) return;
      frame = 0;
      if (!visible || document.hidden || Math.abs(current.current.progress)>=.74) return;
      try {
        if (!layer) {
          layer = createLayer(canvas, blueprint(id), color, fail);
          if (!layer) return fail();
          layer.resize();
        }
        if (layer.render(now, current.current)) request();
        else if (!disposed && !failed && current.current.active && !current.current.reduced) {
          const phase = now % 6500;
          timer = window.setTimeout(request, phase < 4200 ? 24 : 6500 - phase);
        }
      } catch {
        // Keep the underlying interactive artwork if GPU initialization fails.
        fail();
      }
    }
    function point(event: PointerEvent) {
      if (!layer || failed || !current.current.active || current.current.reduced) return;
      const rect = art!.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX-rect.left)*1000/rect.width;
      const y = (event.clientY-rect.top)*1000/rect.height;
      Object.assign(layer.pointer, { x, y, inside: true });
      layer.disturb();
      if (event.type === "pointerdown") Object.assign(layer.hit, { x, y, time: performance.now() });
      request();
    }
    function release() {
      if (!layer?.pointer.inside) return;
      layer.pointer.inside = false;
      layer.disturb();
      request();
    }
    const events = new AbortController();
    const options = { capture: true, passive: true, signal: events.signal };
    art.addEventListener("pointermove", point, options);
    art.addEventListener("pointerdown", point, options);
    art.addEventListener("pointerleave", release, { ...options, capture: false });
    window.addEventListener("pointerup", release, options);
    window.addEventListener("pointercancel", release, options);
    window.addEventListener("blur", release, options);
    canvas.addEventListener("webglcontextlost", fail, options);
    document.addEventListener("visibilitychange", request, options);
    const onResize = () => {
      if (disposed || failed) return;
      layer?.resize();
      request();
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    resize?.observe(canvas);
    window.addEventListener("resize", onResize, options);
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(([entry]) => {
        if (disposed || failed) return;
        visible = entry.isIntersecting;
        request();
      });
    observer?.observe(canvas);
    wake.current = request;
    request();
    return () => {
      disposed = true;
      wake.current = () => {};
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      events.abort();
      resize?.disconnect();
      observer?.disconnect();
      layer?.dispose();
    };
  }, [id]);

  return <canvas ref={surface} aria-hidden="true" className="ws-crystals" style={{
    position: "absolute", left: "-10%", top: "-10%", width: "120%", height: "120%",
    maxWidth: "none", zIndex: 3, pointerEvents: "none", opacity: Math.abs(props.progress)<.74 ? 1 : 0,
  }} />;
}
