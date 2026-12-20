import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { KnowledgeDirectory, KnowledgeReader, publishedNotes } from "../components/KnowledgeLibrary";
import "../styles/studioNotes.css";

const widthKey = "notes-directory-width";
const minWidth = 260;

function requestedWidth() {
  try {
    return Number(localStorage.getItem(widthKey)) || null;
  } catch {
    return null;
  }
}

function useDirectoryRail() {
  const [viewport, setViewport] = useState(innerWidth);
  const [preferred, setPreferred] = useState(requestedWidth);
  const drag = useRef({ x: 0, width: 0 });
  useEffect(() => {
    const update = () => setViewport(innerWidth);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const maxWidth = Math.max(minWidth, Math.min(600, Math.round(viewport * .42), viewport - 540));
  const clamp = (value: number) => Math.min(maxWidth, Math.max(minWidth, Math.round(value)));
  const width = clamp(preferred ?? Math.min(430, viewport * .29));

  function resize(value: number) {
    const next = clamp(value);
    setPreferred(next);
    try {
      localStorage.setItem(widthKey, String(next));
    } catch {
      // The divider still works when site storage is disabled.
    }
  }

  return {
    layout: { "--rail-width": width + "px" } as CSSProperties,
    divider: <div role="separator" className="studio-divider" aria-label="拖动调整目录与阅读区宽度"
      aria-orientation="vertical" aria-valuemin={minWidth} aria-valuemax={maxWidth} aria-valuenow={width}
      tabIndex={0}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault();
        drag.current = { x: event.clientX, width };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          resize(drag.current.width + event.clientX - drag.current.x);
        }
      }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          resize(width + (event.key === "ArrowLeft" ? -24 : 24));
        }
      }}
    />,
  };
}

function NotesIndex() {
  return (
    <main className="studio-paper studio-notes">
      <header className="studio-notes-head">
        <h1 aria-label="笔记 · 项目实战经验">
          <svg viewBox="0 0 1000 184" aria-hidden="true">
            <text x="0" y="177" textLength="994" lengthAdjust="spacingAndGlyphs">FIELD NOTES</text>
          </svg>
        </h1>
        <div className="studio-hub" aria-hidden="true"><i /><b>B</b></div>
      </header>
      <div className="studio-notes-count">
        <span>项目实战经验</span><i aria-hidden="true" /><span>[ {publishedNotes.length} ]</span>
      </div>
      <KnowledgeDirectory />
      <footer className="studio-notes-end">
        <a href="#notes">回到顶部 ↑</a>
        <a href="#contact">联系 →</a>
      </footer>
    </main>
  );
}

function backToNotes(event: MouseEvent<HTMLAnchorElement>) {
  if (history.state?.tapeOrigin === "#notes" && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    history.back();
  }
}

function Reader({ index }: { index: number }) {
  const active = publishedNotes[index];
  const next = publishedNotes[index + 1];
  const { layout, divider } = useDirectoryRail();
  useEffect(() => { document.title = active.title + " · HSIN 笔记"; }, [active]);
  return (
    <main className="studio-paper studio-reader" style={layout}>
      <aside className="studio-rail">
        <a href="#notes" onClick={backToNotes}><b>FIELD NOTES</b><span>← 笔记目录</span></a>
        <KnowledgeDirectory activeId={active.id} />
      </aside>
      {divider}
      <div className="studio-page">
        <div className="studio-folio">
          <a href="#notes" onClick={backToNotes}>← 笔记目录</a>
          <span>B / {String(index + 1).padStart(2, "0")} — {publishedNotes.length}</span>
        </div>
        <KnowledgeReader key={active.id} activeId={active.id} />
        <footer className="studio-notes-end">
          <a href="#notes" onClick={backToNotes}>← 笔记目录</a>
          {next && <a href={next.href}>下一篇 → <span>{next.title}</span></a>}
        </footer>
      </div>
    </main>
  );
}

export default function StudioNotesPage({ item }: { item: string | null }) {
  const id = item && ["uiux-location-audio", "uiux", "motion"].includes(item) ? "uiux-libraries" : item;
  const index = publishedNotes.findIndex(note => note.id === id);
  return index === -1 ? <NotesIndex /> : <Reader index={index} />;
}
