import { useCallback, useEffect, useId, useRef, useState } from "react";
import { publicUrl } from "../../lib/publicUrl";
import type { WorldProps } from "./types";
import { BossSwitch } from "./BossSwitch";
import "./bossWorld.css";

export default function BossWorld({ active, reduced, playing }: WorldProps) {
  const uid = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const mousePressed = useRef(false);
  const [combo, setCombo] = useState(0);
  const [spriteReady, setSpriteReady] = useState(false);
  const motion = active && !reduced;
  const hit = useCallback(() => setCombo(n => n + 1), []);

  useEffect(() => {
    if (!active) return;
    const press = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.metaKey ||
          event.altKey || event.ctrlKey || event.shiftKey || document.hidden) return;
      if (event.target !== document.body && event.target !== trigger.current) return;
      if (/^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(event.code)) hit();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [active, hit]);

  useEffect(() => {
    if (!combo) return;
    const reset = window.setTimeout(() => setCombo(0), 1100);
    return () => window.clearTimeout(reset);
  }, [combo]);

  const critical = combo > 0 && combo % 5 === 0;
  return <div className="boss-world" data-motion={motion} data-combo={combo} data-playing={playing}>
    <svg viewBox="0 0 1000 1000" aria-hidden="true">
      <defs>
        <radialGradient id={uid + "-shade"}>
          <stop stopColor="#563657" stopOpacity=".38"/>
          <stop offset="1" stopColor="#775892" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id={uid + "-light"}>
          <stop stopColor="#fffff6"/>
          <stop offset=".42" stopColor="#ffda92" stopOpacity=".57"/>
          <stop offset="1" stopColor="#ffd494" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="732" cy="352" rx="354" ry="335" fill={`url(#${uid}-light)`}/>
      <ellipse cx="554" cy="875" rx="478" ry="108" fill={`url(#${uid}-shade)`}/>
      <g className="boss-float">
        <g key={combo} className={combo ? "boss-strike" : undefined}>
          <BossSwitch uid={uid}/>
          <ellipse cx="309" cy="721" rx="158" ry="30" fill={`url(#${uid}-shade)`}/>
          <g className="boss-man" data-ready={spriteReady}>
            <image className="boss-rest" href={publicUrl("/assets/baoda-boss.webp")} x="49" y="266" width="505" height="505"/>
            <image className="boss-stunned" onLoad={() => setSpriteReady(true)} href={publicUrl("/assets/worlds/boss/hit-contact.png")} x="78" y="285" width="450" height="450"/>
          </g>
          {combo > 0 && <>
            {motion && <g transform="translate(304 441)">
              <g className="boss-impact">
                {Array.from({length: critical ? 12 : 8}, (_, i) =>
                  <g key={i} transform={`rotate(${i * (critical ? 30 : 45)}) translate(0 ${168 + i % 3 * 31})`}>
                    <path d="M-9 0H9V27H17V50H-2V29H-9Z" fill={i % 2 ? "#ff5220" : "#ffb203"} stroke="white" strokeWidth="4"/>
                    {critical && i % 3 === 0 && <use href={"#" + uid + "-spark"} y="73"/>}
                  </g>)}
              </g>
            </g>}
            <text x="691" y="125" textAnchor="middle" className="boss-count">
              {critical ? "CRIT!" : "COMBO"} ×{combo}
            </text>
          </>}
        </g>
      </g>
    </svg>
    <button ref={trigger} className="boss-trigger" type="button" disabled={!active}
      aria-label="敲击键帽，暴打老板"
      onPointerDown={event => {
        mousePressed.current = event.isPrimary && event.button === 0 && event.pointerType === "mouse";
        if (mousePressed.current) hit();
      }}
      onPointerCancel={() => { mousePressed.current = false; }}
      onClick={event => {
        // Touch clicks arrive only after a tap, so swiping past the key does not score.
        if (!event.detail || !mousePressed.current) hit();
        mousePressed.current = false;
      }}/>
  </div>;
}
