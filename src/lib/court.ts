import { Shot } from '../types';

/**
 * Court geometry — MUST match the SVG viewBox drawn in components/Court.tsx.
 * The 3-point line is a circle of radius THREE_R centred on the rim, joined to
 * the two straight corner lines at CORNER_L / CORNER_R.
 */
export const VBW = 500;
export const VBH = 470;
export const RIMX = 250;
export const RIMY = 417.5;
export const THREE_R = 237.5; // 3pt arc radius from the rim
export const CORNER_L = 30; // left corner-3 line (x)
export const CORNER_R = 470; // right corner-3 line (x)
export const CORNER_TOP_Y = RIMY - Math.sqrt(THREE_R ** 2 - (RIMX - CORNER_L) ** 2);

/** SVG path enclosing the 2-point region (baseline → corner lines → arc). */
export const TWO_PT_PATH =
  `M${CORNER_L} ${VBH} L${CORNER_L} ${CORNER_TOP_Y} ` +
  `A${THREE_R} ${THREE_R} 0 0 1 ${CORNER_R} ${CORNER_TOP_Y} ` +
  `L${CORNER_R} ${VBH} Z`;

/** Point value of a shot at normalized (x,y): 3 beyond the arc/corners, else 2. */
export function shotPoints(x: number, y: number): 2 | 3 {
  const vx = x * VBW;
  const vy = y * VBH;
  // A foot on the line counts as two, including the straight corner lines.
  if (vy >= CORNER_TOP_Y) return vx < CORNER_L || vx > CORNER_R ? 3 : 2;
  return Math.hypot(vx - RIMX, vy - RIMY) > THREE_R + 1e-8 ? 3 : 2;
}

export function validAttempt(shot: Shot, range = 'any') {
  return (
    [shot.x, shot.y].every((n) => n >= 0 && n <= 1) &&
    (!shot.hit || range === 'any' || range === String(shotPoints(shot.x, shot.y)))
  );
}

/** Normalized court locations for non-pointer input, from the viewer's perspective. */
export const SHOT_SPOTS = [
  { name: 'At the rim', x: 0.5, y: 0.83 },
  { name: 'Left block', x: 0.31, y: 0.81 },
  { name: 'Right block', x: 0.69, y: 0.81 },
  { name: 'Left elbow', x: 0.34, y: 0.6 },
  { name: 'Right elbow', x: 0.66, y: 0.6 },
  { name: 'Top of arc', x: 0.5, y: 0.32 },
  { name: 'Left wing', x: 0.1, y: 0.48 },
  { name: 'Right wing', x: 0.9, y: 0.48 },
  { name: 'Left corner', x: 0.03, y: 0.89 },
  { name: 'Right corner', x: 0.97, y: 0.89 },
];

export interface Split {
  makes: number;
  attempts: number;
}

export interface Breakdown {
  two: Split;
  three: Split;
  makes: number;
  attempts: number;
  points: number;
}

/** Tally 2PT / 3PT makes & attempts (and total points) for a list of shots. */
export function breakdown(shots: Shot[]): Breakdown {
  const two: Split = { makes: 0, attempts: 0 };
  const three: Split = { makes: 0, attempts: 0 };
  let points = 0;
  for (const s of shots) {
    const p = shotPoints(s.x, s.y);
    const split = p === 3 ? three : two;
    split.attempts += 1;
    if (s.hit) {
      split.makes += 1;
      points += p;
    }
  }
  return {
    two,
    three,
    makes: two.makes + three.makes,
    attempts: two.attempts + three.attempts,
    points,
  };
}
