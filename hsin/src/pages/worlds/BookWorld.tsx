import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { caseLink } from "../TapeCaseMedia";
import { publicUrl } from "../../lib/publicUrl";
import { registerFrame } from "../spliceSource";
import { atlas } from "./atlasModel";
import { labelPrinter } from "./printerModel";
import { createCameraKit, type CameraKit } from "./cameraGlass";
import { buildCamera } from "./cameraModel";
import { createGlassKit, type Kit } from "./glassKit";
import { keyDeck } from "./studioModels";
import { roadster, interior } from "./mobilityModels";
import { gamepad } from "./playModels";
import { slideProjector } from "./projectorModel";
import { flipClock } from "./flipModel";
import { liveCaptions } from "./captionModel";
import { links } from "./signalModels";
import type { WorldProps } from "./types";

const models: Record<string, (kit: Kit) => void> = {
  "mainline-rush": gamepad, muldo: links,
};

const crystalModels: Record<string, (kit: CameraKit) => void> = {
  isnap: buildCamera,
  baoda: keyDeck, "furry-miles": roadster,
  "home-anywhere": interior, "lingua-float": liveCaptions,
};

const mechanisms: Record<string, (kit: CameraKit) => (progress: number) => void> = {
  "ai-ppt-lab": slideProjector, ipaste: labelPrinter, "penguin-todo": flipClock,
};

// Only the clock needs a full stroke to land all four flaps.
const previewStroke: Record<string, number> = {
  "ai-ppt-lab": .72, heara: .36, ipaste: .54, "penguin-todo": 1,
};

type Props = Pick<WorldProps, "project" | "active" | "reduced"> & { fallback: ReactNode; assembled: boolean };

// A single bounding box wastes space around diagonal or rounded silhouettes.
// Cache small boxes around the vertices once, then turn only their corners.
function envelope(model: THREE.Group, cells: Map<number, THREE.Box3>) {
  const point = new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const position = mesh.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      const key = Math.floor(point.x * 2) * 256 + Math.floor(point.y * 2);
      let bounds = cells.get(key);
      if (!bounds) cells.set(key, bounds = new THREE.Box3());
      bounds.expandByPoint(point);
    }
  });
}

// The longest pose of the lens and paper strip must fit before a stroke starts.
function frameModel(model: THREE.Group, camera: THREE.PerspectiveCamera, extend?: (t: number) => void) {
  const root = new THREE.Group();
  const cells = new Map<number, THREE.Box3>();
  envelope(model, cells);
  if (extend) {
    extend(1);
    envelope(model, cells);
    extend(0);
  }
  const points: THREE.Vector3[] = [];
  for (const { min, max } of cells.values()) {
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) {
      points.push(new THREE.Vector3(x, y, min.z), new THREE.Vector3(x, y, max.z));
    }
  }

  root.add(model);
  const p = new THREE.Vector3();
  const depth = camera.position.z;
  const focal = camera.projectionMatrix.elements[5];
  const direction = model.rotation.y > 0 ? -1 : 1;
  function rotate(view: number, x: number, y: number) {
    root.rotation.set(.21 * y + (model.rotation.x > .3 ? -.15 : .12) * view,
      .33 * x + direction * .57 * view, .04 * x - model.rotation.z * .54 * view, "ZXY");
  }
  function centre(view: number) {
    rotate(view, 0, 0);
    const projected = new THREE.Box3();
    for (const point of points) {
      p.copy(point).applyQuaternion(root.quaternion);
      projected.expandByPoint(p.multiplyScalar(depth / (depth - p.z)));
    }
    const offset = projected.getCenter(new THREE.Vector3()).negate();
    offset.z = 0;
    return offset;
  }
  // Solve the perspective divide for a uniform scale. Only pull back when
  // the user's turn would cross the safe margin around the resting pose.
  function fit(limit: number) {
    let extent = 0;
    for (const point of points) {
      p.copy(point).applyQuaternion(root.quaternion).add(root.position);
      extent = Math.max(extent, p.z + focal * Math.max(Math.abs(p.x), Math.abs(p.y)) / limit);
    }
    return depth / extent;
  }
  const home = centre(0), side = centre(1);
  rotate(0, 0, 0);
  root.position.copy(home);
  const scale = fit(.77);
  function pose(view: number, tilt: THREE.Vector2) {
    rotate(view, tilt.x, tilt.y);
    root.position.lerpVectors(home, side, view);
    const zoom = Math.min(scale, fit(.84));
    root.scale.setScalar(zoom);
    root.position.multiplyScalar(zoom);
  }
  return { root, pose };
}

export default function Exhibit({ project, active, reduced, assembled, fallback }: Props) {
  const host = useRef<HTMLAnchorElement>(null);
  const [failed, setFailed] = useState(false);
  const [sideView, setSideView] = useState(false);
  const controls = useRef({ active, reduced, assembled, sideView });
  const redraw = useRef<() => void>(() => {});
  const dragged = useRef(false);
  const id = project.id;

  useEffect(() => {
    controls.current = { active, reduced, assembled, sideView };
    redraw.current();
  }, [active, reduced, assembled, sideView]);

  useEffect(() => {
    const link = host.current;
    if (!link || failed) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const resources: { dispose(): void }[] = [];
    function own<T extends { dispose(): void }>(resource: T) {
      resources.push(resource);
      return resource;
    }
    let stopped = false, broken = false, frame = 0;
    function fail() {
      if (stopped || broken) return;
      broken = true;
      setFailed(true);
    }
    function setup(element: HTMLAnchorElement) {
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
      if (memory && memory <= 1) return fail();
      const light = matchMedia("(pointer: coarse)").matches || navigator.hardwareConcurrency <= 4 || (memory ?? 8) <= 4;
      const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
      if (!context) return fail();
      const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
      own({ dispose() {
        renderer.dispose();
        renderer.forceContextLoss();
      } });
      renderer.debug.onShaderError = fail;
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.setClearColor(0, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28.5, 1, .1, 60);
      camera.position.set(0, 0, 22);
      camera.lookAt(0, 0, 0);
      const size = new THREE.Vector2();
      const target = own(new THREE.WebGLRenderTarget(1, 1, { samples: light ? 0 : 2 }));
      let model: THREE.Group;
      let drive: ((progress: number) => void) | undefined;
      if (id === "heara" || mechanisms[id] || crystalModels[id]) {
        const k = own(createCameraKit(target.texture, size));
        if (id === "heara") {
          const relief = own(new THREE.TextureLoader().load(publicUrl("/assets/heara/earth-topology-v2.png"),
            () => schedule(), undefined, fail));
          relief.wrapS = THREE.RepeatWrapping;
          drive = atlas(k, relief);
        } else if (mechanisms[id]) {
          drive = mechanisms[id](k);
        } else {
          crystalModels[id](k);
        }
        model = k.root;
      } else {
        const kit = own(createGlassKit(target.texture, size));
        models[id](kit);
        model = kit.root;
      }
      const { root, pose } = frameModel(model, camera, id === "ai-ppt-lab" || id === "ipaste" ? drive : undefined);
      scene.add(root);
      element.appendChild(canvas);

      const aim = new THREE.Vector2(), tilt = new THREE.Vector2(), targetTilt = new THREE.Vector2();
      const turn = model.rotation.y > 0 ? -.62 : .62;
      const duration = 1.35, strokeTime = 1.15;
      let arrival: number | null = null, preview = 0;
      let last = 0, view = 0, progress = 0, hovering = false;
      function engage(event: PointerEvent) {
        if (drive && event.pointerType === "mouse" && controls.current.active) {
          hovering = true;
          schedule();
        }
      }
      function disengage() {
        if (hovering) {
          hovering = false;
          schedule();
        }
      }
      function schedule() {
        if (!stopped && !broken && !frame && !document.hidden) frame = requestAnimationFrame(draw);
      }
      function draw(now: number) {
        frame = 0;
        if (stopped || broken || document.hidden) return;
        try {
          const { active, reduced, assembled, sideView } = controls.current;
          const animate = active && !reduced;
          if (animate && last && now - last < (light ? 32 : 16)) return schedule();
          const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
          const goal = Number(sideView);
          if (!active) {
            arrival = null;
            hovering = false;
          } else if (reduced) {
            arrival = duration;
          } else if (arrival === null && assembled) {
            arrival = 0;
            preview = previewStroke[id] ?? 0;
          }
          const elapsed = arrival ?? duration;
          const arriving = elapsed < duration;
          // Keep the outgoing pose intact until its last cells detach.
          if (reduced) {
            tilt.set(0, 0);
            view = goal;
          } else if (active) {
            targetTilt.copy(aim);
            if (arriving) {
              // Turn toward the front first, then dip and rebound within the pointer range.
              const t = elapsed / duration;
              targetTilt.x += turn * Math.sin(2 * Math.PI * t) * (1 - t) ** 2;
              targetTilt.y -= .24 * Math.sin(Math.PI * t) ** 2;
              targetTilt.clampScalar(-1, 1);
              arrival = elapsed + dt;
            }
            tilt.lerp(targetTilt, 1 - Math.exp(-9 * dt));
            if (!arriving && tilt.distanceToSquared(aim) <= 1e-6) tilt.copy(aim);
            view += THREE.MathUtils.clamp(goal - view, -dt * 1.45, dt * 1.45);
          }
          if (!animate) aim.set(0, 0);
          // Manual input takes over the same stroke, even mid-preview.
          const manual = sideView || (hovering && !reduced);
          if (manual || !animate || elapsed >= preview * strokeTime + .15) preview = 0;
          const engaged = manual ? 1 : preview;
          if (drive && active && progress !== engaged) {
            // Integrate at most one stroke, even when the pointer reverses.
            const step = dt / strokeTime;
            progress = reduced ? engaged : THREE.MathUtils.clamp(engaged, progress - step, progress + step);
            drive(progress);
          }
          pose(THREE.MathUtils.smoothstep(view, 0, 1), tilt);

          scene.background = null;
          camera.layers.set(0);
          renderer.setRenderTarget(target);
          renderer.render(scene, camera);
          renderer.setRenderTarget(null);
          scene.background = target.texture;
          camera.layers.set(1);
          renderer.render(scene, camera);
          const moving = animate && (arriving || (drive && progress !== engaged) || view !== goal || !tilt.equals(aim));
          last = moving ? now : 0;
          if (moving) schedule();
        } catch { fail(); }
      }
      own(registerFrame(canvas, () => {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
        draw(performance.now());
      }));
      function resize() {
        if (stopped || broken) return;
        try {
          const ratio = THREE.MathUtils.clamp(devicePixelRatio, light ? 1 : 1.45, 2);
          const side = Math.max(1, Math.min(light ? 900 : 1536, Math.round(element.clientWidth * ratio)));
          if (size.x !== side) {
            size.set(side, side);
            renderer.setSize(side, side, false);
            target.setSize(side, side);
            schedule();
          }
        } catch { fail(); }
      }
      const start = new THREE.Vector2();
      let dragId = -1;
      function point(event: PointerEvent) {
        const { active, reduced } = controls.current;
        if (!active || !event.isPrimary) return;
        if (event.type === "pointerdown") {
          dragId = event.target === element && event.button === 0 ? event.pointerId : -1;
          start.set(event.clientX, event.clientY);
          dragged.current = false;
        } else if (event.buttons && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
          dragged.current = true;
        }
        if (reduced) return;
        aim.set(2 * event.clientX / window.innerWidth - 1,
          2 * event.clientY / window.innerHeight - 1).clampScalar(-1, 1);
        schedule();
      }
      function reset() {
        dragId = -1;
        disengage();
        if (!controls.current.active || !aim.lengthSq()) return;
        aim.set(0, 0);
        schedule();
      }
      function release(event: PointerEvent) {
        const startedHere = event.pointerId === dragId;
        if (event.pointerType !== "mouse") reset();
        if (!startedHere || !controls.current.assembled) return;
        dragId = -1;
        const dx = event.clientX - start.x;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.4) {
          dragged.current = true;
          setSideView(value => !value);
        }
      }
      const observer = new ResizeObserver(resize);
      redraw.current = schedule;
      own({ dispose() {
        observer.disconnect();
        element.removeEventListener("pointerenter", engage);
        element.removeEventListener("pointerleave", disengage);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointerdown", point);
        window.removeEventListener("pointermove", point);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", reset);
        window.removeEventListener("blur", reset);
        document.removeEventListener("pointerleave", reset);
        document.removeEventListener("visibilitychange", schedule);
      } });
      observer.observe(element);
      if (drive) {
        element.addEventListener("pointerenter", engage);
        element.addEventListener("pointerleave", disengage);
      }
      window.addEventListener("resize", resize);
      window.addEventListener("pointerdown", point, { passive: true });
      window.addEventListener("pointermove", point, { passive: true });
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", reset);
      window.addEventListener("blur", reset);
      document.addEventListener("pointerleave", reset);
      document.addEventListener("visibilitychange", schedule);
      resize();
    }
    canvas.addEventListener("webglcontextlost", fail);
    try { setup(link); } catch { fail(); }
    return () => {
      stopped = true;
      redraw.current = () => {};
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", fail);
      canvas.remove();
      for (const resource of resources.reverse()) resource.dispose();
    };
  }, [failed, id]);

  if (failed) return fallback;
  return <a ref={host} className="ws-model" href={caseLink(project)} draggable={false}
    tabIndex={active && assembled ? 0 : -1} aria-label={project.title + "，查看项目"}
    aria-description="横向拖动或按空格切换观赏角度" aria-keyshortcuts="Space"
    onKeyDown={event => {
      if (event.key === " ") {
        event.preventDefault();
        if (!event.repeat) setSideView(value => !value);
      }
    }}
    onClick={event => {
      if (!active || !assembled || (event.detail && dragged.current)) event.preventDefault();
    }} />;
}
