import { Move, Shot, Stretch, Session } from '../types';
import { defaultStretches } from '../data/stretches';
import { SIGNATURES, SAMPLE_MOVE_IDS } from '../data/signatures';
import { validAttempt } from '../lib/court';

export interface State {
  moves: Move[];
  archived: Move[];
  shots: Shot[];
  sessions: Session[];
  stretches: Stretch[];
  goal: number;
}
export type Action =
  | { type: 'ADD_MOVES'; payload: Move[] }
  | { type: 'REMOVE_MOVE'; id: string }
  | { type: 'GOAL'; value: number }
  | { type: 'ADD_SHOT' | 'REDO_SHOT'; payload: Shot }
  | { type: 'UNDO_SHOT' }
  | { type: 'SAVE_SESSION'; payload: Session; splitId?: string }
  | { type: 'DELETE_SESSION'; id: string }
  | { type: 'CLEAR_LIVE_SHOTS' }
  | { type: 'ADD_STRETCH'; payload: Stretch }
  | { type: 'REMOVE_STRETCH' | 'TOGGLE_STRETCH'; id: string }
  | { type: 'RESET_STRETCHES' };

export const starters = SIGNATURES.filter((s) => SAMPLE_MOVE_IDS.includes(s.id));
const ranges = new Map(SIGNATURES.map((s) => [s.id, s.range]));
export function restore(raw: string | null): State {
  const data: Partial<State> = raw === null ? {} : JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Invalid storage snapshot');
  for (const key of ['moves', 'shots', 'sessions', 'archived', 'stretches'] as const) {
    if (data[key] !== undefined && !Array.isArray(data[key])) throw Error('Invalid ' + key);
  }
  return {
    moves: (data.moves ?? []).map((m, i) => ({
      ...m,
      marker: m.marker ?? i,
      range: m.range ?? ranges.get(m.sourceId ?? m.id) ?? 'any',
    })),
    archived: data.archived ?? [],
    shots: data.shots ?? [],
    sessions: data.sessions ?? [],
    stretches: data.stretches ?? defaultStretches(),
    goal: data.goal ?? 100,
  };
}
export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'GOAL':
      return Number.isInteger(action.value) && action.value > 0
        ? { ...state, goal: action.value }
        : state;
    case 'ADD_MOVES': {
      const moves = state.moves.slice();
      const ids = new Set(moves.map((m) => m.id));
      let next = Math.max(-1, ...moves.concat(state.archived).map((m) => m.marker ?? -1)) + 1;
      for (const m of action.payload) {
        if (ids.has(m.id) || !m.name.trim()) continue;
        ids.add(m.id);
        moves.push(
          state.archived.find((a) => a.id === m.id) ?? {
            ...m,
            sourceId: ranges.has(m.id) ? m.id : undefined,
            marker: next++,
          },
        );
      }
      return { ...state, moves, archived: state.archived.filter((m) => !ids.has(m.id)) };
    }
    case 'REMOVE_MOVE': {
      // Preserve historical markers and custom moves when changing the active bag.
      const move = state.moves.find((m) => m.id === action.id);
      return move
        ? { ...state, moves: state.moves.filter((m) => m !== move), archived: [...state.archived, move] }
        : state;
    }
    case 'REDO_SHOT':
    case 'ADD_SHOT': {
      const s = action.payload;
      const move =
        state.moves.find((m) => m.id === s.moveId) ??
        (action.type === 'REDO_SHOT' && state.archived.find((m) => m.id === s.moveId));
      if (
        !move ||
        s.sessionId ||
        !validAttempt(s, move.range) ||
        state.shots.some((old) => old.id === s.id)
      )
        return state;
      return { ...state, shots: [...state.shots, s] };
    }
    case 'UNDO_SHOT': {
      const shots = state.shots.slice();
      for (let i = shots.length - 1; i >= 0; i--) {
        if (!shots[i].sessionId) {
          shots.splice(i, 1);
          return { ...state, shots };
        }
      }
      return state;
    }
    case 'CLEAR_LIVE_SHOTS':
      return { ...state, shots: state.shots.filter((s) => s.sessionId) };
    case 'SAVE_SESSION': {
      const session = action.payload;
      const live = state.shots.filter((s) => !s.sessionId);
      if (!live.length || state.sessions.some((se) => se.id === session.id)) return state;
      // A mixed draft can become two separate maps or one explicitly reclassified session.
      const split =
        action.splitId &&
        live.some((s) => s.bucket !== session.type) &&
        live.some((s) => s.bucket === session.type)
          ? action.splitId
          : null;
      const sessions = [...state.sessions, session];
      if (split)
        sessions.push({ ...session, id: split, type: session.type === 'game' ? 'training' : 'game' });
      const shots = state.shots.map((s) =>
        s.sessionId
          ? s
          : split && s.bucket !== session.type
            ? { ...s, sessionId: split }
            : { ...s, sessionId: session.id, bucket: session.type },
      );
      return { ...state, sessions, shots };
    }
    case 'DELETE_SESSION':
      return {
        ...state,
        sessions: state.sessions.filter((s) => s.id !== action.id),
        shots: state.shots.filter((s) => s.sessionId !== action.id),
      };
    case 'ADD_STRETCH':
      return { ...state, stretches: [...state.stretches, action.payload] };
    case 'REMOVE_STRETCH':
      return { ...state, stretches: state.stretches.filter((s) => s.id !== action.id) };
    case 'TOGGLE_STRETCH':
      return {
        ...state,
        stretches: state.stretches.map((s) => (s.id === action.id ? { ...s, done: !s.done } : s)),
      };
    case 'RESET_STRETCHES':
      return { ...state, stretches: state.stretches.map((s) => ({ ...s, done: false })) };
  }
}
