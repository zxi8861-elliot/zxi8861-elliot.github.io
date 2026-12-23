import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import "@fontsource-variable/inter-tight/wght.css";
import "@fontsource/barlow-condensed/latin-500.css";
import "./styles/global.css";
import { timelineProjects } from "./pages/ProjectsPage";
import { PaperGrid, TapeHome } from "./pages/TapeHome";
import { CaseCursor } from "./pages/CaseCursor";
import { TapeCase, TapeWorks } from "./pages/TapeWorks";
import { StudioContactPage } from "./pages/StudioContactPage";
import { StudioSound, useTapeAudio } from "./pages/StudioSound";
import "./styles/studio.css";

const StudioNotesPage = lazy(() => import("./pages/StudioNotesPage"));

function readRoute() {
  const hash = location.hash || "#home";
  const [path, query] = hash.slice(1).split("?");
  const [slug, id] = path.split("/");
  const params = new URLSearchParams(query);
  if (slug === "notes") return { hash, page: "notes", item: params.get("item"), title: "笔记" } as const;
  if (slug === "contact") return { hash, page: "contact", title: "联系" } as const;
  if (["projects", "work", "lab"].includes(slug)) {
    const selected = id || params.get("selected");
    const project = timelineProjects.find((entry) => entry.id === selected);
    if (project) return { hash, page: "case", id: project.id, title: project.title } as const;
    return { hash, page: "projects", title: "全部作品" } as const;
  }
  const track = slug === "home" ? params.get("track") : null;
  const stop = timelineProjects.findIndex(project => project.id === track) + 1;
  return { hash, page: "home", stop, title: "AI 产品经理作品集" } as const;
}

type Route = ReturnType<typeof readRoute>;
type Position = { y: number; height: number; width: number; viewport: number };

function position(): Position {
  return { y: window.scrollY, height: document.documentElement.scrollHeight, width: innerWidth, viewport: innerHeight };
}

// Each visit owns its position, including repeated visits to the same case.
function useTapeRoute() {
  const [route, setRoute] = useState(readRoute);
  const restore = useRef<Position | undefined>(undefined);
  const content = useRef<HTMLDivElement>(null);
  const serial = useRef(0);
  const navigated = useRef(false);

  useLayoutEffect(() => {
    const oldMode = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const positions = new Map<string, Position>();
    const lastIndex = new Map<string, { position: Position; tapeView?: string; tapeFolders?: string[] }>();
    let current = readRoute();
    const nextKey = () => `${performance.timeOrigin}-${++serial.current}`;
    let key: string = history.state?.tapeKey ?? nextKey();
    history.replaceState({ ...history.state, tapeKey: key }, "");
    restore.current = history.state?.tapePosition;

    const save = () => {
      if (history.state?.tapeKey !== key) return;
      const point = position();
      if (current.page === "home" || current.page === "projects" || (current.page === "notes" && !current.item)) {
        const { tapeView, tapeFolders } = history.state;
        lastIndex.set(current.hash, { position: point, tapeView, tapeFolders });
      }
      history.replaceState({ ...history.state, tapePosition: point }, "");
    };
    const navigate = () => {
      const next = readRoute();
      navigated.current = true;
      positions.set(key, position());

      if (history.state?.tapeKey) {
        key = history.state.tapeKey;
        restore.current = positions.get(key) ?? history.state.tapePosition;
      } else {
        key = nextKey();
        // Native hash navigation creates an empty entry. Preserve origin on back/forward.
        const returning = current.page === "case" || (current.page === "notes" && current.item);
        const index = returning ? lastIndex.get(next.hash) : undefined;
        history.replaceState({
          ...history.state, tapeKey: key, tapeOrigin: current.hash,
          tapeView: index?.tapeView, tapeFolders: index?.tapeFolders,
        }, "");
        restore.current = index?.position;
      }
      current = next;
      setRoute(next);
    };
    const rememberLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || link.target || link.hasAttribute("download")) return;
      if (link.hash === location.hash) {
        event.preventDefault();
        window.scrollTo(0, 0);
        content.current?.focus({ preventScroll: true });
      } else save();
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("pagehide", save);
    document.addEventListener("click", rememberLink);
    return () => {
      history.scrollRestoration = oldMode;
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("click", rememberLink);
    };
  }, []);

  useLayoutEffect(() => {
    document.title = `HSIN · ${route.title}`;
    if (navigated.current) {
      // Home listens for transport keys on the document body and its stage.
      if (route.page !== "home") content.current?.focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    }
    const target = restore.current;
    // TapeHome positions fresh track links against the measured scroll step.
    // History entries (including y = 0) always take precedence.
    if (!target && route.page === "home" && route.stop) return;
    if (!target?.y) {
      window.scrollTo(0, 0);
      return;
    }
    const recover = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const changed = target.width !== innerWidth || target.viewport !== innerHeight;
      const y = changed && target.height > target.viewport
        ? target.y * max / (target.height - target.viewport)
        : target.y;
      window.scrollTo(0, y);
      return max >= y && max > 0;
    };
    // A lazy reader or gallery can be shorter than its saved offset on first paint.
    if (recover() || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { if (recover()) stop(); });
    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
    const timeout = window.setTimeout(stop, 1800);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    observer.observe(document.body);
    return stop;
  }, [route]);

  return { route, content };
}

function StudioHeader({ page, audio }: { page: Route["page"]; audio: ReturnType<typeof useTapeAudio> }) {
  const bar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const sync = () => bar.current?.toggleAttribute("data-raised", window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [page]);

  return (
    <header className="studio-bar" ref={bar}>
      <a className="studio-brand" href="#home" aria-label="HSIN AI 产品与游戏 首页" aria-current={page === "home" ? "page" : undefined}>
        <svg viewBox="0 0 36 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.65">
          <path d="M10 20a8 8 0 1 1 7.16-11.58l1.68 3.36A8 8 0 1 0 26 4H10" />
          <path d="M26 4a8 8 0 1 1-7.16 11.58l-1.68-3.36A8 8 0 1 0 10 20h16" />
          <circle cx="10" cy="12" r="2.4" /><circle cx="26" cy="12" r="2.4" />
        </svg>
        <span>HSIN</span>
        <small>AI 产品与游戏</small>
      </a>
      <StudioSound audio={audio} />
      <nav aria-label="主导航">
        <a href="#projects" aria-current={page === "projects" ? "page" : page === "case" ? "location" : undefined}>
          <span>A / 全部作品</span><sup>{timelineProjects.length}</sup>
        </a>
        <a href="#notes" aria-current={page === "notes" ? "page" : undefined}>B / 笔记</a>
        <a href="#contact" aria-current={page === "contact" ? "page" : undefined}>联系</a>
      </nav>
    </header>
  );
}

export default function App() {
  const { route, content } = useTapeRoute();
  const audio = useTapeAudio();
  return (
    <div className="tape-site" data-page={route.page}>
      {(route.page === "projects" || route.page === "notes" || route.page === "contact") && (
        <div className="th-stage studio-backdrop" aria-hidden="true"><PaperGrid /></div>
      )}
      <button className="studio-skip" onClick={() => content.current?.focus()}>跳至正文</button>
      {(route.page === "home" || route.page === "projects") && <CaseCursor key={route.page} />}
      <StudioHeader page={route.page} audio={audio} />
      <div className="studio-content" role={route.page === "home" ? "main" : undefined} ref={content} tabIndex={-1}>
        {route.page === "home" && <TapeHome playing={audio.active} hash={route.hash} stop={route.stop} />}
        {route.page === "projects" && <TapeWorks />}
        {route.page === "case" && <TapeCase key={route.id} id={route.id} />}
        {route.page === "notes" && (
          <Suspense fallback={<div className="studio-loading" role="status" aria-label="加载笔记" />}>
            <StudioNotesPage item={route.item} />
          </Suspense>
        )}
        {route.page === "contact" && <StudioContactPage />}
      </div>
    </div>
  );
}
