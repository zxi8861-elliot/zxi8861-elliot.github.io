import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import TargetCursor from "../components/Target_cursor";
import LuckySnake from "../components/LuckySnake";
import { KnowledgeDirectory, KnowledgeReader } from "../components/KnowledgeLibrary";
import { Contact, projects, type Project } from "./HomePage";

type Mode = "Projects" | "Notes" | "Contact";
const modes: Mode[] = ["Projects", "Notes", "Contact"];
const labels: Record<Mode, string> = { Projects: "项目实践", Notes: "知识沉淀", Contact: "联系我" };
const timelineOrder = [
  "meeting-workflow", "avora", "ai-speed", "ai-design",
  "ai-ppt", "ai-ppt-lab", "heara", "baoda",
  "mainline-rush", "furry-miles", "home-anywhere", "lingua-float",
  "muldo",
];
export const timelineProjects = timelineOrder.map((id) => projects.find((project) => project.id === id)).filter((project): project is Project => Boolean(project));
const timelineColumns = 4;
const timelineRows = Math.ceil(timelineProjects.length / timelineColumns);
export const portraitGalleryIds = new Set(["ai-speed", "avora", "meeting-workflow"]);

function timelineColumn(index: number) {
  const position = index % timelineColumns;
  return Math.floor(index / timelineColumns) % 2 === 0 ? position + 1 : timelineColumns - position;
}

// Follow the same alternating rows as the cards, stopping at the last occupied column.
const trackPath = timelineProjects.map((_, index) => {
  const x = (timelineColumn(index) - 0.5) * (1000 / timelineColumns);
  if (index === 0) return `M ${x} 150`;
  if (index % timelineColumns) return `H ${x}`;
  const turn = x > 500 ? 35 : -35;
  return `c ${turn} 0 ${turn} 20 ${turn} 40 v 220 c 0 20 0 40 ${-turn} 40`;
}).join(" ");

function maxNotesDirectoryWidth() {
  const rail = window.innerWidth <= 1180 ? 90 : 110;
  const available = window.innerWidth - rail - 12;
  return Math.max(260, Math.min(Math.round(available * 0.45), available - 320));
}

function initialNotesDirectoryWidth() {
  const rail = window.innerWidth <= 1180 ? 90 : 110;
  const available = window.innerWidth - rail - 12;
  const saved = Number(localStorage.getItem("notes-directory-width"));
  return Math.min(saved || Math.round(available * 0.35), maxNotesDirectoryWidth());
}

function readLocation() {
  const [route, query] = window.location.hash.slice(1).split("?");
  const [slug, routeProjectId] = route.split("/");
  const mode: Mode = slug === "notes" ? "Notes" : slug === "contact" ? "Contact" : "Projects";
  const selectedId = routeProjectId ?? new URLSearchParams(query).get("selected");
  const selected = timelineProjects.find((project) => project.id === selectedId);
  const requestedKnowledgeId = new URLSearchParams(query).get("item") ?? "agent-edit-message";
  const knowledgeId = requestedKnowledgeId === "uiux-location-audio" || requestedKnowledgeId === "uiux" || requestedKnowledgeId === "motion" ? "uiux-libraries" : requestedKnowledgeId;
  return { mode, id: selected?.id ?? null, knowledgeId };
}

function titleText(project: Project) {
  return project.title.split(/(\s+\/\s+|\s+·\s+)/).map((part, index) => (
    <span key={`${part}-${index}`}>{part}</span>
  ));
}

function projectImage(project: Project) {
  return project.gallery?.[0]?.src ?? project.cover;
}

export function ProjectArtwork({ project, detail = false }: { project: Project; detail?: boolean }) {
  if (!detail && portraitGalleryIds.has(project.id) && project.gallery?.length) {
    const previews = project.id === "meeting-workflow" ? project.gallery.slice(2, 5) : project.gallery.slice(0, 3);
    return (
      <div className={`project-artwork-screenshots project-artwork-screenshots--${project.id}`} aria-label={`${project.title}应用截图预览`}>
        {previews.map((image) => <img key={image.src} src={image.src} alt="" />)}
      </div>
    );
  }
  const image = !detail && project.id === "ai-design"
    ? project.gallery?.[1]?.src ?? projectImage(project)
    : projectImage(project);
  if (image) return <img className="project-art-image" src={image} alt={`${project.title}项目展示`} />;
  return (
    <div className={`project-artwork project-artwork--${project.id}${detail ? " is-detail" : ""}`} aria-label={`${project.title}项目视觉封面`}>
      <span className="project-artwork-kicker">{project.source === "company" ? "COMPANY PROJECT" : "PERSONAL PROJECT"}</span>
      <strong>{project.id === "avora" ? "AVORA" : project.id === "meeting-workflow" ? "MEETING → MAKING" : project.id === "muldo" ? "MulDo" : project.id === "lingua-float" ? "LINGUA / FLOAT" : "PPT / REIMAGINED"}</strong>
      <span className="project-artwork-caption">{project.id === "avora" ? "IMAGE · MUSIC · STORY" : project.id === "meeting-workflow" ? "AGENT SKILLS · CONTENT WORKFLOW" : project.id === "muldo" ? "PEOPLE · AGENTS · PROJECTS" : project.id === "lingua-float" ? "LOCAL AUDIO · LIVE CAPTIONS · TRANSLATION" : "A NEW GENERATION EXPERIENCE"}</span>
      <i aria-hidden="true" />
    </div>
  );
}

type TimelinePosition = { page: number; panel: number };

function ProjectTimeline({ onOpen, position }: { onOpen: (id: string) => void; position: RefObject<TimelinePosition> }) {
  const scrollPanel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = scrollPanel.current!;
    // The desktop timeline scrolls inside the panel. On mobile the document scrolls.
    panel.scrollTop = position.current.panel;
    window.scrollTo(0, position.current.page);
    return () => {
      position.current = { page: window.scrollY, panel: panel.scrollTop };
    };
  }, [position]);

  return (
    <section className="project-overview-panel">
      <div className="panel-toolbar"><span>// 项目实践</span><span>{String(timelineProjects.length).padStart(2, "0")} PROJECTS / CURATED ORDER</span></div>
      <div ref={scrollPanel} className={`project-overview-scroll${timelineRows > 2 ? " has-extra-row" : ""}`}>
        <div className={`project-timeline-board${timelineRows > 2 ? " has-extra-row" : ""}`}>
          <svg className="project-timeline-track" viewBox={`0 0 1000 ${timelineRows * 300}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={trackPath} />
          </svg>
          <div className={`project-timeline-grid${timelineRows > 2 ? " has-extra-row" : ""}`} style={{ "--timeline-rows": timelineRows } as CSSProperties}>
            {timelineProjects.map((project, index) => {
              const row = Math.floor(index / timelineColumns);
              const visualColumn = timelineColumn(index);
              return (
                <button
                  className={`project-timeline-card cursor-target row-${row + 1} col-${visualColumn}`}
                  key={project.id}
                  style={{ gridColumn: visualColumn, gridRow: row + 1 }}
                  onClick={() => onOpen(project.id)}
                  aria-label={`打开${project.title}项目详情`}
                >
                  <span className="project-timeline-card-art">
                    <ProjectArtwork project={project} />
                    <span className="project-source-badge">{project.source === "company" ? "公司项目" : project.status === "搭建中" ? "个人项目 · 搭建中" : "个人项目"}</span>
                  </span>
                  <span className="project-timeline-card-copy">
                    <span className="project-timeline-card-heading"><strong>{titleText(project)}</strong><time>{project.period}</time></span>
                    <span className="project-timeline-tags">{project.tags.map((tag) => <em key={tag}>{tag}</em>)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="status-bar"><span>ZHANG XINYU / PROJECTS</span><span>SELECTED WORK · CURATED ORDER</span></div>
    </section>
  );
}

function ProjectCase({ project, onBack }: { project: Project; onBack: () => void }) {
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string; label?: string } | null>(null);
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [project.id]);
  useEffect(() => {
    if (!lightboxImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImage]);

  return (
    <section className="project-case-page">
      <div className="panel-toolbar project-case-toolbar">
        <div className="project-case-crumb">
          <button className="project-case-back cursor-target" onClick={onBack}>← 全部项目</button>
          <span>/</span>
          <strong>{project.title}</strong>
        </div>
        <div className="project-case-meta">
          <span>{project.period} / {project.source === "company" ? "公司项目" : "个人项目"}</span>
          <span>/</span>
          <span>ZHANG XINYU / PROJECTS</span>
        </div>
      </div>
      <div className="project-case-columns">
        <article className="project-case-story">
          <div className="project-case-story-scroll">
            <h1>{titleText(project)}</h1>
            <p className="project-case-lede">{project.short}</p>
            <div className="project-case-tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            {project.resultPoints?.length ? <section className="project-case-owner-results">
              <span>本人职责 <strong>（{project.role}）</strong></span>
              <ol>{project.resultPoints.map((point) => <li key={point}>{point}</li>)}</ol>
            </section> : <div className="project-case-facts">
              <div><span>本人职责</span><p>{project.role}</p></div>
              <div><span>代表结果</span><p>{project.result}</p></div>
            </div>}
            {project.sections.map((section, index) => (
              <section className="project-case-section" key={section.label}>
                <span>{String(index + 1).padStart(2, "0")} / {section.label}</span>
                {section.text && <p>{section.text}</p>}
                {section.knowledgeLinks && <div className="project-case-knowledge-links">
                  {section.knowledgeLinks.map((link, linkIndex) => <a key={link.id} href={`#notes?item=${encodeURIComponent(link.id)}`}>
                    <span>0{linkIndex + 1}</span><strong>{link.title}</strong><em aria-hidden="true">↗</em>
                  </a>)}
                </div>}
                {section.flow && <div className="project-case-flow" aria-label={section.flow.join(" 到 ")}>
                  {section.flow.map((step, stepIndex) => <div className="project-case-flow-step" key={step}>
                    <strong>{step}</strong>{stepIndex < section.flow!.length - 1 && <span aria-hidden="true">→</span>}
                  </div>)}
                </div>}
                {section.rows && <div className="project-case-table-scroll" role="region" aria-label="教学方式与课件表达" tabIndex={0}>
                  <table className="project-case-method-table">
                    <thead><tr><th>教学方式</th><th>学习目标</th><th>课件表达</th></tr></thead>
                    <tbody>{section.rows.map((row) => <tr key={row.method}><th scope="row">{row.method}</th><td>{row.goal}</td><td>{row.presentation}</td></tr>)}</tbody>
                  </table>
                </div>}
                {section.process && <ol className="project-case-process">
                  {section.process.map((step, stepIndex) => <li key={step.title}>
                    <span className="project-case-process-index">{String(stepIndex + 1).padStart(2, "0")}</span>
                    <div><strong>{step.title}</strong><p>{step.detail}</p></div>
                  </li>)}
                </ol>}
                {section.mappings && <div className="project-case-mappings">
                  {section.mappings.map((mapping) => <article className="project-case-mapping" key={mapping.title}>
                    <h3>{mapping.title}</h3><div><span>生成输入</span><p>{mapping.input}</p></div><div><span>页面呈现</span><p>{mapping.output}</p></div>
                  </article>)}
                </div>}
                {section.cards && <div className="project-case-cards">
                  {section.cards.map((card) => <div className="project-case-card" key={card.title}>
                    <strong>{card.title}</strong>
                    {card.problem && <div className="project-case-challenge-part"><span>问题</span><p>{card.problem}</p></div>}
                    {card.solution && <div className="project-case-challenge-part"><span>处理方式</span><p>{card.solution}</p></div>}
                    {card.check && <div className="project-case-challenge-part"><span>检查点</span><p>{card.check}</p></div>}
                    {card.text && <p>{card.text}</p>}
                  </div>)}
                </div>}
              </section>
            ))}
          </div>
        </article>
        <aside className="project-case-visuals">
          <div className={`project-case-gallery${project.id === "meeting-workflow" ? " project-case-gallery--mixed" : portraitGalleryIds.has(project.id) ? " project-case-gallery--portrait" : ""}`}>
            {project.gallery?.length ? project.gallery.map((image, index) => (
              <figure className={project.id === "meeting-workflow" ? `project-case-gallery-item--${index < 2 ? "landscape" : "portrait"}` : undefined} key={image.src}>
                <button className="project-case-image-open" type="button" onClick={() => setLightboxImage(image)} aria-label={`放大查看${image.label ?? image.alt}`}>
                  <img src={image.src} alt={image.alt} />
                  <span>点击查看大图</span>
                </button>
                <figcaption><span>{image.label ?? `${String(index + 1).padStart(2, "0")} / PROJECT VIEW`}</span><span>{String(index + 1).padStart(2, "0")}</span></figcaption>
              </figure>
            )) : <div className="project-case-art-fallback"><ProjectArtwork project={project} detail /></div>}
          </div>
          {project.url ? <div className="project-case-visit-dock"><a className="project-visit-button cursor-target" href={project.url} target="_blank" rel="noreferrer">{project.visitLabel ?? "去访问"} <span aria-hidden="true">↗</span></a></div> : <div className="project-case-link-note">项目链接暂未公开</div>}
        </aside>
      </div>
      {lightboxImage && <div className="project-image-lightbox" role="dialog" aria-modal="true" aria-label={lightboxImage.label ?? "项目图片大图"} onClick={() => setLightboxImage(null)}>
        <button className="project-image-lightbox-close" type="button" aria-label="关闭大图" onClick={() => setLightboxImage(null)}>×</button>
        <figure onClick={(event) => event.stopPropagation()}>
          <img src={lightboxImage.src} alt={lightboxImage.alt} />
          {lightboxImage.label && <figcaption>{lightboxImage.label}</figcaption>}
        </figure>
      </div>}
    </section>
  );
}

export function ProjectsPage() {
  const [view, setView] = useState(readLocation);
  const timelinePosition = useRef<TimelinePosition>({ page: 0, panel: 0 });
  const [directoryWidth, setDirectoryWidth] = useState(initialNotesDirectoryWidth);
  const resizeStart = useRef<{ x: number; width: number } | null>(null);
  useEffect(() => {
    const sync = () => setView(readLocation());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    const fitDirectory = () => {
      setDirectoryWidth((width) => Math.min(width, maxNotesDirectoryWidth()));
    };
    window.addEventListener("resize", fitDirectory);
    return () => window.removeEventListener("resize", fitDirectory);
  }, []);

  const selected = timelineProjects.find((project) => project.id === view.id);
  const changeMode = (mode: Mode) => { window.location.hash = mode.toLowerCase(); };
  const openProject = (projectId: string) => { window.location.hash = `projects/${projectId}`; };
  const backToProjects = () => { window.location.hash = "projects"; };
  const beginPanelResize = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    resizeStart.current = { x: event.clientX, width: directoryWidth };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const movePanelResize = (event: PointerEvent<HTMLDivElement>) => {
    if (!resizeStart.current) return;
    const width = Math.min(maxNotesDirectoryWidth(), Math.max(260, resizeStart.current.width + event.clientX - resizeStart.current.x));
    setDirectoryWidth(width);
    localStorage.setItem("notes-directory-width", String(width));
  };
  const endPanelResize = () => { resizeStart.current = null; };

  return (
    <>
      <TargetCursor spinDuration={2} hideDefaultCursor={false} parallaxOn hoverDuration={0.2} />
      <main className={`portfolio-shell${view.mode === "Notes" ? " notes-layout" : ""}${view.mode === "Projects" ? selected ? " project-case-layout" : " project-overview-layout" : ""}`} style={view.mode === "Notes" ? { "--notes-directory-width": `${directoryWidth}px` } as CSSProperties : undefined}>
        <aside className="nav-rail">
          <div className="brand-block">
            <button className="brand-mark cursor-target" onClick={() => changeMode("Projects")}>Hsin</button>
            <span className="brand-year">AI PM / PORTFOLIO 2026</span>
          </div>
          <nav className="nav-links" aria-label="主导航">
            {modes.map((mode, index) => <button key={mode}
              className={`nav-item cursor-target${view.mode === mode ? " active" : ""}`}
              onClick={() => changeMode(mode)} aria-current={view.mode === mode ? "page" : undefined}>
              <span className="nav-icon">0{index + 1}</span><span>{labels[mode]}</span>
            </button>)}
          </nav>
        </aside>

        {view.mode === "Projects" ? selected ? <ProjectCase key={selected.id} project={selected} onBack={backToProjects} /> : <ProjectTimeline onOpen={openProject} position={timelinePosition} /> : <>
          <section className="content-panel">
            <div className="panel-toolbar"><span>// {labels[view.mode]}</span><span>0{modes.indexOf(view.mode) + 1} / INDEX</span></div>
            <div className="work-index">
              {view.mode === "Notes" ? <KnowledgeDirectory
                activeId={view.knowledgeId}
                onSelect={(id) => { window.location.hash = `notes?item=${encodeURIComponent(id)}`; }}
              /> : <Contact />}
            </div>
            <div className="status-bar"><span>ZHANG XINYU / {view.mode.toUpperCase()}</span><span>{labels[view.mode]}</span></div>
          </section>
          {view.mode === "Notes" ? <>
            <div className="notes-panel-resizer" role="separator" aria-label="拖动调整目录与阅读区宽度" aria-orientation="vertical" aria-valuemin={260} aria-valuemax={maxNotesDirectoryWidth()} aria-valuenow={directoryWidth} tabIndex={0}
              onPointerDown={beginPanelResize} onPointerMove={movePanelResize} onPointerUp={endPanelResize} onPointerCancel={endPanelResize}
              onKeyDown={(event) => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); setDirectoryWidth((width) => { const nextWidth = Math.max(260, Math.min(maxNotesDirectoryWidth(), width + (event.key === "ArrowRight" ? 24 : -24))); localStorage.setItem("notes-directory-width", String(nextWidth)); return nextWidth; }); } }} />
            <section className={`preview-panel notes-preview-panel${view.knowledgeId.startsWith("ppt-") ? "" : " notes-article-panel"}`}>
            <div className="panel-toolbar"><span>// {view.knowledgeId.startsWith("ppt-") ? "搭建中" : view.knowledgeId.startsWith("editor-") ? "编辑器产品与技术" : view.knowledgeId.startsWith("muldo-") ? "MulDo / Agent 协作研究" : view.knowledgeId.startsWith("uiux-") || view.knowledgeId.startsWith("motion-") ? "UI/UX 与前端体验" : "AI Agent 实战难点"}</span><span>KNOWLEDGE / 02</span></div>
            <KnowledgeReader activeId={view.knowledgeId} />
            </section>
          </> : <section className="preview-panel lucky-snake-panel">
            <div className="panel-toolbar"><span>// 好运游戏</span><span>PLAY / 01</span></div>
            <div className="lucky-snake-scroll"><LuckySnake /></div>
          </section>}
        </>}
      </main>
    </>
  );
}
