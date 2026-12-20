import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Project } from "./HomePage";
import { timelineProjects } from "./ProjectsPage";
import { Arrow, caseLink, Credit, Preview, ProjectName, Stamp, Tags, track } from "./TapeCaseMedia";
import "../styles/tapeWorks.css";

export { TapeCase } from "./TapeCase";

function ArchiveHeader({ compact, change }: { compact: boolean; change: (index: boolean) => void }) {
  return (
    <header className="tw-mast">
      <h1 aria-label="全部作品">
        <svg viewBox="0 0 1200 174" aria-hidden="true">
          <text x="600" y="168" textAnchor="middle" textLength="1190" lengthAdjust="spacingAndGlyphs">PROJECT ARCHIVE</text>
        </svg>
      </h1>
      <div className="tw-console">
        <div className="tw-side"><span>A</span>全部作品<sup>{timelineProjects.length}</sup></div>
        <div className="tw-scale" aria-hidden="true">
          <span>01</span><i /><span>{timelineProjects.length}</span>
        </div>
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

// Measure stable grid cells, never the rotating faces. No render loop while idle.
function useScrollTilt(compact: boolean) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const grid = list.current;
    if (!grid || compact) return;
    const motion = matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
    const items = Array.from(grid.children) as HTMLElement[];
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!motion.matches) return;
      const height = window.innerHeight;
      const bounds = items.map(item => item.getBoundingClientRect());
      bounds.forEach(({ top, bottom }, index) => {
        if (bottom < -120 || top > height + 120) return;
        const phase = (top + bottom - height) / (height + bottom - top);
        items[index].style.setProperty("--tw-phase", phase.toFixed(3));
      });
    };
    const schedule = () => { if (!raf && motion.matches) raf = requestAnimationFrame(update); };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [compact]);
  return list;
}

function pointLight(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType === "touch") return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const clamp = (value: number) => Math.max(0, Math.min(value, 1)).toFixed(3);
  card.style.setProperty("--tw-x", clamp((event.clientX - bounds.left) / bounds.width));
  card.style.setProperty("--tw-y", clamp((event.clientY - bounds.top) / bounds.height));
}

function WorkCard({ project, index }: { project: Project; index: number }) {
  return (
    <a className="tw-card" href={caseLink(project)} onPointerMove={pointLight}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--tw-x");
        currentTarget.style.removeProperty("--tw-y");
      }}>
      <div className="tw-float">
        <div className="tw-plaque">
          <div className="tw-foil">
            <div className="tw-window" aria-hidden="true">
              <Preview project={project} compact={false} />
              <span className="tw-view">VIEW<br />CASE</span>
            </div>
            <h2><ProjectName title={project.title} /></h2>
            <p>{project.short}</p>
            <Credit project={project} />
            <div className="tw-trim">
              <span className="tw-id"><Stamp id={project.id} /><span>A{track(index)}</span></span>
              <Tags project={project} />
              <span className="tw-open"><Arrow direction="out" /></span>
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
  const list = useScrollTilt(compact);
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
