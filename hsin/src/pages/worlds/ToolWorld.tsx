import { memo, useId, useState, type CSSProperties, type PointerEvent } from "react";
import { publicUrl } from "../../lib/publicUrl";
import type { WorldProps } from "./types";
import "./toolWorld.css";

const alpine = publicUrl("/assets/heara/alpine-valley-desktop.jpg");
const forest = publicUrl("/assets/heara/live-forest.jpg");
const limit = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const Book = memo(function Book() {
  const ribbon = useId();
  return <span className="tw-book" aria-hidden>
    <span className="tw-cover tw-back"/>
    <span className="tw-pages"/>
    <span className="tw-cut"/>
    <span className="tw-spine"/>
    <svg className="tw-ribbon" viewBox="0 0 100 120">
      <defs>
        <linearGradient id={ribbon} x2=".22" y2="1">
          <stop stopColor="#776da9" stopOpacity=".64"/>
          <stop offset=".24" stopColor="#f3ecff" stopOpacity=".74"/>
          <stop offset=".48" stopColor="#bcb1ef" stopOpacity=".57"/>
          <stop offset=".62" stopColor="#8f83c9" stopOpacity=".52"/>
          <stop offset=".81" stopColor="#faf7ff" stopOpacity=".7"/>
          <stop offset="1" stopColor="#b5a3f5" stopOpacity=".4"/>
        </linearGradient>
      </defs>
      <path fill={`url(#${ribbon})`} stroke="#847ab583" strokeWidth="1.5"
        d="M72 1H98C89 44 69 57 40 66Q3 78 6 117Q-4 76 31 60C55 49 66 35 72 1Z"/>
    </svg>
    <span className="tw-cover tw-front"/>
  </span>;
});

function Lesson({ active, reduced }: Pick<WorldProps,"active"|"reduced">) {
  const [turned, turn] = useState(false);
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (reduced || !active) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--tx", String(limit((e.clientX-left)/width-.5, -.5, .5)));
    e.currentTarget.style.setProperty("--ty", String(limit((e.clientY-top)/height-.5, -.5, .5)));
  }
  function resetTilt(e: PointerEvent<HTMLButtonElement>) {
    e.currentTarget.style.removeProperty("--tx");
    e.currentTarget.style.removeProperty("--ty");
  }
  return <button type="button" disabled={!active} className="tw-lesson"
    aria-label="课映，切换书本视角" aria-pressed={turned} onClick={() => turn(v => !v)}
    onPointerMove={tilt} onPointerDown={tilt} onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
    <Book/>
  </button>;
}

function Snap({ active }: Pick<WorldProps, "active">) {
  const id = useId();
  const [{ x,y }, setPoint] = useState({ x: 500, y: 465 });
  const [pinned, pin] = useState(false);
  function move(e: PointerEvent<SVGSVGElement>) {
    if (pinned || !active) return;
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    setPoint({ x: limit(p.x, 328, 672), y: limit(p.y, 354, 626) });
  }
  const photo = <image href={alpine} x="63" y="190" width="874" height="600" preserveAspectRatio="xMidYMid slice"/>;
  return <button className="tw-snap" type="button" aria-label="iSnap，固定或释放选区" aria-pressed={pinned}
    disabled={!active} onClick={() => pin(v => !v)}>
    <svg viewBox="0 0 1000 1000" aria-hidden onPointerDown={move} onPointerMove={move}>
      <defs>
        <clipPath id={id}><rect x="63" y="190" width="874" height="600" rx="33"/></clipPath>
        <clipPath id={id+"crop"}><rect x={x-237} y={y-140} width="474" height="280" rx="5"/></clipPath>
        <clipPath id={id+"lens"}><circle cx={x+186} cy={y+100} r="83"/></clipPath>
        <linearGradient id={id+"edge"} x2=".9" y2=".3">
          {["#fff","#8ac9f496","#edfdff96","#739be366","#f5ffff95","#c6e2ffa9","#fff"].map((color,i) =>
            <stop key={i} offset={i/6} stopColor={color}/>)}
        </linearGradient>
      </defs>
      <rect x="45" y="174" width="910" height="657" rx="50" fill={`url(#${id}edge)`} stroke="#fff" strokeWidth="3"/>
      <rect x="45" y="171" width="910" height="634" rx="50" fill="#e8fbff99" stroke="#fff" strokeWidth="5"/>
      <g clipPath={`url(#${id})`}>
        <g style={{ filter:"blur(5px) saturate(.78)" }}>{photo}</g>
        <rect x="63" y="190" width="874" height="600" fill="#20386d52"/>
        <g clipPath={`url(#${id}crop)`}>{photo}</g>
        <path d="M40 190H290L100 800H20ZM810 190H865L675 800H620Z" fill="#fff" opacity=".11"/>
        <path className="tw-glint" d="M0 190H65L-125 800H-190Z" fill="white" opacity=".14"/>
      </g>
      <g transform={`translate(${x} ${y})`} fill="none" stroke="white">
        <rect x="-237" y="-140" width="474" height="280" strokeWidth="12" stroke="#accfff77"/>
        <rect x="-237" y="-140" width="474" height="280" strokeWidth="3" strokeDasharray={pinned ? undefined : "9 6"}/>
        <path d="M-79 -140V140M79 -140V140M-237 -47H237M-237 47H237" opacity=".48"/>
        {[-1,1].flatMap(a => [-1,1].map(b => <path key={a+","+b} transform={`scale(${a} ${b})`}
          d="M193 140H237V96" strokeWidth="12" stroke={pinned ? "#ffc770" : "white"}/>))}
        <path d="M-18 0H18M0 -18V18" strokeWidth="3"/>
        <path d="M234 156L307 252" stroke="#84b7e08c" strokeWidth="31" strokeLinecap="round"/>
        <path d="M231 152L304 248" stroke={`url(#${id}edge)`} strokeWidth="27" strokeLinecap="round"/>
      </g>
      <g clipPath={`url(#${id}lens)`}>
        <g transform={`translate(${x+186} ${y+100}) scale(2) translate(${-x-186} ${-y-100})`}>{photo}</g>
      </g>
      <circle cx={x+186} cy={y+100} r="80" fill="none" stroke={`url(#${id}edge)`} strokeWidth="14"/>
      <circle cx={x+186} cy={y+100} r="71" fill="#fff1" stroke="white" strokeWidth="3"/>
      <path d={`M${x+130} ${y+94}q5 -46 60 -50`} fill="none" stroke="#fff9" strokeWidth="8"/>
    </svg>
  </button>;
}

function Paste({ active }: Pick<WorldProps, "active">) {
  const [focus, setFocus] = useState(1);
  const id = useId();
  return <div className="tw-paste">
    {["代码", "图片", "文字"].map((label,i) => <button key={label} type="button"
      disabled={!active} className="tw-clip" aria-label={`突出${label}片段`} aria-pressed={focus===i}
      onPointerEnter={() => setFocus(i)} onFocus={() => setFocus(i)} onClick={() => setFocus(i)}>
      <span className="tw-pane" aria-hidden>
        {i === 0 && <code><b>&lt;/&gt;</b><br/>const sky = [<br/>&nbsp; <em>'#85BAFF'</em>,<br/>&nbsp; <em>'#FFCF78'</em><br/>]</code>}
        {i === 1 && <img src={forest} alt="" draggable={false}/>}
        {i === 2 && <span className="tw-type">Aa<span/><span/><span/><span/></span>}
      </span>
    </button>)}
    <svg className="tw-copy" viewBox="0 0 1000 1000" aria-hidden>
      <defs>
        <linearGradient id={id} x2=".84" y2="1">
          <stop stopColor="#fff" stopOpacity=".85"/>
          <stop offset=".3" stopColor="#d7e5ff" stopOpacity=".32"/>
          <stop offset=".53" stopColor="#fff" stopOpacity=".78"/>
          <stop offset=".55" stopColor="#c2bffc" stopOpacity=".52"/>
          <stop offset="1" stopColor="#9680d4" stopOpacity=".62"/>
        </linearGradient>
      </defs>
      <g transform="translate(752 693) rotate(-11.25)" stroke="white" strokeWidth="4" fill={`url(#${id})`}>
        <path d="M-96 120H-168V-192H96V-120H-96Z"/>
        <rect x="-96" y="-120" width="264" height="312" rx="8"/>
        <path d="M-24-12H96M-24 36H96M-24 84H48" stroke="#433982" strokeWidth="17"/>
      </g>
    </svg>
  </div>;
}

export default function ToolWorld({ project, active, reduced, playing }: WorldProps) {
  return <div className="tw-tools" data-reduced={reduced} data-active={active}
    style={{ "--tw-speed": playing ? "3s" : "5s", pointerEvents: active ? "auto" : "none" } as CSSProperties}>
    {project.id === "ai-ppt-lab" ? <Lesson active={active} reduced={reduced}/> :
      project.id === "isnap" ? <Snap active={active}/> : <Paste active={active}/>}
  </div>;
}
