import { memo, useState } from "react";
import { publicUrl } from "../../lib/publicUrl";
import type { WorldProps } from "./types";
import "./gardenWorld.css";

const species = ["camellia", "monstera", "lavender", "plum", "succulent", "lily"];
const planted: Record<number, [number, number]> = {
  2: [1, 225], 4: [0, 408], 6: [3, 248], 8: [2, 155],
  13: [5, 142], 16: [4, 96], 18: [1, 139], 21: [4, 93], 26: [2, 126],
};

// Two projected calendar axes. Keep drawing and hit testing on the same lattice.
const days = Array.from({ length: 28 }, (_, i) => {
  const col = i % 7 - 3, row = Math.floor(i / 7) - 1.5;
  const day = i + 1;
  const [plant, size] = planted[day] ?? [(day * 5 + Math.floor(i / 7)) % species.length, 0];
  return {
    day, plant, size, x: 504 + col * 105 - row * 62, y: 528 + col * 31 + row * 64,
    rise: day === 4 ? 31 : size ? 13 : 0,
    edge: Math.max(Math.abs(col) / 3, Math.abs(row) / 1.5),
  };
});
const depthOrder = days.map((_, i) => i).sort((a, b) => days[a].y - days[b].y);
const face = "matrix(1 .295 -.59 .61 0 0)";
const glass = [
  ["sea", "#8acbbb", "#304e5d", "#d0f5ea", "#f7fbff"],
  ["rose", "#eeb8c7", "#664e64", "#ffe0e4", "#fff9f1"],
  ["ice", "#abcada", "#35465d", "#dff4fa", "#fbfffd"],
];

const GardenDefs = memo(function GardenDefs() {
  return <defs>
    <radialGradient id="gw-shade">
      <stop stopColor="#0b3938" stopOpacity=".77"/>
      <stop offset=".53" stopColor="#145550" stopOpacity=".34"/>
      <stop offset="1" stopColor="#298578" stopOpacity="0"/>
    </radialGradient>
    <radialGradient id="gw-sun">
      <stop stopColor="#fff9cf"/>
      <stop offset=".43" stopColor="#ffefc5" stopOpacity=".62"/>
      <stop offset="1" stopColor="#fff4d0" stopOpacity="0"/>
    </radialGradient>
    <radialGradient id="gw-blush">
      <stop stopColor="#fd6c92" stopOpacity=".9"/>
      <stop offset=".62" stopColor="#ff84a4" stopOpacity=".7"/>
      <stop offset="1" stopColor="#ffadc4" stopOpacity="0"/>
    </radialGradient>
    <linearGradient id="gw-flare">
      <stop stopColor="white" stopOpacity="0"/><stop offset=".5" stopColor="white"/>
      <stop offset="1" stopColor="white" stopOpacity="0"/>
    </linearGradient>
    <path id="gw-star" d="M-30 0Q-2-1 0-41Q2-1 30 0Q2 2 0 41Q-2 2-30 0" fill="white"/>
    {glass.map(([tone, mid, dark, light, pearl]) => <g key={tone}>
      <linearGradient id={'gw-side-'+tone}>
        {[dark, light, mid, dark, mid, pearl, mid, dark, light, dark, pearl, mid, dark, light].map((color, i) =>
          <stop key={i} offset={[0,.035,.07,.12,.42,.59,.61,.635,.66,.69,.78,.86,.96,1][i]} stopColor={color}/>)}
      </linearGradient>
      <linearGradient id={'gw-top-'+tone} x2=".82" y2="1">
        <stop stopColor="white"/><stop offset=".18" stopColor={light}/>
        <stop offset=".46" stopColor={pearl}/><stop offset=".49" stopColor="white"/>
        <stop offset=".51" stopColor={pearl}/><stop offset=".89" stopColor={light}/>
        <stop offset="1" stopColor={mid}/>
      </linearGradient>
      <g id={'gw-block-'+tone} strokeLinejoin="round">
        <path d="M-77 13V56Q-77 60-69 62L12 86Q21 89 28 83L74 35Q77 32 77 27V-14L19 40Z"
          fill={'url(#gw-side-'+tone+')'} stroke={dark} strokeWidth="1.8" opacity=".76"/>
        <path d="M-76 23L19 51L76-6V24L20 83L-76 55Z" fill={mid} opacity=".28"/>
        <path d="M-75 18L18 50L76-8L20 72Z" fill="white" opacity=".26"/>
        <path d="M-74 55L16 82Q21 83 25 80L75 29M-71 22L-71 55M23 49V79M73-8V27"
          fill="none" stroke="white" strokeWidth="2" opacity=".8"/>
        <path d="M-75 50L20 78L74 24" stroke={dark} opacity=".47" fill="none" strokeWidth="3"/>
        <g transform={face}>
          <rect x="-50" y="-50" width="100" height="100" rx="10" fill={light} fillOpacity=".43" stroke={dark} strokeWidth="2"/>
          <rect x="-50" y="-52" width="100" height="100" rx="10" fill={'url(#gw-top-'+tone+')'} fillOpacity=".76" stroke="white" strokeWidth="3"/>
          <rect x="-45" y="-47" width="90" height="90" rx="7" fill="none" stroke={mid} strokeWidth="1.8" opacity=".52"/>
          <path d="M-42-48H42M-48 34V-33M-38 44H38" stroke="white" strokeWidth="2.7" opacity=".85"/>
        </g>
      </g>
    </g>)}
    {species.map(name => <image key={name} id={'gw-'+name} href={publicUrl('/assets/worlds/garden/'+name+'.png')}
      x="-50" y="-94" width="100" height="100"/>)}
    <mask id="gw-petals" maskUnits="userSpaceOnUse" x="-50" y="-94" width="100" height="100">
      <use href="#gw-camellia"/>
    </mask>
  </defs>;
});

function Pot({ plant, size }: { plant: number; size: number }) {
  return <g transform={`scale(${size / 100})`}>
    <ellipse cx="-7" cy="0" rx="29" ry="6.8" fill="url(#gw-shade)" transform="rotate(7)"/>
    <ellipse cy="-1" rx="18" ry="3.6" fill="url(#gw-shade)"/>
    <use href={'#gw-'+species[plant]} className="gw-paint"/>
    {plant === 0 && <circle cx="-10" cy="-76" r="11.5" fill="url(#gw-blush)" mask="url(#gw-petals)" style={{ mixBlendMode: "multiply" }}/>}
  </g>;
}

export default function GardenWorld({ active, progress, reduced, playing }: WorldProps) {
  const [preview, setPreview] = useState(0);
  const [selection, setSelection] = useState({ day: 0, count: 0 });
  const [focusDay, setFocusDay] = useState(11);
  const phase = reduced ? 0 : Math.min(1, Math.max(0, (Math.abs(progress) - .2) / .8));
  const hover = active ? preview : 0;
  const dates = days.map(cell => {
    const drift = phase * phase * (cell.edge * 250 + 36);
    const checked = selection.day === cell.day;
    const hot = hover === cell.day;
    const lift = checked ? 19 : hot ? 10 : 0;
    const x = cell.x + drift * (cell.x - 500) / 400;
    const y = cell.y - cell.rise + drift * Math.sin(cell.day * 7.2);
    // Keep the confirmation and its hit area inside the raised glass rim.
    const badgeX = x + (cell.day % 7 === 0 ? -16 : 9);
    const badgeY = y + (cell.day % 7 === 0 || cell.day > 21 ? 6 : 23);
    return { ...cell, x, y, lift, checked, hot, badgeX, badgeY };
  });
  const cells = depthOrder.map(index => dates[index]);
  const selected = dates[selection.day - 1];
  function select(day: number) {
    setSelection(prev => ({ day, count: prev.count + 1 }));
    setFocusDay(day);
  }
  return <svg viewBox="0 0 1000 1000" className="gw-world" role="group" aria-label="植物日历"
    data-motion={active && !reduced} data-playing={playing} onPointerLeave={() => setPreview(0)}>
    <GardenDefs/>
    <ellipse cx="650" cy="237" rx="355" ry="258" fill="url(#gw-sun)"/>
    <ellipse cx="535" cy="752" rx="469" ry="123" transform="rotate(16 535 752)" fill="url(#gw-shade)" opacity=".62"/>
    {cells.map(({ day, x, y, checked, hot, lift, size }) => {
      const tone = checked || hot || [4, 7, 9, 19, 24, 28].includes(day) ? "rose" : size || day % 3 === 0 ? "sea" : "ice";
      return <g key={day} transform={`translate(${x} ${y})`}>
        <g className="gw-lift" style={{ transform: `translateY(-${lift}px)` }}>
          <use href={'#gw-block-'+tone}/>
          {!size && !checked && !hot && <text transform={face} y="11" textAnchor="middle"
            fill={tone === "rose" ? "#994864" : "#276560"}>{day}</text>}
        </g>
      </g>;
    })}
    {cells.map(({ day, x, y, size, plant, checked, hot, lift }) => {
      if (!size && !checked && !hot) return null;
      const height = checked ? Math.max(size * 1.04, 193) : hot ? Math.max(size * 1.08, 126) : size;
      return <g key={day} transform={`translate(${x} ${y - lift + 7})`}>
        <g key={checked ? selection.count : "rest"} className={checked || (hot && !size) ? "gw-grow" : ""}>
          <Pot plant={plant} size={height}/>
        </g>
      </g>;
    })}
    {[[473,199],[875,473],[119,528]].map(([x,y], i) =>
      <g key={i} transform={`translate(${x} ${y}) scale(${.42 + i % 3 * .2})`}>
        <use href="#gw-star" className="gw-spark" style={{ animationDelay: -i * .87 + "s" }}/>
        <rect x="-60" y="-2" width="120" height="4" fill="url(#gw-flare)"/>
      </g>)}
    {cells.map(({ day, x, y, checked, lift, hot, size }) => (!checked && (hot || size)) &&
      <text key={day} x={x + (day % 7 === 0 ? -4 : 12)} y={y + 39 - lift} fontSize="27" textAnchor="middle" fill="#175450"
        stroke="#edfffc" strokeWidth="5" paintOrder="stroke">{day}</text>)}
    {selected &&
      <g transform={`translate(${selected.badgeX} ${selected.badgeY})`}>
        <g key={selection.count} className="gw-confirm">
          <rect x="-62" y="-28" width="124" height="55" rx="24" fill="#08775c" stroke="white" strokeWidth="4"/>
          <text x="-20" y="11" textAnchor="middle" fill="white">{selected.day}</text>
          <path d="M10-2l11 12 23-25" fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
      </g>}
    {active && dates.map(({ day, x, y, checked, size }) =>
      <g key={day} transform={`translate(${x} ${y})`} role="button" aria-label={day+" 日，勾选任务"} aria-pressed={checked}
        className="gw-date" tabIndex={focusDay === day ? 0 : -1} data-day={day}
        onPointerEnter={e => { if (e.pointerType !== "touch") setPreview(day); }}
        onPointerLeave={() => setPreview(0)}
        onClick={event => { event.stopPropagation(); select(day); }}
        onKeyDown={event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) select(day);
            return;
          }
          const offset = ({ ArrowLeft: -1, ArrowRight: 1, ArrowDown: 7, ArrowUp: -7 } as Record<string, number>)[event.key];
          if (!offset) return;
          event.preventDefault();
          const next = (day - 1 + offset + 28) % 28 + 1;
          setFocusDay(next);
          event.currentTarget.ownerSVGElement?.querySelector<SVGGElement>(`[data-day="${next}"]`)?.focus({preventScroll: true});
        }}>
        {size >= 200 && <ellipse cx="0" cy={-size * .51} rx={size * .26} ry={size * .34} fill="transparent"/>}
        <path d="M-84 17L-22-48L84-17L22 48Z" fill="transparent"/>
      </g>)}
    {active && selected && <rect x={selected.badgeX - 62} y={selected.badgeY - 28}
      width="124" height="55" rx="24" fill="transparent" pointerEvents="all" cursor="pointer"
      onClick={event => { event.stopPropagation(); select(selection.day); }}/>}
  </svg>;
}
