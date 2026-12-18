export type Position = 'G' | 'F' | 'C';
export type Bucket = 'training' | 'game';

/**
 * Where a move's makes are valid:
 *  '3'  → a three-point move; a make only counts beyond the arc
 *  '2'  → an inside/post move; a make only counts inside the arc
 *  'any'→ versatile; a make counts anywhere (point value follows the location)
 */
export type ShotRange = '2' | '3' | 'any';

export interface Stat {
  hit: number;
  miss: number;
}

/** A move that lives in the user's bag. Shooting stats are derived from shots. */
export interface Move {
  id: string;
  name: string;
  desc?: string;
  player?: string;
  position?: Position;
  /** Where this move's makes are valid (defaults to 'any' for legacy moves). */
  range?: ShotRange;
  /** Signature library id this move was added from (if any). */
  sourceId?: string;
  marker?: number;
}

/** A single logged attempt, plotted on the half-court. */
export interface Shot {
  id: string;
  moveId: string;
  bucket: Bucket;
  hit: boolean;
  /** Normalized 0..1 relative to the rendered court (x: left→right, y: top→baseline). */
  x: number;
  y: number;
  ts: number;
  /** Set once filed into a saved session; undefined means a live/unsaved attempt. */
  sessionId?: string;
}

/** A saved shot map: a dated collection of shots tagged game or training. */
export interface Session {
  id: string;
  /** Optional user-given name; falls back to a type label in the UI. */
  label?: string;
  type: Bucket;
  /** When the map was saved. */
  ts: number;
}

export interface Stretch {
  id: string;
  name: string;
  done: boolean;
}

/** An entry in the read-only Signature Library. */
export interface Signature {
  id: string;
  name: string;
  player: string;
  position: Position;
  range: ShotRange;
  desc: string;
}
