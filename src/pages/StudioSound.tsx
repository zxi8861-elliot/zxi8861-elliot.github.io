import { useCallback, useEffect, useRef, useState } from "react";

// A short latch, a quieter return strike, then filtered tape hiss under the motor.
function tapeSample(context: AudioContext, start: boolean) {
  const length = start ? 0.46 : 0.14;
  const buffer = context.createBuffer(1, Math.ceil(length * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let low = 0;
  let high = 0;
  const strike = (t: number, hz: number) => t < 0 ? 0 :
    Math.exp(-t * 98) * (0.62 * Math.sin(t * hz * 2 * Math.PI) + 0.38 * Math.sin(t * hz * 5.43));
  for (let i = 0; i < samples.length; i++) {
    const t = i / buffer.sampleRate;
    const noise = 2 * Math.random() - 1;
    low += 0.06 * (noise - low);
    high += 0.42 * (noise - high);
    const latch = strike(t, start ? 365 : 695) + 0.7 * strike(t - (start ? 0.086 : 0.024), 221);
    const motor = Math.sin(2 * Math.PI * t * (start ? 67 + 92 * t : 190 - 550 * t));
    const wind = Math.sin(Math.PI * t / length) * Math.exp(-t * 3);
    samples[i] = 0.105 * latch + wind * (0.065 * (high - low) + 0.035 * motor);
  }
  return buffer;
}

type Deck = {
  context: AudioContext;
  slice: AudioBuffer;
  analyser: AnalyserNode;
  last: number;
};

export function useTapeAudio() {
  const [sound, setSound] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const deck = useRef<Deck | null>(null);
  const trace = useRef<SVGPathElement>(null);
  const frame = useRef(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    trace.current?.removeAttribute("d");
    const active = deck.current;
    deck.current = null;
    if (active && active.context.state !== "closed") void active.context.close().catch(() => {});
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback((active: Deck, buffer: AudioBuffer) => {
    const { context, analyser } = active;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.96 + Math.random() * 0.08;
    source.connect(analyser);
    active.last = context.currentTime;
    source.start();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Sample the actual cue. The scope needs no animation loop between sounds.
    const data = new Float32Array(analyser.fftSize);
    const until = performance.now() + buffer.duration * 1000 + 70;
    const draw = () => {
      if (performance.now() > until) {
        trace.current?.removeAttribute("d");
        return;
      }
      analyser.getFloatTimeDomainData(data);
      let line = "M0 10";
      for (let i = 1; i < 48; i++) {
        line += `L${i} ${10 - Math.max(-9, Math.min(9, data[i * 5] * 150))}`;
      }
      trace.current?.setAttribute("d", line + "L48 10");
      frame.current = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(frame.current);
    draw();
  }, []);

  const onCue = useCallback(() => {
    const active = deck.current;
    if (!active || active.context.state !== "running" || active.context.currentTime - active.last < 0.09) return;
    play(active, active.slice);
  }, [play]);

  const toggle = async () => {
    if (deck.current) {
      stop();
      setSound(false);
      return;
    }
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.connect(context.destination);
      const active = { context, analyser, slice: tapeSample(context, false), last: 0 };
      deck.current = active;
      await context.resume();
      if (deck.current !== active) return;
      play(active, tapeSample(context, true));
      setSound(true);
    } catch {
      if (deck.current && deck.current.context !== context) return;
      stop();
      setSound(false);
      setUnavailable(true);
    }
  };

  return { sound, toggle, trace, onCue, unavailable };
}

export function StudioSound({ audio }: { audio: ReturnType<typeof useTapeAudio> }) {
  return (
    <button type="button" className="studio-sound" aria-label={audio.unavailable ? "当前设备无法播放音效" : "磁带音效"}
      aria-pressed={audio.sound} disabled={audio.unavailable} onClick={audio.toggle}>
      <svg viewBox="0 0 48 20" fill="none" stroke="currentColor" aria-hidden="true">
        <path className="studio-idle-wave" d={audio.sound
          ? "M0 10h8l2-2 2 4 3-6 3 9 3-12 3 14 3-12 3 9 3-7 3 5 2-2h10"
          : "M0 10H48"} />
        <path ref={audio.trace} />
      </svg>
      <span aria-hidden="true">{audio.sound ? "ON" : "OFF"}</span>
    </button>
  );
}
