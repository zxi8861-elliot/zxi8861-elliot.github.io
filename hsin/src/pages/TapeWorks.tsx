import { useLayoutEffect, useRef, useState } from "react";
import type { Project } from "./HomePage";
import { timelineProjects } from "./ProjectsPage";
import { Arrow, caseLink, Credit, Preview, ProjectName, Stamp, Tags, track } from "./TapeCaseMedia";
import { createFoil } from "./TapeCaseFoil";
import "../styles/tapeWorks.css";

export { TapeCase } from "./TapeCase";

function ArchiveHeader({ compact, change }: { compact: boolean; change: (index: boolean) => void }) {
  return (
    <header className="tw-mast">
      <h1>Project Archive</h1>
      <div className="tw-console">
        <div className="tw-side"><span>A</span>全部作品<sup>{timelineProjects.length}</sup></div>
        <span className="tw-rule" aria-hidden="true" />
        <div className="tw-switch" role="group" aria-label="作品视图">
          <button type="button" aria-pressed={!compact} onClick={() => change(false)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z" /></svg>
            卡片
          </button>
          <button type="button" aria-pressed={compact} onClick={() => change(true)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 2h14v2H1zm0 5h14v2H1zm0 5h14v2H1z" /></svg>
            索引
          </button>
        </div>
      </div>
    </header>
  );
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

// Measure the fixed cells so the rotating card surfaces never affect pointer tracking.
function useCardLight(compact: boolean) {
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    const grid = list.current;
    if (!grid || compact) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const cards = Array.from(grid.children, (cell, index) => ({
      cell: cell as HTMLElement,
      canvas: cell.querySelector<HTMLCanvasElement>(".tw-grain"),
      index, x: 0, y: 0, phase: 0, width: 0, height: 0, ready: false,
      paint: undefined as ReturnType<typeof createFoil>,
    }));
    let pointer: { x: number; y: number } | null = null;
    let raf = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const update = () => {
      raf = 0;
      const animate = motion.matches;
      const height = window.innerHeight;
      const bounds = cards.map(card => card.cell.getBoundingClientRect());
      cards.forEach(card => {
        const { top, bottom, left, width, height: h } = bounds[card.index];
        if (!card.canvas || !width || !h) return;
        if (bottom < -240 || top > height + 240) {
          if (card.paint) {
            card.canvas.width = 0;
            card.paint = undefined;
            card.ready = false;
          }
          return;
        }
        const visible = top <= height + 50 && bottom >= -50;
        if (!visible && card.ready && card.width === width && card.height === h) return;
        const phase = animate ? clamp((top + bottom - height) / (height + h)) : 0;
        const dx = pointer ? (pointer.x - left) * 2 / width - 1 : 0;
        const dy = pointer ? (pointer.y - top) * 2 / h - 1 : 0;
        const distance = Math.max(0, Math.abs(dx) - 1, Math.abs(dy) - 1);
        const gain = animate ? 1 / (1 + distance * 5) : 0;
        const follow = (value: number, target: number) => {
          if (!animate || Math.abs(value - target) < .003) return target;
          schedule();
          return value + (target - value) * .26;
        };
        const x = follow(card.x, clamp(dx) * gain);
        const y = follow(card.y, clamp(dy) * gain);
        if (card.width !== width || card.height !== h) {
          card.width = width;
          card.height = h;
          card.paint = undefined;
        } else if (card.ready && x === card.x && y === card.y && phase === card.phase) return;
        card.paint ??= createFoil(card.canvas, card.index);
        card.ready = card.paint?.(x, y, phase, visible) ?? true;
        if (!card.ready) {
          schedule();
          return;
        }
        card.cell.style.setProperty("--tw-x", x.toFixed(3));
        card.cell.style.setProperty("--tw-y", y.toFixed(3));
        card.cell.style.setProperty("--tw-phase", phase.toFixed(3));
        card.x = x;
        card.y = y;
        card.phase = phase;
      });
    };
    const move = (event: PointerEvent) => {
      if (!motion.matches || !event.isPrimary) return;
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const leave = () => { pointer = null; schedule(); };
    const release = (event: PointerEvent) => { if (event.pointerType === "touch") leave(); };
    update();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(grid);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", leave);
    document.addEventListener("pointerleave", leave);
    motion.addEventListener("change", leave);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", leave);
      document.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", leave);
    };
  }, [compact]);
  return list;
}

function WorkCard({ project, index }: { project: Project; index: number }) {
  return (
    <a className="tw-card" href={caseLink(project)}>
      <div className="tw-float">
        <div className="tw-plaque">
          <div className="tw-foil">
            <canvas className="tw-grain" aria-hidden="true" width={0} height={0} />
            <div className="tw-window" aria-hidden="true">
              <Preview project={project} compact={false} priority={index < 2} />
              <span className="tw-view">VIEW<br />CASE</span>
            </div>
            <h2><ProjectName title={project.title} /></h2>
            <p>{project.short}</p>
            <Credit project={project} />
            <div className="tw-trim">
              <span className="tw-id"><Stamp id={project.id} /><span>A{track(index)}</span></span>
              <Tags project={project} />
              <svg className="tw-open" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6 1h8v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V6h1V4h2V2h2Z" />
                <path d="M6 10h8m-4-4v1h1v1h1v1h1v2h-1v1h-1v1h-1v1" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </a>
  );
}

function IndexRow({ project, index }: { project: Project; index: number }) {
  return (
    <a className="tw-row" href={caseLink(project)}>
      <span className="tw-index-no">A{track(index)}</span>
      <div className="tw-thumb" aria-hidden="true"><Preview project={project} compact /></div>
      <h2>{project.title}</h2>
      <Tags project={project} />
      <Credit project={project} />
      <Arrow direction="out" />
    </a>
  );
}

export function TapeWorks() {
  const [compact, setCompact] = useState(() => history.state?.tapeView === "index");
  const list = useCardLight(compact);
  function changeView(index: boolean) {
    // Keep the view with its own history entry so the shell restores the right layout.
    history.replaceState({ ...history.state, tapeView: index ? "index" : "cards" }, "");
    setCompact(index);
  }
  return (
    <main className="tw-archive">
      <ArchiveHeader compact={compact} change={changeView} />
      <ol className={compact ? "tw-index" : "tw-wall"} ref={list} aria-label="项目实践">
        {timelineProjects.map((project, index) => (
          <li key={project.id}>
            {compact ? <IndexRow project={project} index={index} /> : <WorkCard project={project} index={index} />}
          </li>
        ))}
      </ol>
      <footer className="tw-end">
        <a href="#projects">回到顶部 <Arrow direction="up" /></a>
        <a href="#notes">B / 笔记 <Arrow /></a>
      </footer>
    </main>
  );
}
