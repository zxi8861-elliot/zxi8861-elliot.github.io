export type Ctx = CanvasRenderingContext2D;
export type Frame = {
  ctx: Ctx;
  image?: HTMLImageElement;
  t: number;
  x: number;
  y: number;
  toggle: number;
  pulse: number;
  playing: boolean;
};

type Paint = string | CanvasGradient;
export const tau = Math.PI * 2;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const noise = (i: number) => {
  const n = Math.sin(i * 358.21 + 42) * 991.56;
  return n - Math.floor(n);
};

export function ramp(c: Ctx, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function shape(c: Ctx, d: string | number[], fill?: Paint, edge?: Paint, width = 1.5) {
  const p = typeof d === "string" ? new Path2D(d) : new Path2D();
  if (typeof d !== "string") {
    p.moveTo(d[0], d[1]);
    for (let i = 2; i < d.length; i += 2) p.lineTo(d[i], d[i + 1]);
    if (fill) p.closePath();
  }
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
  return p;
}

export function glow(c: Ctx, x: number, y: number, r: number, color: string, stretch = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, stretch);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
}

export function star(c: Ctx, x: number, y: number, r: number, color = "#fff") {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  shape(c, [0,-1,.1,-.14,.75,0,.1,.14,0,1,-.1,.14,-.75,0,-.1,-.14], color);
  c.restore();
}

export const blue = ["#123675", "#448fee", "#d7faff"];
export const amber = ["#832733", "#fa8532", "#fff5ae"];
export const violet = ["#39207e", "#896df8", "#f6caff"];
export const mint = ["#06365b", "#0caaa6", "#affffc"];

// A thick cut edge, internally reflected face and white caustic on the lower bevel.
export function prism(c: Ctx, x: number, y: number, w: number, h: number, colors = blue) {
  const [dark, mid, lit] = colors;
  const z = w * .34;
  c.save();
  c.translate(x,y);
  shape(c,[0,0,z,-z,w+z,-z,w,0], ramp(c,0,0,w,0,lit+"dd","#fff",mid+"73",lit+"a3"), "#ffffffcd",1);
  shape(c,[w,0,w+z,-z,w+z,h-z,w,h],ramp(c,w,0,z,0,dark+"83",mid+"55",lit+"bb",mid+"a1"),"#ffffff80",.8);
  c.fillStyle = ramp(c,0,0,w*.5,h,mid+"71",lit+"36",mid+"38",mid+"9e",lit+"8f");
  c.fillRect(0,0,w,h);
  c.fillStyle = ramp(c,0,0,w,0,"#ffffffdd","#ffffff0a","#ffffff55","#ffffff00",mid+"71","#fff");
  c.fillRect(0,0,w,h);
  c.strokeStyle = "#ffffffbe";
  c.lineWidth = 1.3;
  c.strokeRect(0,0,w,h);
  c.restore();
}
