import React, { useEffect, useState } from 'react';
import { View, ScrollView, Text, Pressable, StyleSheet, Image } from 'react-native';
import { Check, Plus, Play, Pause, RotateCcw, Trash2 } from 'lucide-react-native';
import { useStore } from '../store/StoreContext';
import { uid } from '../lib/stats';
import { defaultStretches } from '../data/stretches';
import { colors as c, fonts as f } from '../theme/theme';
import {
  styles as ui,
  Section,
  Button,
  Frame,
  useLayout,
  Input,
  Segments,
  Confirm,
} from '../components/ui';
import { art } from '../data/art';

export default function Warmup() {
  const {
    state: { stretches },
    dispatch,
  } = useStore();
  const [draft, set] = useState('');
  const [remove, ask] = useState<string>();
  const { wide } = useLayout();
  const [duration, setDuration] = useState('30');
  const [end, setEnd] = useState<number>();
  const [left, setLeft] = useState(30);
  const done = stretches.filter((s) => s.done).length;
  const next = stretches.find((s) => !s.done);
  const reset = (value = duration) => {
    setEnd(undefined);
    setLeft(+value);
  };
  useEffect(() => {
    if (!end) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) setEnd(undefined);
    };
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [end]);
  const add = () => {
    if (draft.trim()) {
      dispatch({
        type: 'ADD_STRETCH',
        payload: { name: draft.trim(), id: uid('stretch'), done: false },
      });
      set('');
    }
  };
  const toggle = (id: string) => {
    reset();
    dispatch({ type: 'TOGGLE_STRETCH', id });
  };
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingVertical: wide ? 32 : 18 }}
    >
      <Frame>
        <Text accessibilityRole="header" style={ui.title}>
          Warm-up
        </Text>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 40 : 24 }}>
          <View style={wide ? { width: '39%' } : null}>
            <View style={s.timer}>
              <View style={ui.between}>
                <View style={ui.fill}>
                  <Text style={{ fontFamily: f.bold, fontSize: 12, color: c.orange }}>
                    {next ? (left ? 'UP NEXT' : 'TIME UP') : 'ROUTINE COMPLETE'}
                  </Text>
                  <Text style={[ui.section, { color: c.paper }]}>{next?.name ?? 'Ready to play'}</Text>
                  <Text
                    style={{
                      fontFamily: f.title,
                      fontSize: 56,
                      color: c.paper,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {left === 60 ? '01:00' : '00:' + String(left).padStart(2, '0')}
                  </Text>
                </View>
                <Image
                  source={art('hoop')}
                  style={{ width: '34%', height: wide ? 130 : 104, borderRadius: 6 }}
                />
              </View>
              <Segments
                value={duration}
                options={[
                  ['15', '15 sec'],
                  ['30', '30 sec'],
                  ['45', '45 sec'],
                  ['60', '60 sec'],
                ]}
                onChange={(v) => {
                  setDuration(v);
                  reset(v);
                }}
              />
              <View style={ui.row}>
                <View style={ui.fill}>
                  <Button
                    disabled={!next}
                    kind="accent"
                    icon={end ? Pause : Play}
                    label={end ? 'Pause' : left === +duration ? 'Start' : left ? 'Resume' : 'Repeat'}
                    onPress={() => {
                      if (end) setEnd(undefined);
                      else {
                        const seconds = left || +duration;
                        setLeft(seconds);
                        setEnd(Date.now() + seconds * 1000);
                      }
                    }}
                  />
                </View>
                <Button
                  label="Reset timer"
                  kind="light"
                  iconOnly
                  icon={RotateCcw}
                  onPress={() => reset()}
                />
                <View style={ui.fill}>
                  <Button
                    disabled={!next}
                    kind="outline"
                    label="Done"
                    icon={Check}
                    onPress={() => next && toggle(next.id)}
                  />
                </View>
              </View>
            </View>
          </View>
          <View style={[wide && ui.fill, { gap: 14 }]}>
            <Section
              title={'Routine  ' + done + '/' + stretches.length}
              action={
                <Button
                  kind="quiet"
                  label="Reset all"
                  small
                  icon={RotateCcw}
                  onPress={() => {
                    reset();
                    dispatch({ type: 'RESET_STRETCHES' });
                  }}
                />
              }
            />
            <View style={{ height: 6, borderRadius: 3, backgroundColor: c.border }}>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  width: ((100 * done) / (stretches.length || 1) + '%') as `${number}%`,
                  backgroundColor: c.orange,
                }}
              />
            </View>
            {stretches.map((s) => (
              <View key={s.id} style={sRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: s.done }}
                  accessibilityLabel={s.name}
                  onPress={() => toggle(s.id)}
                  style={[ui.row, ui.fill, { minHeight: 54, gap: 12 }]}
                >
                  <View
                    style={[stylesBox, s.done && { backgroundColor: c.green, borderColor: c.green }]}
                  >
                    {s.done && <Check color={c.white} size={18} />}
                  </View>
                  <Text
                    style={[
                      ui.strong,
                      ui.fill,
                      s.done && { color: c.secondary, textDecorationLine: 'line-through' },
                    ]}
                  >
                    {s.name}
                  </Text>
                  <Text style={ui.sub}>{s.done ? 'Undo' : 'Done'}</Text>
                </Pressable>
                {defaultStretches().some((item) => item.id === s.id) ? null : (
                  <Button
                    icon={Trash2}
                    iconOnly
                    kind="quiet"
                    label="Remove stretch"
                    onPress={() => ask(s.id)}
                  />
                )}
              </View>
            ))}
            <View style={ui.row}>
              <View style={ui.fill}>
                <Input
                  placeholder="Custom stretch"
                  accessibilityLabel="New stretch name"
                  value={draft}
                  onChangeText={set}
                  maxLength={60}
                  returnKeyType="done"
                  onSubmitEditing={add}
                />
              </View>
              <Button label="Add stretch" icon={Plus} iconOnly disabled={!draft.trim()} onPress={add} />
            </View>
          </View>
        </View>
      </Frame>
      {remove && (
        <Confirm
          title="Remove stretch?"
          message="This removes it from your routine."
          action="Remove"
          close={() => ask(undefined)}
          confirm={() => {
            dispatch({ type: 'REMOVE_STRETCH', id: remove });
            ask(undefined);
            reset();
          }}
        />
      )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  timer: { backgroundColor: c.ink, borderRadius: 8, padding: 18, gap: 14 },
  routine: { ...ui.row, borderBottomColor: c.border, borderBottomWidth: 1, paddingBottom: 6 },
  box: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderColor: c.secondary,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
const sRow = s.routine,
  stylesBox = s.box;
