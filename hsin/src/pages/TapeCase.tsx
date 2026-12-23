import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Project } from "./HomePage";
import { timelineProjects } from "./ProjectsPage";
import { Arrow, caseLink, isPortrait, ProjectName, Stamp, type Still, Tags, track } from "./TapeCaseMedia";
import { CasePlacard, TapeCaseStory } from "./TapeCaseStory";
import { FrameControls, TapeExhibition } from "./TapeExhibition";
import "../styles/tapeExhibition.css";

function ReturnLink() {
  const origin = history.state?.tapeOrigin;
  const home = typeof origin === "string" && (origin === "#home" || origin.startsWith("#home?"));
  function back(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    if (home || origin === "#projects") {
      event.preventDefault();
      history.back();
    }
  }
  return <a className="tw-back" href={home ? origin : "#projects"} onClick={back}>
    <Arrow direction="left" />{home ? "首页作品" : "全部作品"}
  </a>;
}

function Visit({ project }: { project: Project }) {
  return <a href={project.url} target="_blank" rel="noreferrer">
    {project.visitLabel ?? "去访问"} <Arrow direction="out" />
  </a>;
}

function Frame({ image, lazy = false }: { image: Still; lazy?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="tw-unavailable">{image.alt}<small>图片暂时无法加载</small></span>
    : <img src={image.src} alt={image.alt} decoding="async" loading={lazy ? "lazy" : "eager"} onError={() => setFailed(true)} />;
}

type ViewerProps = {
  images: Still[];
  index: number;
  change: (index: number) => void;
};

function Lightbox({ images, index, change, close }: ViewerProps & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const image = images[index];
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  function move(next: number) {
    setZoomed(false);
    change(next);
  }
  function zoom(event: MouseEvent<HTMLButtonElement>) {
    const photo = event.currentTarget;
    const area = photo.parentElement!;
    const rect = photo.getBoundingClientRect();
    const x = event.detail ? (event.clientX - rect.left) / rect.width : 0.5;
    const y = event.detail ? (event.clientY - rect.top) / rect.height : 0.5;
    setZoomed(!zoomed);
    if (zoomed) return;
    requestAnimationFrame(() => {
      area.scrollLeft = x * area.scrollWidth - area.clientWidth / 2;
      area.scrollTop = y * area.scrollHeight - area.clientHeight / 2;
    });
  }
  return (
    <dialog className="tw-lightbox" aria-modal="true" ref={dialog} aria-label={image.label ?? image.alt} onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(index + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}>
      <button type="button" className="tw-close" aria-label="关闭大图" onClick={close}>
        <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.8"><path d="M5 5l14 14M5 19 19 5" /></svg>
      </button>
      <div className="tw-zoom-area" onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <button type="button" onClick={zoom} aria-label={zoomed ? "适应屏幕" : "放大细节"} aria-pressed={zoomed}>
          <Frame key={image.src} image={image} />
        </button>
      </div>
      <div className="tw-lightbox-info">
        <span>{image.label ?? image.alt}</span>
        <FrameControls images={images} index={index} change={move} />
      </div>
    </dialog>
  );
}

function Gallery({ project, images, open }: { project: Project; images: Still[]; open: (i: number) => void }) {
  const gallery = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = gallery.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    // A tall gallery scrolls with the article until its last row is in view.
    const measure = new ResizeObserver(() => node.style.setProperty("--tw-gallery-height", node.offsetHeight + "px"));
    measure.observe(node);
    return () => measure.disconnect();
  }, []);
  return (
    <aside className="tw-gallery" aria-label="项目图库" ref={gallery}>
      <header>
        <h2>项目图库 <sup>{track(images.length - 1)}</sup></h2>
        {project.url && <Visit project={project} />}
      </header>
      <div className="tw-shots" data-mixed={project.id === "meeting-workflow"}>
        {images.map((image, i) => (
          <figure key={image.src} data-portrait={isPortrait(project, i)}>
            <button type="button" onClick={() => open(i)} aria-label={"放大查看" + (image.label ?? image.alt)}>
              <Frame image={image} lazy />
              <span aria-hidden="true">+</span>
            </button>
            <figcaption>{image.label ?? image.alt}</figcaption>
          </figure>
        ))}
      </div>
    </aside>
  );
}

export function TapeCase({ id }: { id: string }) {
  const position = timelineProjects.findIndex(p => p.id === id);
  const project = timelineProjects[position];
  const next = timelineProjects[(position + 1) % timelineProjects.length];
  const story = useRef<HTMLElement>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  if (!project) return <main className="tw-case"><ReturnLink /></main>;
  const images = project.gallery ?? [];
  const wrap = (i: number) => (i + images.length) % images.length;
  function readStory() {
    story.current?.focus({ preventScroll: true });
    story.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    <main className="tw-case te-case">
      <div className="tw-hero te-hero">
        <nav aria-label="作品切换" className="tw-case-nav">
          <ReturnLink />
          <span><Stamp id={id} /> A{track(position)} / {timelineProjects.length}</span>
          <a href={caseLink(next)} aria-label={"下一件 " + next.title}>下一件 <Arrow /></a>
        </nav>
        <TapeExhibition project={project} open={setLightbox} />
        <div className="tw-caption">
          <div className="tw-heading">
            <h1><ProjectName title={project.title} /></h1>
            <p>{project.short}</p>
          </div>
          <div className="tw-round">
            <button type="button" onClick={readStory}>项目复盘 <Arrow direction="down" /></button>
          </div>
          <div className="tw-attributes">
            <Tags project={project} />
            {project.url ? <Visit project={project} /> : <span>项目链接暂未公开</span>}
          </div>
        </div>
      </div>
      <section className="te-placard" ref={story} tabIndex={-1} aria-label="项目复盘">
        <CasePlacard project={project} />
      </section>
      <div className="tw-reading">
        <TapeCaseStory project={project} />
        {images.length > 0 && <Gallery project={project} images={images} open={setLightbox} />}
      </div>
      <footer className="tw-next">
        <ReturnLink />
        <a className="tw-next-work" href={caseLink(next)}>
          <span>下一件　/　A{track((position + 1) % timelineProjects.length)}</span>
          <strong>{next.title}</strong>
          <Arrow />
        </a>
      </footer>
      {lightbox !== null &&
        <Lightbox images={images} index={lightbox} change={i => setLightbox(wrap(i))} close={() => setLightbox(null)} />}
    </main>
  );
}
