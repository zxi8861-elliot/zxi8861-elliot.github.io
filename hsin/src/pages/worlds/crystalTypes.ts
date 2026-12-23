/** 1000 × 1000 art coordinates, y down, z toward viewer. Angles in radians, rz clockwise. */
export type Chip = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rx?: number;
  ry?: number;
  rz?: number;
  ink?: number;
  alpha?: number;
};

export type Blueprint = (id: string) => Chip[];
