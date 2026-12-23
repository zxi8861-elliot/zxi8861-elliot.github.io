import { memo, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { publicUrl } from "../../lib/publicUrl";
import type { WorldProps } from "./types";
import { createEarthDust } from "./earthDust";
import { beaconFragment, earthFragment, glassFragment, glassVertex, haloFragment, shadowFragment, surfaceVertex } from "./hearaShaders";

const asset = (name: string) => publicUrl("/assets/worlds/heara/" + name);
const rad = Math.PI / 180;
const stations = [[-20, 65], [-4, 55], [11, 55], [13, 48], [0, 43], [-5, 38], [-1, 6]];
const radius = .326;

const Still = memo(function Still({ pulse }: { pulse: number }) {
  return <>
    <div style={{
      position: "absolute", width: "65.2%", height: "65.2%", left: "26.4%", top: "7.4%",
      borderRadius: "50%", background: `radial-gradient(circle at 66% 38%, transparent 30%, #11347052 64%, #abcfff 88%),
      url("${asset("preview.jpg")}") 55% 17% / 310% 155% #12345b`,
      boxShadow: "inset -4px 0 10px white, 5px 0 14px #ffcd88, -5px 0 12px #729ee2"
    }} />
    <svg aria-hidden="true" viewBox="0 0 1000 1000" style={{ position: "absolute", inset: 0, width: "100%", overflow: "visible" }}>
      {[[522,278],[546,311],[585,315],[577,349],[504,365],[530,505]].map(([cx,cy]) =>
        <g key={cx} fill="#ffdf8d" stroke="#ffcc58">
          <circle cx={cx} cy={cy} r="4" />
          <circle cx={cx} cy={cy} r={pulse % 2 ? 19 : 13} fillOpacity=".17" strokeWidth="2" />
        </g>)}
      {Array.from({ length: 55 }, (_, i) => {
        const x = i * 20 - 40;
        const y = 560 + x * .34 - 165 * Math.exp(-(((x - 190) / 180) ** 2)) + 28 * Math.sin(x / 83 + pulse * 1.9);
        return <g key={i} transform={`translate(${x} ${y}) skewX(7)`} opacity={Math.min(1,i/8,(54-i)/8)}>
          {["#b1cefa","#83a8da","#e4f2ff","#fff","#144882","#1d569a","#90b2e0","#d3e4ff","#9ebbe1"].map((fill, j) =>
            <rect key={j} x={j} y={(j-4)*18} width="20" height="28" fill={fill} fillOpacity={.8-Math.abs(j-4)*.12} stroke="#fff9" />)}
        </g>;
      })}
    </svg>
  </>;
});

function waveGeometry(shadow = false) {
  const box = shadow ? new THREE.PlaneGeometry() : new THREE.BoxGeometry();
  const mesh = new THREE.InstancedBufferGeometry();
  mesh.index = box.index;
  mesh.attributes = box.attributes;
  box.dispose();
  const cells: number[] = [];
  const columns = 44;
  const pitch = 1.273 / (columns - 1);
  // Back-to-front ordering lets adjacent facets transmit each other's colours.
  for (let row = shadow ? 2 : -7; row <= 8; row++) {
    for (let i = 0; i < columns; i++) {
      const rand = Math.sin(row * 51.37 + i * 84.71) * 4173;
      const seed = rand - Math.floor(rand);
      if ((row === 8 && seed < .81) || (row === 7 && seed < .56) ||
          (row === 6 && seed < .24) || (row === -7 && seed < .55)) continue;
      cells.push(i * pitch - .14, row, seed);
    }
  }
  mesh.setAttribute("cell", new THREE.InstancedBufferAttribute(new Float32Array(cells), 3));
  mesh.instanceCount = cells.length / 3;
  return mesh;
}

export default function HearaWorld(props: WorldProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(props);
  const request = useRef<() => void>(() => {});
  const playWave = useRef<() => void>(() => {});
  const [pulse, setPulse] = useState(0);
  const [ready, setReady] = useState(false);
  function activate() {
    if (!props.active) return;
    if (ready) playWave.current();
    else setPulse(p => p + 1);
  }
  useEffect(() => {
    current.current = props;
    request.current();
  }, [props]);

  useEffect(() => {
    const el = host.current!;
    const target = canvas.current!;
    let disposed = false, failed = false, initializing = true, rendering = false;
    let frame = 0, last = 0, elapsed = 0, hit = -2000, power = 0, shown = false;
    const detach: Array<() => void> = [];
    const resources: Array<{ dispose(): void }> = [];
    function own<T extends { dispose(): void }>(resource: T): T {
      resources.push(resource);
      return resource;
    }

    function stop() {
      if (disposed) return;
      disposed = true;
      request.current = () => {};
      playWave.current = () => {};
      cancelAnimationFrame(frame);
      for (const remove of detach) remove();
      // Each allocation is registered immediately. Dispose the renderer last,
      // even if setup failed before the first frame or a release itself fails.
      for (const resource of resources.reverse()) {
        try { resource.dispose(); } catch { /* Continue after context loss. */ }
      }
      resources.length = detach.length = 0;
      if (failed) setReady(false);
      if (shown || failed) current.current.onModelReady?.(false);
    }
    function fallback() {
      if (disposed) return;
      failed = true;
      // Shader errors can be reported from inside renderer.render().
      if (!rendering && !initializing) stop();
    }

    try {
      initialize();
    } catch {
      failed = true;
    } finally {
      initializing = false;
      if (failed) stop();
    }
    return stop;

    function initialize() {
      let visible = true;
      const context = target.getContext("webgl2", { alpha: true, antialias: true });
      if (!context) return fallback();
      const renderer = own(new THREE.WebGLRenderer({ canvas: target, context, alpha: true }));
      renderer.debug.onShaderError = fallback;
      detach.push(() => target.removeEventListener("webglcontextlost", fallback));
      target.addEventListener("webglcontextlost", fallback);
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-.15, 1.15, .05, -1.15, .1, 5);
      camera.position.z = 2;
      const u = {
        time: { value: 0 }, scatter: { value: 0 }, dissolve: { value: 0 }, playing: { value: 0 },
        push: { value: 0 }, energy: { value: 0 }, age: { value: 0 }, pointer: { value: new THREE.Vector2(.59, .4) }
      };
      const loader = new THREE.TextureLoader();
      const maps = [asset("day.jpg"), publicUrl("/assets/heara/earth-topology-v2.png"), asset("earth-cloud-alpha-2k.png")];
      let pending = maps.length;
      const [day, relief, clouds] = maps.map(url => own(loader.load(url, () => {
        if (!disposed && --pending === 0) schedule();
      }, undefined, fallback)));
      clouds.wrapS = THREE.RepeatWrapping;
      const globe = new THREE.Mesh(own(new THREE.SphereGeometry(radius, 104, 72)), own(new THREE.ShaderMaterial({
        vertexShader: surfaceVertex, fragmentShader: earthFragment,
        uniforms: { ...u, day: { value: day }, relief: { value: relief }, clouds: { value: clouds } },
      })));
      globe.position.set(.59, -.4, 0);
      const dust = createEarthDust(radius, globe.material.uniforms);
      own(dust.geometry);
      own(dust.material);
      dust.position.copy(globe.position);
      const halo = new THREE.Mesh(own(new THREE.PlaneGeometry(radius * 2.4, radius * 2.4)), own(new THREE.ShaderMaterial({
        uniforms: u, vertexShader: surfaceVertex, fragmentShader: haloFragment, transparent: true, depthWrite: false
      })));
      halo.position.set(.59, -.4, -.34);
      const shadow = new THREE.Mesh(own(waveGeometry(true)), own(new THREE.ShaderMaterial({
        defines: { GROUND: 1 }, uniforms: u, vertexShader: glassVertex, fragmentShader: shadowFragment, transparent: true, depthWrite: false
      })));
      shadow.frustumCulled = false;
      shadow.renderOrder = -1;
      const marker = own(new THREE.PlaneGeometry(.061, .061));
      const gold = own(new THREE.ShaderMaterial({
        uniforms: u, vertexShader: surfaceVertex, fragmentShader: beaconFragment,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const lights = stations.map(([lon, lat]) => {
        const point = new THREE.Vector3(Math.cos(lon*rad)*Math.cos(lat*rad), Math.sin(lat*rad), -Math.sin(lon*rad)*Math.cos(lat*rad));
        const dot = new THREE.Mesh(marker, gold);
        dot.renderOrder = 1;
        scene.add(dot);
        return { dot, point };
      });
      // Capture the already lit globe once per frame. The glass is drawn last,
      // so the texture includes the changing limb, clouds and sound stations.
      const backdrop = own(new THREE.FramebufferTexture(1, 1));
      backdrop.magFilter = backdrop.minFilter = THREE.LinearFilter;
      const wave = new THREE.Mesh(own(waveGeometry()), own(new THREE.ShaderMaterial({
        uniforms: { ...u, backdrop: { value: backdrop } }, vertexShader: glassVertex, fragmentShader: glassFragment, transparent: true, depthWrite: false
      })));
      wave.frustumCulled = false;
      wave.renderOrder = 2;
      wave.onBeforeRender = () => renderer.copyFramebufferToTexture(backdrop);
      scene.add(globe, halo, dust, wave, shadow);

      function schedule() {
        if (!frame && !disposed && !failed && pending === 0 && visible && !document.hidden && Math.abs(current.current.progress) < 1) {
          frame = requestAnimationFrame(draw);
        }
      }
      const aim = new THREE.Vector2();
      let contact = false, velocity = 0;
      let longitude = 0;
      function draw(now: number) {
        frame = 0;
        const { active, reduced, progress, playing, dissolve = 0 } = current.current;
        if (disposed || failed || document.hidden || !visible || Math.abs(progress) >= 1) return;
        const dt = Math.min(.04, (now - last) / 1000);
        const amount = reduced ? 0 : THREE.MathUtils.clamp(dissolve, 0, 1);
        // Keep the last intact pose and cloud sample for the whole round trip,
        // including reversals that switch between scrolling and the button.
        if (amount === 0) {
          if (!reduced && active) elapsed += dt;
          longitude = .32 * Math.sin(elapsed * .072) + progress * .16;
        }
        last = now;
        u.time.value = elapsed;
        u.playing.value = playing && !reduced ? 1 : 0;
        u.dissolve.value = amount;
        u.scatter.value = THREE.MathUtils.smoothstep(amount, .06, .72);
        globe.visible = amount < .53;
        dust.visible = amount > .05;
        halo.visible = wave.visible = shadow.visible = u.scatter.value < 1;
        const age = Math.max(0, (now - hit) / 1000);
        if (!active || reduced) {
          contact = false;
          velocity = u.push.value = 0;
        } else {
          u.pointer.value.lerp(aim, 1 - Math.exp(-24 * dt));
          const force = (contact ? 1 : 0) - u.push.value;
          velocity += (force * 210 - 18 * velocity) * dt;
          u.push.value += velocity * dt;
        }
        u.age.value = reduced ? 0 : age;
        u.energy.value = reduced ? (age < .32 ? .45 : 0) : power * (1 - THREE.MathUtils.smoothstep(age, .28, 1.74));
        globe.rotation.set(36 * rad, -Math.PI/2 - 14*rad + longitude, 0);
        dust.quaternion.copy(globe.quaternion);
        for (const { dot, point } of lights) {
          dot.position.copy(point).multiplyScalar(radius + .005).applyQuaternion(globe.quaternion).add(globe.position);
          dot.visible = halo.visible && dot.position.z > 0;
        }
        rendering = true;
        try {
          renderer.render(scene, camera);
        } catch {
          failed = true;
        } finally {
          rendering = false;
        }
        if (failed) return fallback();
        if (disposed) return;
        if (!shown) {
          shown = true;
          setReady(true);
          current.current.onModelReady?.(true);
        }
        if (active && (!reduced || u.energy.value > 0)) schedule();
      }
      function interact(event: PointerEvent) {
        const down = event.type === "pointerdown";
        if (!current.current.active || (!down && current.current.reduced)) return;
        const rect = el.getBoundingClientRect();
        aim.set((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
        if (!contact) u.pointer.value.copy(aim);
        contact = true;
        const now = performance.now();
        if (down || now - hit > 650) {
          hit = now;
          power = down ? 1.15 : .42;
        }
        schedule();
      }
      function release() { contact = false; }
      function resize() {
        if (disposed || failed) return;
        try {
          resizeCanvas();
        } catch { fallback(); }
      }
      function resizeCanvas() {
        const side = Math.min(1350, Math.round(el.clientWidth * Math.min(devicePixelRatio, 1.75)));
        dust.material.uniforms.size.value = THREE.MathUtils.clamp(5 / Math.max(side, 1), .009, .012);
        renderer.setSize(Math.max(1, side*1.3), Math.max(1, side*1.2), false);
        if (backdrop.image.width !== target.width || backdrop.image.height !== target.height) {
          backdrop.dispose();
          backdrop.image.width = target.width;
          backdrop.image.height = target.height;
          backdrop.needsUpdate = true;
        }
        schedule();
      }
      const observer = new ResizeObserver(resize);
      detach.push(() => observer.disconnect());
      observer.observe(el);
      const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
      detach.push(() => visibility.disconnect());
      visibility.observe(el);
      const releases = ["pointerup", "pointerleave", "pointercancel"];
      detach.push(() => {
        document.removeEventListener("visibilitychange", schedule);
        el.removeEventListener("pointerdown", interact);
        el.removeEventListener("pointermove", interact);
        releases.forEach(name => el.removeEventListener(name, release));
      });
      el.addEventListener("pointerdown", interact, { passive: true });
      el.addEventListener("pointermove", interact, { passive: true });
      releases.forEach(name => el.addEventListener(name, release));
      document.addEventListener("visibilitychange", schedule);
      request.current = schedule;
      playWave.current = () => {
        aim.set(.51, .65);
        u.pointer.value.copy(aim);
        hit = performance.now();
        power = 1.15;
        schedule();
      };
      resize();
    }
  }, []);

  return <div ref={host} className="heara-world" onPointerDown={ready ? undefined : activate}
    style={{ position: "absolute", inset: 0, pointerEvents: props.active ? "auto" : "none" }}>
    {!ready && <Still pulse={pulse} />}
    <canvas aria-hidden="true" ref={canvas} style={{ position: "absolute", left: "-15%", top: "-5%", width: "130%", height: "120%",
      pointerEvents: "none", opacity: Number(ready) }} />
    <button type="button" aria-label="唤起声浪" disabled={!props.active} onClick={activate}
      style={{ position: "absolute", left: "26.4%", top: "7.4%", width: "65.2%", height: "65.2%",
        borderRadius: "50%", border: 0, padding: 0, background: "transparent", pointerEvents: "none" }} />
  </div>;
}
