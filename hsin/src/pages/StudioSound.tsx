import { useEffect, useRef, useState } from "react";
import { publicUrl } from "../lib/publicUrl";
import "../styles/studioSound.css";

const tracks = [
  { title: "Daybreak", src: publicUrl("/music/daybreak.mp3") },
  { title: "Prism", src: publicUrl("/music/prism.mp3") },
  { title: "Coastline", src: publicUrl("/music/coastline.mp3") },
];

const labels = {
  idle: "待播放",
  loading: "加载中",
  playing: "播放中",
  paused: "已暂停",
  error: "播放失败",
};

type Status = keyof typeof labels;

export function useTapeAudio() {
  const media = useRef<HTMLAudioElement>(null);
  const request = useRef(0);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const active = status === "playing" || status === "loading";

  useEffect(() => {
    const player = media.current;
    return () => {
      request.current++;
      player?.pause();
    };
  }, []);

  function pause() {
    request.current++;
    media.current?.pause();
    if (active) setStatus("paused");
  }

  // Keep play() inside the original gesture, including on iOS. A single
  // element survives route changes and holds the playback position on pause.
  async function play(next = index) {
    const player = media.current;
    if (!player || (active && next === index)) return;
    const id = ++request.current;
    setIndex(next);
    setStatus("loading");
    try {
      const { src } = tracks[next];
      if (player.getAttribute("src") !== src || player.error || status === "error") {
        player.pause();
        player.src = src;
      }
      await player.play();
    } catch {
      // A newer skip or pause can reject a pending play() with AbortError.
      if (id === request.current) setStatus("error");
    }
  }

  function skip(delta: number) {
    void play((index + delta + tracks.length) % tracks.length);
  }

  const bindings = {
    ref: media,
    onPlaying() {
      if (!media.current?.paused && !media.current?.error) setStatus("playing");
    },
    onWaiting() {
      if (!media.current?.paused && !media.current?.error) setStatus("loading");
    },
    onPause() {
      const player = media.current;
      if (player?.paused && !player.ended && !player.error && active) setStatus("paused");
    },
    onEnded() {
      if (media.current?.ended && active) skip(1);
    },
    onError() {
      if (media.current?.error) setStatus("error");
    },
  };
  return { bindings, status, active, track: tracks[index], play, pause, skip };
}

export function StudioSound({ audio }: { audio: ReturnType<typeof useTapeAudio> }) {
  const { bindings, status, active, track, play, pause, skip } = audio;
  const action = active ? "暂停音乐" : status === "error" ? "重试播放" : "播放音乐";
  return (
    <div className="studio-sound" role="group" aria-label="音乐播放器" data-status={status}>
      <audio {...bindings} preload="none" />
      <div className="studio-song" role="status" aria-atomic="true">
        <span lang="en">{track.title}</span>
        <small>
          <span className="studio-level" aria-hidden="true"><i /><i /><i /><i /><i /></span>
          {labels[status]}
        </small>
      </div>
      <button type="button" className="studio-skip-track" aria-label="上一首" title="上一首" onClick={() => skip(-1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h2.5v14H3zM17 3v14L6 10z" /></svg>
      </button>
      <button type="button" className="studio-play" aria-label={action + " " + track.title}
        title={action + " · " + track.title} onClick={active ? pause : () => void play()}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d={active ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 2v16l13-8z"} />
        </svg>
      </button>
      <button type="button" className="studio-skip-track" aria-label="下一首" title="下一首" onClick={() => skip(1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 3h-2.5v14H17zM3 3v14l11-7z" /></svg>
      </button>
    </div>
  );
}
