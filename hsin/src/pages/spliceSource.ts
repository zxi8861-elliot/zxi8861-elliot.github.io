// The drawing buffers are not preserved. Repaint immediately before copying
// to the ribbon renderer and leave the model's normal idle policy intact.
const painters = new WeakMap<HTMLCanvasElement, () => void>();

export function registerFrame(canvas: HTMLCanvasElement, paint: () => void) {
  painters.set(canvas, paint);
  return { dispose() { painters.delete(canvas); } };
}

export function paintSource(canvas: HTMLCanvasElement) {
  const paint = painters.get(canvas);
  if (!paint || !canvas.isConnected) return false;
  paint();
  return canvas.isConnected && painters.has(canvas);
}
