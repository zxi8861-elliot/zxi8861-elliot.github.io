import type { CSSProperties } from "react";
import type { Project } from "./HomePage";
import { Arrow, Credit, track } from "./TapeCaseMedia";

type Section = Project["sections"][number];

function Chapter({ section, number }: { section: Section; number: string }) {
  const { label, text, knowledgeLinks, flow, rows, process, mappings, cards } = section;
  return (
    <section className="tw-chapter">
      <h2><span>{number}</span>{label}</h2>
      {text && <p>{text}</p>}
      {knowledgeLinks?.map((link, i) => (
        <a key={link.id} className="tw-related" href={"#notes?item=" + encodeURIComponent(link.id)}>
          <span>{track(i)}</span>{link.title}<Arrow direction="out" />
        </a>
      ))}
      {flow && <ol className="tw-flow">
        {flow.map((step, i) => <li key={step}>{step}{i < flow.length - 1 && <Arrow />}</li>)}
      </ol>}
      {rows && <table className="tw-methods">
        <thead><tr><th>教学方式</th><th>学习目标</th><th>课件表达</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.method}>
          <th scope="row">{row.method}</th><td>{row.goal}</td><td>{row.presentation}</td>
        </tr>)}</tbody>
      </table>}
      {process && <ol className="tw-process">
        {process.map((step, i) => <li key={step.title}>
          <span>{track(i)}</span><div><h3>{step.title}</h3><p>{step.detail}</p></div>
        </li>)}
      </ol>}
      {mappings?.map(mapping => (
        <div className="tw-point" key={mapping.title}>
          <h3>{mapping.title}</h3>
          <dl>
            <dt>生成输入</dt><dd>{mapping.input}</dd>
            <dt>页面呈现</dt><dd>{mapping.output}</dd>
          </dl>
        </div>
      ))}
      {cards?.map(card => (
        <div className="tw-point" key={card.title}>
          <h3>{card.title}</h3>
          {(card.problem || card.solution || card.check) && <dl>
            {card.problem && <><dt>问题</dt><dd>{card.problem}</dd></>}
            {card.solution && <><dt>处理方式</dt><dd>{card.solution}</dd></>}
            {card.check && <><dt>检查点</dt><dd>{card.check}</dd></>}
          </dl>}
          {card.text && <p>{card.text}</p>}
        </div>
      ))}
    </section>
  );
}

export function CasePlacard({ project }: { project: Project }) {
  const title = project.id === "meeting-workflow" || project.id === "avora"
    ? project.title.split(" / ")[0]
    : project.id.replaceAll("-", " ").toUpperCase();
  return (
    <>
      <h2 style={{ "--te-length": title.length } as CSSProperties}>{title}</h2>
      <dl>
        <div><dt>{project.category.toUpperCase()}</dt><dd><Credit project={project} /></dd></div>
        <div><dt>本人职责</dt><dd>{project.role}</dd></div>
        <div>
          <dt>代表结果</dt>
          <dd>{project.resultPoints?.length ? (
            <ol>{project.resultPoints.map(point => <li key={point}>{point}</li>)}</ol>
          ) : project.result}</dd>
        </div>
      </dl>
    </>
  );
}

export function TapeCaseStory({ project }: { project: Project }) {
  return (
    <article className="tw-story" aria-label={project.title + "项目复盘"}>
      {project.sections.map((section, i) => <Chapter section={section} number={track(i)} key={section.label} />)}
    </article>
  );
}
