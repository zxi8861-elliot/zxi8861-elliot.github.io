import { useId } from "react";

// Two offset, phase-shifted voices drawn as continuous filaments.
function voice(layer: number, strand: number) {
  const phase = strand / 44;
  return Array.from({ length: 121 }, (_, i) => {
    const t = i / 120;
    const amp = 16 + 152 * Math.exp(-(((t - 0.72) * 3.5) ** 2));
    const y = 330 + 54 * layer + (phase - 0.5) * 72
      + amp * Math.sin(15 * t + phase * 2.4 + layer * 2.1)
      + 0.38 * amp * Math.cos(28 * t - phase * 3 + layer);
    return (i ? "L" : "M") + i * 10 + " " + y.toFixed(1);
  }).join("");
}

const voices = [-1, 1].map(layer => Array.from({ length: 45 }, (_, i) => voice(layer, i)));

export function CoverGraphic({ sound }: { sound: boolean }) {
  const key = useId();
  const paint = (name: string) => "url(#" + key + name + ")";
  return (
    <svg className="tw-print" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={key + "chrome"} x2=".2" y2="1">
          <stop stopColor="#f9fcff" /><stop offset=".17" stopColor="#97a9eb" />
          <stop offset=".28" stopColor="#475176" /><stop offset=".42" stopColor="#fff" />
          <stop offset=".53" stopColor="#d2deff" /><stop offset=".56" stopColor="#2e304b" />
          <stop offset=".68" stopColor="#99a9d7" /><stop offset=".83" stopColor="#fff" />
          <stop offset="1" stopColor="#515577" />
        </linearGradient>
        <linearGradient id={key + "voice"} x2="1" y2="0">
          <stop stopColor="#8dacff" stopOpacity="0" /><stop offset=".35" stopColor="#8dacff" stopOpacity=".18" />
          <stop offset=".69" stopColor="#fbffff" /><stop offset=".86" stopColor="#96aaff" />
          <stop offset="1" stopColor="#eee8ff" />
        </linearGradient>
        <radialGradient id={key + "bead"} cx=".32" cy=".21" r=".81">
          <stop stopColor="white" /><stop offset=".14" stopColor="#869ffd" />
          <stop offset=".49" stopColor="#193bfd" /><stop offset=".84" stopColor="#061058" />
          <stop offset="1" stopColor="#91a9ff" />
        </radialGradient>
        <g id={key + "ring"}>
          <ellipse rx="182" ry="111" stroke="#050817" strokeWidth="54" />
          <ellipse rx="182" ry="111" stroke={paint("chrome")} strokeWidth="49" />
          <ellipse rx="182" ry="111" stroke={paint("chrome")} strokeWidth="34" transform="rotate(180)" />
          <ellipse rx="182" ry="111" stroke="#f9fdff" opacity=".75" strokeWidth="3" transform="translate(0 -9)" />
        </g>
        <clipPath id={key + "crossing"}><path d="M790 135h250v175H790z" /></clipPath>
      </defs>
      <g opacity=".38" stroke="#a4b3e3" strokeWidth="1.5">
        <path d="M0 90h1200M0 585h1200M865 0v675" strokeDasharray="3 8" />
        <path d="M849 90h32m-16-16v32m-16 479h32m-16-16v32" />
      </g>
      {sound ? (
        <g>
          {voices.map((lines, layer) => (
            <g key={layer} stroke={layer ? paint("voice") : "#315aff"} opacity={layer ? 0.98 : 0.77}>
              {lines.map((d, i) => <path key={i} d={d} strokeWidth={i % 6 === 0 ? 3 : 1.35} />)}
            </g>
          ))}
          <circle cx="865" cy="296" r="24" fill={paint("bead")} />
        </g>
      ) : (
        <g>
          <use href={"#" + key + "ring"} transform="translate(798 259) rotate(-31)" />
          <use href={"#" + key + "ring"} transform="translate(969 381) rotate(79)" />
          <use href={"#" + key + "ring"} transform="translate(759 423) rotate(21)" />
          <g clipPath={paint("crossing")}><use href={"#" + key + "ring"} transform="translate(798 259) rotate(-31)" /></g>
          <circle cx="653" cy="368" r="56" fill={paint("bead")} />
          <circle cx="976" cy="164" r="34" fill={paint("bead")} />
          <circle cx="984" cy="518" r="45" fill={paint("bead")} />
        </g>
      )}
    </svg>
  );
}
