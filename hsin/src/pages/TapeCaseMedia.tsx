import { useState, type CSSProperties } from "react";
import { CoverGraphic } from "./TapeCaseCovers";
import type { Project } from "./HomePage";
import { portraitGalleryIds, ProjectArtwork } from "./ProjectsPage";

export type Still = NonNullable<Project["gallery"]>[number];

export const track = (index: number) => String(index + 1).padStart(2, "0");
export const caseLink = (project: Project) => "#projects/" + project.id;

export function isPortrait(project: Project, index: number) {
  return portraitGalleryIds.has(project.id) && (project.id !== "meeting-workflow" || index >= 2);
}

// A small one-colour stamp for each track, drawn on a 16 × 16 grid.
const stamps: Record<string, string> = {
  isnap: "M1 6V2h4M11 2h4v4M15 10v4h-4M5 14H1v-4M5 8h6M8 5v6",
  ipaste: "M5 3H2v12h12V3h-3M5 1h6v4H5zM5 8h6M5 11h4",
  "penguin-todo": "M1 2l2 2 3-3M8 3h7M1 7l2 2 3-3M8 8h7M1.5 11.5h3v3h-3zM8 13h7",
  "meeting-workflow": "M1 6v4m3-6v8m3-11v14m3-11v8m3-7v6m2-4v2",
  avora: "M6 11V4l8-2v7M6 7l8-2M2 11h4v3H2zM10 9h4v3h-4z",
  "ai-speed": "M1 3h10v10H1zM11 7l4-2v6l-4-2M4 6l3 2-3 2z",
  "ai-design": "M8 0v4H6v2H4v2H1m14 0h-3V6h-2V4H8M1 8h3v2h2v2h2v4m0-4h2v-2h2V8h3M2 1v3M.5 2.5h3M14 12v3m-1.5-1.5h3",
  "ai-ppt": "M0 2h16M2 3v8h12V3M8 11v4m-4 0 4-4 4 4M5 6h6M5 8h4",
  "ai-ppt-lab": "M8 5V3H6V2H1v10h5v1h2v1m0-9V3h2V2h5v10h-5v1H8z",
  heara: "M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2zM7 1 5 6v4l2 5m2 0 2-5V6L9 1M1 8h14",
  baoda: "M4 7V3h2V1h4v2h2v4h2v5h-2v2H4v-2H2V7zM5 7h2M9 7h2M6 10h4",
  "mainline-rush": "M8 1v3H6v3H4v2H2v4h4v-2h4v2h4V9h-2V7h-2V4H8M8 13v3",
  "furry-miles": "M2 5v4m4-8v5m4-5v5m4-1v4M6 8h4v2h2v4H4v-4h2z",
  "home-anywhere": "M0 8h2V6h2V4h2V2h4v2h2v2h2v2h2M3 8v6h4v-4h2v4h4V8",
  "lingua-float": "M1 2h14v10H7l-3 3v-3H1zM4 6h5m1 0h2M4 9h2m1 0h5",
  muldo: "M1 1h5v5H1zM10 10h5v5h-5zM9 3h4v4M3 9v4h4",
};

export function Stamp({ id }: { id: string }) {
  return (
    <svg className="tw-stamp" viewBox="-1 -1 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d={stamps[id]} />
    </svg>
  );
}

export function Arrow({ direction = "right" }: { direction?: "right" | "left" | "up" | "out" | "down" }) {
  return (
    <svg className={"tw-arrow tw-arrow--" + direction} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
      <path d="M2 12h19m-8-8 8 8-8 8" />
    </svg>
  );
}

export function ProjectName({ title }: { title: string }) {
  const [name, ...parts] = title.split(" / ");
  // Size against the available column. Mixed Han/Latin names can vary 3× in width.
  const units = (text: string, latin: number) => Array.from(text).reduce((sum, c) => sum + (/\p{Script=Han}/u.test(c) ? 1 : latin), 0);
  const width = units(name, .55);
  // Departure Mono advances 7/11 em. Only the archive uses the smaller secondary line.
  const cardWidth = units(name, 7 / 11) + units(title.slice(name.length), 7 / 11) * .53;
  return (
    <span className="tw-name" style={{ "--tw-units": Math.max(5.2, width), "--tw-card-units": Math.max(6, cardWidth) } as CSSProperties}>
      <span>{name}</span>{parts.length > 0 && <span className="tw-subname"> / {parts.join(" / ")}</span>}
    </span>
  );
}

export function Tags({ project }: { project: Project }) {
  return <span className="tw-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</span>;
}

export function Credit({ project }: { project: Project }) {
  return (
    <span className="tw-credit">
      <span>{project.period}</span>
      <span>{project.source === "company" ? "公司项目" : "个人项目"}</span>
      <span>{project.status}</span>
    </span>
  );
}

export function Concept({ project }: { project: Project }) {
  return (
    <div className="tw-concept">
      <CoverGraphic sound={project.id === "lingua-float"} />
      <ProjectArtwork project={project} />
      <span>概念封面</span>
    </div>
  );
}

// Cards use the original app triptychs. A blocked store image must never
// turn the entire link into an empty rectangle.
export function Preview({ project, compact, priority = false }: { project: Project; compact: boolean; priority?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const loading = priority ? "eager" : "lazy";
  const gallery = project.gallery;
  if (!gallery?.length) return <Concept project={project} />;

  const start = project.id === "meeting-workflow" ? 2 : 0;
  const phones = portraitGalleryIds.has(project.id);
  const available = gallery.filter(image => !failed.includes(image.src));
  const strip = gallery.slice(start, start + 3).filter(image => !failed.includes(image.src));
  const onFailure = (src: string) => setFailed(old => [...old, src]);
  if (phones && strip.length) {
    return (
      <div className={"tw-phones tw-phones--" + project.id}>
        {(compact ? strip.slice(0, 1) : strip).map(image => (
          <img key={image.src} src={image.src} loading={loading} decoding="async" alt="" onError={() => onFailure(image.src)} />
        ))}
      </div>
    );
  }
  const image = project.id === "ai-design" && available.includes(gallery[1]) ? gallery[1] : available[0];
  if (!image) return <div className="tw-unavailable"><Stamp id={project.id} />{project.title}</div>;
  return <img src={image.src} alt="" loading={loading} decoding="async" onError={() => onFailure(image.src)} />;
}
