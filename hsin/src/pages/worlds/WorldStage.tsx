import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { caseLink, Stamp, track } from "../TapeCaseMedia";
import type { WorldProps } from "./types";
import "./worldStage.css";

const Exhibit = lazy(() => import("./BookWorld"));

type StageProps = Pick<WorldProps, "project" | "progress" | "active" | "playing" | "reduced"> & { index: number; count: number };
type Caption = { name: string; line: string };
export const captions: Record<string, Caption> = {
  "ai-ppt-lab": { name: "KEYING", line: "这道题，拖一拖就懂了。" },
  heara: { name: "HEARA", line: "闭上眼，听卡伦堡的浪。" },
  isnap: { name: "ISNAP", line: "截一块，贴在手边。" },
  ipaste: { name: "IPASTE", line: "刚才复制的那句，还在。" },
  "penguin-todo": { name: "PENGUIN TODO", line: "明天再拖，今天先勾一项。" },
  baoda: { name: "BOSS BASH", line: "这一拳，送给周一。" },
  "mainline-rush": { name: "MAINLINE RUSH", line: "先躲一炮，再还两炮。" },
  "furry-miles": { name: "FURRY MILES", line: "下个弯，抄近路还是看风景？" },
  "home-anywhere": { name: "HOME ANYWHERE", line: "把沙发挪到中央公园旁。" },
  "lingua-float": { name: "LINGUA FLOAT", line: "没听清？字幕替你留了一份。" },
  muldo: { name: "MULDO", line: "给任务找几个搭档。" },
};

function smoothstep(start: number, end: number, distance: number) {
  const t = Math.min(1, Math.max(0, (distance - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Label({ project, index, count, progress }: StageProps) {
  const { name, line } = captions[project.id];
  const [primary, secondary] = project.title.split(" / ");
  const subtitle = project.id === "ai-ppt-lab" ? secondary :
    /\p{Script=Han}/u.test(primary) ? primary : secondary ?? project.tags[0];
  const serial = track(index) + " / " + track(count - 1);
  const distance = Math.abs(progress);
  const opacity = Math.min(1, Math.max(0, (.40 - distance) / (.40 - .23)));
  return (
    <div className="ws-copy" style={{
      opacity,
      transform: `translateY(${-Math.sign(progress) * (1 - opacity) * 4}dvh)`,
    }}>
      <div className="ws-counter">{serial}</div>
      <a className="ws-link" href={caseLink(project)} data-project={project.id}
        aria-label={serial + " " + name + " " + subtitle + "，查看项目"}>
        <strong className="ws-name">{name.replace(" ", "\n")}</strong>
        <span className="ws-summary">
          <span><b>{subtitle}</b><span>{line}</span></span>
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
            <circle cx="20" cy="20" r="18.8" />
            <path d="M13 27 27 13M13 13h14v14" />
          </svg>
        </span>
      </a>
    </div>
  );
}

function Still({ project }: Pick<StageProps, "project">) {
  const [failed, setFailed] = useState(false);
  const cover = project.cover ?? project.gallery?.[0]?.src;
  return (
    <a className="ws-still" href={caseLink(project)} aria-label={project.title + "，查看项目"}>
      {cover && !failed
        ? <img src={cover} alt="" onError={() => setFailed(true)} />
        : <Stamp id={project.id} />}
    </a>
  );
}

export function WorldStage(props: StageProps) {
  const { active, project, progress, reduced } = props;
  const fade = reduced ? 0 : smoothstep(.34, .66, Math.abs(progress));
  const fallback = <Still project={project} />;
  return (
    <section className="ws-stage" data-track={props.index + 1} inert={!active} aria-label={project.title}>
      <div className="ws-art" data-world={project.id} inert={Math.abs(progress) > .13} style={{ opacity: 1 - fade }}>
        <SceneBoundary fallback={fallback}>
          <Suspense fallback={null}>
            <Exhibit assembled={Math.abs(progress) <= .13} project={project} active={active} reduced={reduced} fallback={fallback} />
          </Suspense>
        </SceneBoundary>
      </div>
      <Label {...props} />
    </section>
  );
}
