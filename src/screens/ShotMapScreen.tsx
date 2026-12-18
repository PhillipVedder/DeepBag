import React, { useEffect, useRef, useState } from 'react';
import { Text, View, Image, Pressable, ScrollView, StyleSheet } from 'react-native';
import {
  Undo2,
  Redo2,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Save,
  Trash2,
  Plus,
  LibraryBig,
} from 'lucide-react-native';
import { useStore } from '../store/StoreContext';
import { starters } from '../store/reducer';
import { Shot, Bucket, Session } from '../types';
import { art } from '../data/art';
import { uid } from '../lib/stats';
import { breakdown, validAttempt } from '../lib/court';
import { formatDay, formatTime, shiftDay, dayKey, fullDate } from '../lib/date';
import { MapTools, MovePicker } from '../components/MapTools';
import { MarkerGlyph, shapeForIndex } from '../components/markers';
import {
  styles as ui,
  Button,
  Segments,
  Sheet,
  Input,
  Confirm,
  Frame,
  useLayout,
} from '../components/ui';
import { colors as c } from '../theme/theme';

const types = [
  ['training', 'Training'],
  ['game', 'Game'],
] as const;
const category = (t: Bucket) => (t === 'game' ? 'Game' : 'Training');

export default function ShotMap({
  request,
  browse,
  active,
  tab,
  setTab,
}: {
  request?: { moveId?: string };
  browse: () => void;
  active: boolean;
  tab: string;
  setTab: (tab: string) => void;
}) {
  const { state, dispatch } = useStore();
  const { moves, shots, sessions } = state;
  const { wide, width } = useLayout();
  const inline = !wide && width >= 350;
  const live = shots.filter((s) => !s.sessionId);
  const [moveId, choose] = useState<string | undefined>(live[live.length - 1]?.moveId);
  const [bucket, setBucket] = useState<Bucket>(live[live.length - 1]?.bucket ?? 'training');
  const [hit, setHit] = useState(true);
  const [panel, show] = useState<'save' | 'clear' | 'pick' | 'delete'>();
  const [savedFilter, setSavedFilter] = useState('all');
  const [detail, view] = useState<Session>();
  const [snack, message] = useState<{ text: string; redo?: Shot }>();
  const scroll = useRef<ScrollView>(null);
  const sel = moves.find((m) => m.id === moveId) ?? moves[0];
  const blocked = hit && sel?.range === '3' ? '2' : hit && sel?.range === '2' ? '3' : undefined;
  const close = () => show(undefined);
  const change = (t: string) => {
    setTab(t);
    view(undefined);
    close();
    message(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  useEffect(() => {
    if (!request) return;
    change('log');
    if (request.moveId) {
      choose(request.moveId);
      setHit(true);
    }
  }, [request]);
  useEffect(() => {
    if (!snack) return;
    const timer = setTimeout(() => message(undefined), snack.redo ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [snack]);
  const name = (shot: Shot) =>
    (moves.concat(state.archived).find((m) => m.id === shot.moveId)?.name ?? 'Shot') +
    ' · ' +
    (shot.hit ? 'make' : 'miss');
  const undo = () => {
    const last = live[live.length - 1];
    if (!last) return;
    dispatch({ type: 'UNDO_SHOT' });
    message({ text: 'Undid ' + name(last), redo: last });
  };
  const redo = () => {
    const last = snack?.redo;
    if (!last) return;
    dispatch({ type: 'REDO_SHOT', payload: last });
    message({ text: 'Restored ' + name(last) });
  };
  const log = (x: number, y: number, filtered: boolean) => {
    if (!sel) return;
    const shot = { id: uid('shot'), ts: Date.now(), hit, bucket, x, y, moveId: sel.id };
    if (!validAttempt(shot, sel.range)) {
      message({
        text:
          sel.name +
          (sel.range === '3' ? ': make must be beyond the arc.' : ': make must be inside the arc.'),
      });
      return;
    }
    dispatch({ type: 'ADD_SHOT', payload: shot });
    message(filtered ? { text: 'Logged ' + name(shot) + ' · filters active' } : undefined);
  };
  const add = (
    <View style={{ gap: 12, paddingVertical: 18 }}>
      <Text style={ui.section}>No active moves</Text>
      <Button
        icon={Plus}
        label="Add Sample Moves"
        kind="accent"
        onPress={() => dispatch({ type: 'ADD_MOVES', payload: starters })}
      />
      <Button label="Browse library" kind="outline" icon={LibraryBig} onPress={browse} />
    </View>
  );
  const controls = (
    <View style={{ gap: 12 }}>
      <View style={ui.row}>
        {sel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Choose move: ' + sel.name}
            onPress={() => show('pick')}
            style={({ pressed }) => [s.picker, ui.fill, pressed && ui.pressed]}
          >
            <Image source={art(sel.id)} style={{ width: 46, height: 46, borderRadius: 4 }} />
            <View style={ui.fill}>
              <Text style={ui.strong}>{sel.name}</Text>
              <Text numberOfLines={1} style={[ui.sub, { fontSize: 12 }]}>
                {sel.player || 'Custom'}
                {sel.range !== 'any' ? ' · ' + sel.range + 'PT' : ''}
              </Text>
            </View>
            <MarkerGlyph shape={shapeForIndex(sel.marker ?? 0)} />
            <ChevronDown color={c.ink} size={16} />
          </Pressable>
        ) : (
          <View style={ui.fill} />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo last shot"
          accessibilityState={{ disabled: !live.length }}
          disabled={!live.length}
          onPress={undo}
          style={({ pressed }) => [s.undo, (!live.length || pressed) && { opacity: 0.45 }]}
        >
          <Undo2 size={18} color={c.ink} />
          <Text style={ui.strong}>Undo</Text>
        </Pressable>
      </View>
      {sel ? (
        <View style={{ gap: 10, flexDirection: inline ? 'row' : 'column' }}>
          <View style={inline ? { flex: 1.15 } : undefined}>
            <Segments<Bucket> options={types} value={bucket} onChange={setBucket} />
          </View>
          <View style={[ui.row, inline && { flex: 1, gap: 5 }]}>
            {[true, false].map((make) => {
              const selected = make === hit;
              const color = make ? c.green : c.red;
              const Glyph = make ? Check : X;
              return (
                <Pressable
                  key={String(make)}
                  onPress={() => setHit(make)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    s.outcome,
                    { backgroundColor: selected ? color : c.paper, gap: inline ? 3 : 8 },
                    pressed && ui.pressed,
                  ]}
                >
                  <Glyph size={inline ? 15 : 20} color={selected ? c.white : color} />
                  <Text
                    style={[
                      ui.strong,
                      { fontSize: inline ? 13 : 14, color: selected ? c.white : color },
                    ]}
                  >
                    {make ? 'Hit' : 'Miss'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        add
      )}
    </View>
  );
  const actions = (
    <View style={ui.row}>
      <View style={ui.fill}>
        <Button
          disabled={!live.length}
          kind="accent"
          icon={Save}
          label={live.length ? 'Save shot map (' + live.length + ')' : 'Save shot map'}
          onPress={() => {
            message(undefined);
            show('save');
          }}
        />
      </View>
      <Button
        disabled={!live.length}
        kind="outline"
        iconOnly
        icon={Trash2}
        label="Clear current map"
        onPress={() => {
          message(undefined);
          show('clear');
        }}
      />
    </View>
  );
  const sorted = sessions
    .filter((se) => savedFilter === 'all' || se.type === savedFilter)
    .sort((a, b) => b.ts - a.ts);
  const collection = [...moves, ...state.archived];
  return (
    <View style={ui.fill}>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: wide ? 26 : 12, paddingBottom: 70 }}
      >
        <Frame gap={wide ? 22 : 12}>
          <View style={[ui.between, { flexWrap: 'wrap' }]}>
            <Text accessibilityRole="header" style={[ui.title, !wide && { fontSize: 32 }]}>
              Shot map
            </Text>
            <View style={{ width: wide ? 300 : 170, maxWidth: '100%' }}>
              <Segments
                value={tab}
                options={[
                  ['log', 'Log'],
                  ['saved', 'Saved' + (sessions.length ? ' (' + sessions.length + ')' : '')],
                ]}
                onChange={change}
              />
            </View>
          </View>
          {tab === 'log' ? (
            !sel && !live.length ? (
              add
            ) : (
              <MapTools
                key="live"
                shots={live}
                moves={collection}
                controls={controls}
                onTap={sel ? log : undefined}
                blocked={blocked}
                spotLabel={sel?.name + ' · ' + category(bucket) + ' · ' + (hit ? 'Hit' : 'Miss')}
                actions={actions}
              />
            )
          ) : detail ? (
            <MapTools
              key={detail.id}
              shots={shots.filter((s) => s.sessionId === detail.id)}
              moves={collection}
              controls={
                <View style={{ gap: 10 }}>
                  <View style={ui.row}>
                    <Button
                      label="Back to sessions"
                      kind="outline"
                      icon={ChevronLeft}
                      onPress={() => change('saved')}
                    />
                  </View>
                  <Text style={ui.section}>{detail.label || category(detail.type)}</Text>
                  <Text style={ui.sub}>
                    {detail.label ? category(detail.type) + ' · ' : ''}
                    {fullDate(detail.ts)} · {formatTime(detail.ts)}
                  </Text>
                </View>
              }
              actions={
                <Button
                  label="Delete this map"
                  kind="outline"
                  icon={Trash2}
                  onPress={() => show('delete')}
                />
              }
            />
          ) : (
            <View style={{ gap: 12, maxWidth: 820, width: '100%', alignSelf: 'center' }}>
              <Segments
                options={[['all', 'All'], ...types]}
                value={savedFilter}
                onChange={setSavedFilter}
              />
              {!sorted.length && (
                <Text style={[ui.sub, { marginTop: 20 }]}>
                  {sessions.length ? 'No sessions in this category.' : 'No saved maps yet.'}
                </Text>
              )}
              {sorted.map((se, index) => {
                const b = breakdown(shots.filter((s) => s.sessionId === se.id));
                return (
                  <View key={se.id} style={{ gap: 12 }}>
                    {(!index || dayKey(sorted[index - 1].ts) !== dayKey(se.ts)) && (
                      <Text style={[ui.label, { marginTop: 14 }]}>{formatDay(se.ts)}</Text>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      style={({ pressed }) => [s.history, pressed && ui.pressed]}
                      onPress={() => {
                        view(se);
                        scroll.current?.scrollTo({ y: 0, animated: false });
                      }}
                    >
                      <View style={[ui.fill, { gap: 4 }]}>
                        <Text style={ui.strong}>{se.label || category(se.type)}</Text>
                        <Text style={ui.sub}>
                          {se.label ? category(se.type) + ' · ' : ''}
                          {formatTime(se.ts)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 2 }}>
                        <Text style={ui.strong}>{b.points} PTS</Text>
                        <Text style={ui.sub}>
                          {b.makes}/{b.attempts} FG
                        </Text>
                      </View>
                      <ChevronRight size={18} color={c.secondary} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </Frame>
      </ScrollView>
      {active && panel === 'pick' && (
        <Sheet title="Choose move" close={close}>
          <MovePicker
            moves={moves}
            selected={sel ? [sel.id] : []}
            toggle={(id) => {
              choose(id);
              close();
            }}
          />
          <Button
            label="Browse library"
            kind="outline"
            onPress={() => {
              close();
              browse();
            }}
          />
        </Sheet>
      )}
      {active && panel === 'save' && (
        <SaveMap
          live={live}
          close={close}
          saved={() => {
            setSavedFilter('all');
            change('saved');
          }}
        />
      )}
      {active && panel === 'clear' && (
        <Confirm
          title="Clear current map?"
          message="Discard all unsaved shots? Saved maps will stay in your history."
          action="Clear"
          close={close}
          confirm={() => {
            dispatch({ type: 'CLEAR_LIVE_SHOTS' });
            close();
          }}
        />
      )}
      {active && panel === 'delete' && detail && (
        <Confirm
          title="Delete this map?"
          message="This permanently deletes this session and its shots."
          action="Delete"
          close={close}
          confirm={() => {
            dispatch({ type: 'DELETE_SESSION', id: detail.id });
            change('saved');
          }}
        />
      )}
      {snack && (
        <View style={s.snack}>
          <Text accessibilityLiveRegion="polite" style={[ui.strong, ui.fill, { color: c.white }]}>
            {snack.text}
          </Text>
          {snack.redo && <Button kind="accent" label="Redo" small icon={Redo2} onPress={redo} />}
        </View>
      )}
    </View>
  );
}
function SaveMap({ live, close, saved }: { live: Shot[]; close: () => void; saved: () => void }) {
  const { dispatch } = useStore();
  const [name, setName] = useState('');
  const [date, setDate] = useState(live[0]?.ts ?? Date.now());
  const mixed = live.some((s) => s.bucket !== live[0]?.bucket);
  const [type, change] = useState<Bucket | 'split'>(mixed ? 'split' : (live[0]?.bucket ?? 'training'));
  function save() {
    const payload: Session = {
      id: uid('session'),
      ts: date,
      type: type === 'split' ? 'training' : type,
      label: name.trim() || undefined,
    };
    dispatch({ type: 'SAVE_SESSION', payload, splitId: type === 'split' ? uid('session') : undefined });
    saved();
  }
  return (
    <Sheet title="Save shot map" close={close}>
      <Text style={ui.body}>
        {live.length} {live.length === 1 ? 'shot' : 'shots'} · {breakdown(live).points} points
      </Text>
      <Input
        accessibilityLabel="Shot map name"
        placeholder="Session name (optional)"
        maxLength={60}
        value={name}
        onChangeText={setName}
      />
      <View style={ui.between}>
        <Button
          label="Previous day"
          kind="outline"
          iconOnly
          icon={ChevronLeft}
          onPress={() => setDate(shiftDay(date, -1))}
        />
        <Text style={[ui.strong, ui.fill, { textAlign: 'center' }]}>{fullDate(date)}</Text>
        <Button
          label="Next day"
          kind="outline"
          iconOnly
          icon={ChevronRight}
          disabled={dayKey(date) === dayKey(Date.now())}
          onPress={() => setDate(shiftDay(date, 1))}
        />
      </View>
      <Segments<Bucket | 'split'>
        options={mixed ? [['split', 'Separate'], ...types] : types}
        value={type}
        onChange={change}
      />
      {type === 'split' ? (
        <Text style={ui.sub}>Two maps: one for training and one for game shots.</Text>
      ) : (
        live.some((s) => s.bucket !== type) && (
          <Text style={ui.sub}>
            All {live.length} shots will count toward {type} stats.
          </Text>
        )
      )}
      <Button
        label={type === 'split' ? 'Save both maps' : 'Save map'}
        kind="accent"
        onPress={save}
        disabled={!live.length}
      />
    </Sheet>
  );
}
const s = StyleSheet.create({
  picker: {
    ...ui.row,
    padding: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.paper,
  },
  undo: {
    ...ui.row,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    minHeight: 48,
    backgroundColor: c.paper,
  },
  outcome: {
    flex: 1,
    ...ui.row,
    minHeight: 48,
    borderRadius: 7,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  history: {
    ...ui.between,
    padding: 16,
    borderRadius: 8,
    backgroundColor: c.paper,
    borderWidth: 1,
    borderColor: c.border,
  },
  snack: {
    ...ui.row,
    position: 'absolute',
    maxWidth: 540,
    alignSelf: 'center',
    bottom: 10,
    width: '94%',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: c.ink,
    minHeight: 56,
  },
});
