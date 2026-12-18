import React, { useState } from 'react';
import { View, Image, Text } from 'react-native';
import { Crosshair, Plus, Archive } from 'lucide-react-native';
import { Move, ShotRange } from '../types';
import { art } from '../data/art';
import { useStore } from '../store/StoreContext';
import { uid } from '../lib/stats';
import { styles as ui, Button, Sheet, Input, Segments, Confirm } from './ui';
import { colors as c } from '../theme/theme';
import { ShotBreakdown } from './ShotBreakdown';
import { formatDay } from '../lib/date';

export function CustomMove({ close, created }: { close: () => void; created: () => void }) {
  const { state, dispatch } = useStore();
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [range, setRange] = useState<ShotRange>('any');
  const duplicate = state.moves.some((m) => m.name.toLowerCase() === name.trim().toLowerCase());
  const submit = () => {
    if (duplicate || !name.trim()) return;
    dispatch({
      type: 'ADD_MOVES',
      payload: [{ name: name.trim(), id: uid('custom'), desc: note.trim(), range }],
    });
    created();
  };
  return (
    <Sheet title="Create move" close={close}>
      <Text style={ui.strong}>Move name</Text>
      <Input
        accessibilityLabel="Move name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Left-hand finish"
        maxLength={48}
      />
      {duplicate && <Text style={{ color: c.red }}>That name is already in your bag.</Text>}
      <Text style={ui.strong}>Shot range</Text>
      <Segments<ShotRange>
        value={range}
        onChange={setRange}
        options={[
          ['any', 'Anywhere'],
          ['2', '2PT only'],
          ['3', '3PT only'],
        ]}
      />
      <Text style={ui.strong}>Practice cue (optional)</Text>
      <Input
        accessibilityLabel="Practice cue"
        value={note}
        onChangeText={setNote}
        placeholder="e.g. Keep the ball high"
        maxLength={200}
      />
      <Button
        icon={Plus}
        label="Add to My Bag"
        kind="accent"
        disabled={duplicate || !name.trim()}
        onPress={submit}
      />
    </Sheet>
  );
}

export function MoveDetail({
  move: m,
  close,
  log,
}: {
  move: Move;
  close: () => void;
  log?: (id: string) => void;
}) {
  const { state, dispatch } = useStore();
  const [confirm, setConfirm] = useState(false);
  const owned = state.moves.some((mv) => mv.id === m.id);
  const shots = state.shots.filter((s) => s.moveId === m.id);
  const recent = state.sessions
    .filter((s) => shots.some((a) => a.sessionId === s.id))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 5);
  if (confirm)
    return (
      <Confirm
        title="Remove from bag?"
        message={
          m.name + ' will leave your active bag. Your shots and saved maps will stay in your history.'
        }
        action="Remove"
        close={() => setConfirm(false)}
        confirm={() => {
          dispatch({ type: 'REMOVE_MOVE', id: m.id });
          close();
        }}
      />
    );
  return (
    <Sheet title={m.name} close={close}>
      <View style={ui.row}>
        <Image source={art(m.id)} style={{ height: 92, width: 100, borderRadius: 6 }} />
        <View style={[ui.fill, { gap: 5 }]}>
          <Text style={ui.strong}>
            {m.player ?? 'Custom move'}
            {m.position ? ' · ' + m.position : ''}
          </Text>
          <Text style={ui.label}>
            {m.range && m.range !== 'any' ? m.range + 'PT only' : 'All ranges'}
          </Text>
          {!!m.desc && <Text style={ui.sub}>{m.desc}</Text>}
        </View>
      </View>
      {owned && <ShotBreakdown shots={shots} />}
      {recent.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={ui.label}>Recent sessions</Text>
          {recent.map((s) => {
            const a = shots.filter((sh) => sh.sessionId === s.id);
            return (
              <View style={ui.between} key={s.id}>
                <Text style={[ui.sub, ui.fill]}>
                  {formatDay(s.ts)} · {s.label || (s.type === 'game' ? 'Game' : 'Training')}
                </Text>
                <Text style={ui.strong}>
                  {a.filter((sh) => sh.hit).length}/{a.length}
                </Text>
              </View>
            );
          })}
        </View>
      )}
      {owned ? (
        log ? (
          <>
            <Button
              label="Log shots"
              icon={Crosshair}
              kind="accent"
              onPress={() => {
                close();
                log(m.id);
              }}
            />
            <Button
              label="Remove from bag"
              kind="quiet"
              icon={Archive}
              onPress={() => setConfirm(true)}
            />
          </>
        ) : (
          <Button label="In My Bag" onPress={close} />
        )
      ) : (
        <Button
          label="Add to My Bag"
          kind="accent"
          icon={Plus}
          onPress={() => {
            dispatch({ type: 'ADD_MOVES', payload: [m] });
            close();
          }}
        />
      )}
    </Sheet>
  );
}
