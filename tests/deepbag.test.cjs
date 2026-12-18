const { test } = require('node:test');
const assert = require('node:assert/strict');
const { restore, reducer, starters } = require('../.expo/checks/store/reducer');
const { SIGNATURES } = require('../.expo/checks/data/signatures');
const { shotPoints, validAttempt, breakdown, SHOT_SPOTS } = require('../.expo/checks/lib/court');
const { statsByMove } = require('../.expo/checks/lib/stats');
const { shiftDay, weekStart } = require('../.expo/checks/lib/date');

const start = () => reducer(restore(null), { type: 'ADD_MOVES', payload: starters });
const shot = { id: '1', moveId: starters[0].id, x: 0.5, y: 0.56, hit: true, ts: 1, bucket: 'training' };
const three = { ...shot, id: '2', x: 0.04, y: 0.9, bucket: 'game' };
const add = (state, payload) => reducer(state, { type: 'ADD_SHOT', payload });
const mixed = () => add(add(start(), shot), three);
const save = (state, splitId) =>
  reducer(state, { type: 'SAVE_SESSION', payload: { id: 'a', ts: 1, type: 'training' }, splitId });

test('a legacy bag gains range and marker without disturbing attempts', () => {
  const m = SIGNATURES.find((m) => m.name === 'Stepback 3');
  const s = restore(JSON.stringify({ moves: [{ id: m.id, name: m.name }], shots: [three] }));
  assert.equal(s.moves[0].range, '3');
  assert.equal(s.moves[0].marker, 0);
  assert.deepEqual(s.shots, [three]);
  assert.equal(s.stretches.length, 4);
  assert.throws(() => restore('broken'));
  assert.throws(() => restore('[]'));
  assert.throws(() => restore('{"shots":{}}'));
});
test('starter and duplicate adds are idempotent, including within a bulk request', () => {
  assert.equal(starters.length, 5);
  assert.equal(new Set(SIGNATURES.map((m) => m.id)).size, 47);
  const s = reducer(start(), { type: 'ADD_MOVES', payload: [...SIGNATURES, ...SIGNATURES] });
  assert.equal(s.moves.length, 47);
  assert.equal(new Set(s.moves.map((m) => m.marker)).size, 47);
});
test('arc boundary and corner lines count as two; either side scores correctly', () => {
  for (const [x, y, n] of [
    [0.5, 0.38, 3],
    [0.5, 180 / 470, 2],
    [0.5, 0.39, 2],
    [0.5, 1, 2],
    [0.06, 0.8, 2],
    [0.94, 0.8, 2],
    [0.059, 0.8, 3],
    [0.941, 0.8, 3],
    [0, 0, 3],
    [1, 1, 3],
  ])
    assert.equal(shotPoints(x, y), n);
  assert.equal(validAttempt(shot, '3'), false);
  assert.equal(validAttempt(three, '2'), false);
  assert.equal(validAttempt({ ...shot, hit: false }, '3'), true);
  assert.equal(validAttempt({ ...shot, x: NaN }), false);
  const s = start();
  assert.equal(add(s, { ...shot, moveId: 'sig-harden-stepback3' }), s);
});
test('accessible presets agree with tap scoring for the paint, wings and corners', () => {
  for (const spot of SHOT_SPOTS) {
    assert.equal(shotPoints(spot.x, spot.y), /rim|block|elbow/.test(spot.name) ? 2 : 3);
    assert.equal(validAttempt({ ...shot, ...spot }), true);
  }
});
test('shot breakdown and bag stats use the same attempts', () => {
  const shots = [shot, three, { ...three, hit: false }, { ...shot, hit: false }];
  assert.deepEqual(breakdown(shots), {
    two: { makes: 1, attempts: 2 },
    three: { makes: 1, attempts: 2 },
    points: 5,
    makes: 2,
    attempts: 4,
  });
  assert.deepEqual(statsByMove(shots)[shot.moveId], {
    training: { hit: 1, miss: 1 },
    game: { hit: 1, miss: 1 },
  });
});
test('mixed sessions split or retag explicitly; empty saves ignored', () => {
  const s = save(mixed(), 'b');
  assert.equal(s.sessions.length, 2);
  assert.deepEqual(
    s.shots.map((x) => [x.bucket, x.sessionId]),
    [
      ['training', 'a'],
      ['game', 'b'],
    ],
  );
  assert.equal(save(s), s);
  assert.equal(save(mixed()).shots[1].bucket, 'training');
  assert.equal(reducer(s, { type: 'DELETE_SESSION', id: 'b' }).shots.length, 1);
});
test('repeat undo stops at saved history, redo is exact and cannot double-add', () => {
  const saved = save(mixed(), 'b');
  const live = { ...shot, id: '3' };
  const after = add(saved, live);
  const undone = reducer(after, { type: 'UNDO_SHOT' });
  assert.deepEqual(undone, saved);
  assert.deepEqual(reducer(undone, { type: 'UNDO_SHOT' }), saved);
  assert.deepEqual(add(add(undone, live), live), after);
  assert.deepEqual(reducer(after, { type: 'CLEAR_LIVE_SHOTS' }), saved);
});
test('archive and restore preserve saved and live shots, move identity and shape', () => {
  const s = add(save(mixed()), { ...shot, id: '3' });
  const removed = reducer(s, { type: 'REMOVE_MOVE', id: shot.moveId });
  assert.equal(removed.moves.length, 4);
  assert.deepEqual(removed.shots, s.shots);
  const back = reducer(restore(JSON.stringify(removed)), { type: 'ADD_MOVES', payload: starters });
  assert.deepEqual(back.moves.at(-1), s.moves[0]);
  assert.equal(back.archived.length, 0);
  assert.deepEqual(back.sessions, s.sessions);
});
test('archiving a move prevents new shots but never blocks undo and redo', () => {
  const archived = reducer(add(start(), shot), { type: 'REMOVE_MOVE', id: shot.moveId });
  const undone = reducer(archived, { type: 'UNDO_SHOT' });
  assert.equal(add(undone, shot), undone);
  const redo = { type: 'REDO_SHOT', payload: shot };
  assert.deepEqual(reducer(undone, redo), archived);
  assert.equal(reducer(archived, redo), archived);
});
test('weekly goal persists and rolls over at local midnight Monday', () => {
  const monday = new Date(2026, 6, 20).getTime();
  assert.equal(weekStart(shiftDay(monday, 6)), monday);
  assert.equal(weekStart(monday - 1), shiftDay(monday, -7));
  const s = reducer(start(), { type: 'GOAL', value: 45 });
  assert.equal(restore(JSON.stringify(s)).goal, 45);
  assert.equal(reducer(s, { type: 'GOAL', value: -1 }), s);
});
test('warm-up progress resets without removing custom exercises', () => {
  const extra = { id: 'mine', name: 'Leg swings', done: false };
  const s = reducer(start(), { type: 'ADD_STRETCH', payload: extra });
  const check = reducer(s, { type: 'TOGGLE_STRETCH', id: extra.id });
  assert.equal(check.stretches.at(-1).done, true);
  assert.deepEqual(reducer(check, { type: 'RESET_STRETCHES' }), s);
});
