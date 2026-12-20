import { memo, useEffect, useId, useRef } from "react";
import { signalOpening } from "../opening";

const Still = memo(function Still() {
  const id = useId();
  const glass = `url(#${id}-glass)`, foil = `url(#${id}-foil)`, rim = `url(#${id}-rim)`;
  return (
    <svg viewBox="-66 -53 132 106" style={{ display: "block", width: "100%", height: "100%" }}
      fill="none" strokeWidth=".27" stroke="#596483">
      <defs>
        <linearGradient id={id + "-glass"} x2="1" y2=".32">
          <stop stopColor="#b2cde1" stopOpacity=".83" /><stop offset=".18" stopColor="#fff" stopOpacity=".38" />
          <stop offset=".23" stopColor="#fff" stopOpacity=".77" /><stop offset=".48" stopColor="#dbe3ec" stopOpacity=".25" />
          <stop offset=".8" stopColor="#d4ecfb" stopOpacity=".62" /><stop offset="1" stopColor="#ebebf3" stopOpacity=".53" />
        </linearGradient>
        <linearGradient id={id + "-foil"} x2=".85" y2=".55">
          <stop stopColor="#303748" /><stop offset=".17" stopColor="#9fb4ce" /><stop offset=".27" stopColor="#fff" />
          <stop offset=".36" stopColor="#b5c7de" /><stop offset=".61" stopColor="#475167" />
          <stop offset=".8" stopColor="#dde5ed" /><stop offset=".87" stopColor="#fff" /><stop offset="1" stopColor="#414b60" />
        </linearGradient>
        <linearGradient id={id + "-rim"} x2=".4" y2="1">
          <stop stopColor="#5e6883" /><stop offset=".12" stopColor="#fff" /><stop offset=".26" stopColor="#93accc" />
          <stop offset=".55" stopColor="#cbd4e1" /><stop offset=".63" stopColor="#fff" />
          <stop offset=".87" stopColor="#495272" /><stop offset=".96" stopColor="#fafcff" /><stop offset="1" stopColor="#97a0bc" />
        </linearGradient>
        <mask id={id + "-wall"} stroke="none">
          <rect x="-51.5" y="-30" width="100" height="63.5" rx="4" fill="white" />
          <rect x="-48.5" y="-33" width="100" height="63.5" rx="4" fill="black" />
        </mask>
      </defs>
      <g transform="rotate(-12) scale(.966 .967) skewX(-4)">
        <rect x="-51.5" y="-30" width="100" height="63.5" rx="4" fill={rim} mask={`url(#${id}-wall)`} />
        <rect x="-50.9" y="-30" width="99" height="62.8" rx="3.8" stroke="#fff" fill={glass} fillOpacity=".34" />
        <rect x="-48.5" y="-33" width="100" height="63.5" rx="4" stroke={foil} strokeWidth="1.1" fill={glass} fillOpacity=".62" />
        <rect x="-47.5" y="-32" width="98" height="61.5" rx="3.4" stroke="#fff" strokeWidth=".65" />
        <rect x="-44" y="-24" width="91" height="42" rx="4" stroke={rim} strokeWidth=".66" />
        <path d="M-38 -6 -40 26H40L38 -6" stroke={foil} strokeWidth="1.1" />
        {[-1, 1].map(s => (
          <g key={s}>
            <g transform={`translate(${20.8 * s},-2)`}>
              <circle r="18.6" fill={glass} fillOpacity=".36" stroke={rim} strokeWidth="1.25" />
              <circle r="15" stroke={foil} strokeOpacity=".58" strokeWidth="5.95" />
              <circle r="17.8" stroke="#fff" /><circle r="12" stroke="#6c7292" />
              <circle r="11.5" stroke={rim} strokeWidth="1.1" fill={glass} fillOpacity=".44" />
              <circle r="9.9" stroke="#fff" strokeWidth=".6" />
              <circle r="7.2" stroke={rim} strokeWidth="1.9" />
              <circle r="5.93" stroke="#fff" strokeWidth=".55" />
              {[0, 60, 120, 180, 240, 300].map(a => (
                <rect key={a} transform={`rotate(${a + s * 14})`} x="-1.17" y="3.9" width="2.34" height="2.47" rx=".5" fill={foil} />
              ))}
            </g>
            {[-27, 27].map(y => (
              <g key={y} transform={`translate(${45.3 * s + 1.5},${y - 1})`}>
                <circle r="2.44" stroke="#fff" fill={rim} /><circle r="1.55" fill={foil} />
                <path d="M-.81 0H.81M0 -.81V.81" stroke="#24232c" strokeWidth=".43" />
              </g>
            ))}
            <circle cx={s * 39.35} cy="23" r="3.15" fill={rim} />
            <circle cx={s * 39.35} cy="23" r="1.78" fill={foil} />
          </g>
        ))}
        <path d="M-32 30 -28 18H31L35 30Z" fill={glass} stroke={rim} strokeWidth="1.05" />
        <g stroke={rim} strokeWidth="1.15">
          <circle cx="-22" cy="25.4" r="2.83" /><circle cx="25" cy="25.4" r="2.83" />
          <rect x="-10.5" y="22.3" width="4.1" height="5.4" rx="1" />
          <rect x="10" y="22.3" width="4.1" height="5.4" rx="1" />
          <rect x="-4.1" y="23.2" width="11.4" height="4.5" rx=".8" />
        </g>
        <path d="M-41 16 2 -32H9L-34 16Z" fill="#fff" opacity=".27" stroke="none" />
        <g stroke="#f5f8fc" strokeWidth=".32" paintOrder="stroke" fill="#24232c" fontSize="3.2"
          fontFamily="Inter Tight Variable, sans-serif" fontWeight="550" textAnchor="middle">
          <text x="-36.4" y="-26.4">A</text>
          <text x="1.75" y="-26.4" letterSpacing=".5">HSIN</text>
          <text x="36.5" y="-26.4">C-90</text>
        </g>
      </g>
    </svg>
  );
});

export function CrystalTape({ running }: { running: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const playing = useRef(running);
  useEffect(() => { playing.current = running; }, [running]);

  useEffect(() => {
    signalOpening("mounted");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let active = true;
    function sync() {
      if (motion.matches) {
        dispose?.();
        dispose = undefined;
        signalOpening("frame");
      } else {
        void import("./crystalScene").then(({ mountCrystal }) => {
          if (active && host.current && !motion.matches && !dispose) {
            dispose = mountCrystal(host.current, () => playing.current);
            // mountCrystal submits its first frame synchronously, or keeps Still visible.
            signalOpening("frame");
          }
        }).catch(() => {
          if (active) signalOpening("frame");
        });
      }
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      active = false;
      motion.removeEventListener("change", sync);
      dispose?.();
    };
  }, []);

  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div ref={host} style={{
        position: "absolute", left: "50%", top: "49%", transform: "translate(-50%,-50%)",
        width: "calc(var(--tape-width, min(43vw, 69vh)) * 1.32)", aspectRatio: "132 / 106",
        pointerEvents: "none",
      }}>
        <div style={{
          position: "absolute", left: "16%", top: "82%", width: "63%", height: "13%",
          background: "radial-gradient(ellipse closest-side, #575d8a33, #96abe824 54%, transparent)",
          transform: "rotate(-7deg)", filter: "blur(6px)",
        }} />
        <Still />
      </div>
    </div>
  );
}
