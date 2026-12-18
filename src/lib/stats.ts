import { Shot, Stat } from '../types';

export const attempts = (s: Stat): number => s.hit + s.miss;

/** Shooting percentage as a label, e.g. "67%" or "—" when no attempts yet. */
export const pct = (s: Stat): string => {
  const a = attempts(s);
  return a === 0 ? '—' : `${Math.round((100 * s.hit) / a)}%`;
};

export const totalMakes = (training: Stat, game: Stat): number =>
  training.hit + game.hit;

export interface MoveStats {
  training: Stat;
  game: Stat;
}

export const EMPTY_STATS: MoveStats = {
  training: { hit: 0, miss: 0 },
  game: { hit: 0, miss: 0 },
};

/** Tally training/game make-miss splits per move id from a list of shots. */
export function statsByMove(shots: Shot[]): Record<string, MoveStats> {
  const map: Record<string, MoveStats> = {};
  for (const s of shots) {
    const ms =
      map[s.moveId] ??
      (map[s.moveId] = {
        training: { hit: 0, miss: 0 },
        game: { hit: 0, miss: 0 },
      });
    const stat = s.bucket === 'game' ? ms.game : ms.training;
    if (s.hit) stat.hit += 1;
    else stat.miss += 1;
  }
  return map;
}

export const uid = (prefix = 'id'): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));
