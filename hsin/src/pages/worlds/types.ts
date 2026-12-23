import type { Project } from "../HomePage";

export type WorldProps = {
  project: Project;
  /** Signed distance from the current stop. Negative on approach, positive on exit. */
  progress: number;
  active: boolean;
  reduced: boolean;
  playing: boolean;
  /** 0 is intact, 1 is the fully dispersed particle cloud. */
  dissolve?: number;
  onModelReady?: (ready: boolean) => void;
};
