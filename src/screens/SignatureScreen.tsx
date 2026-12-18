import React, { useState } from 'react';
import { View, ScrollView, Text } from 'react-native';
import { CheckCheck, Plus, Backpack } from 'lucide-react-native';
import { SIGNATURES } from '../data/signatures';
import { useStore } from '../store/StoreContext';
import { MoveCard } from '../components/MoveCard';
import { CustomMove, MoveDetail } from '../components/MoveSheets';
import { styles as ui, Input, Button, Segments, Frame, useLayout } from '../components/ui';
import { colors as c } from '../theme/theme';
import { Move } from '../types';

const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
export default function Library({ bag }: { bag: () => void }) {
  const { state, dispatch } = useStore();
  const { inner, wide, width } = useLayout();
  const [q, query] = useState('');
  const [pos, position] = useState('all');
  const [range, setRange] = useState('all');
  const [selected, set] = useState<string[]>([]);
  const [bulk, mode] = useState(false);
  const [custom, create] = useState(false);
  const [detail, show] = useState<Move>();
  const [feedback, notify] = useState('');
  const owned = new Set(state.moves.map((m) => m.id));
  const matches = SIGNATURES.filter(
    (m) =>
      (pos === 'all' || pos === m.position) &&
      (range === 'all' || m.range === range) &&
      clean(m.name + ' ' + m.player).includes(clean(q)),
  );
  const add = (items: Move[]) => {
    dispatch({ type: 'ADD_MOVES', payload: items });
    set([]);
    mode(false);
    notify(items.length === 1 ? items[0].name + ' added' : items.length + ' moves added');
  };
  const cols = width >= 1050 ? 5 : wide ? 4 : width >= 600 ? 3 : 2;
  const gap = wide ? 18 : 12;
  const cardWidth = Math.floor((inner - gap * (cols - 1)) / cols);
  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingVertical: wide ? 32 : 18 }}
      >
        <Frame gap={16}>
          <View style={[ui.between, { flexWrap: 'wrap' }]}>
            <Text accessibilityRole="header" style={ui.title}>
              Library
            </Text>
            <Button label="Create move" small icon={Plus} onPress={() => create(true)} />
          </View>
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: 10 }}>
            <View style={wide ? { flex: 1.25 } : null}>
              <Input
                search
                placeholder="Search move or player"
                value={q}
                onChangeText={query}
                accessibilityLabel="Search signature moves"
              />
            </View>
            <View style={wide ? { flex: 1.2 } : null}>
              <Segments
                value={pos}
                onChange={position}
                options={[
                  ['all', 'All'],
                  ['G', 'Guards'],
                  ['F', 'Forwards'],
                  ['C', 'Centers'],
                ]}
              />
            </View>
            <View style={wide ? { flex: 1 } : null}>
              <Segments
                value={range}
                onChange={setRange}
                options={[
                  ['all', 'All ranges'],
                  ['2', '2PT'],
                  ['3', '3PT'],
                ]}
              />
            </View>
          </View>
          <View style={ui.between}>
            <Text style={ui.strong}>{matches.length} signatures</Text>
            <Button
              kind="outline"
              small
              label={bulk ? 'Cancel' : 'Select multiple'}
              icon={CheckCheck}
              onPress={() => {
                mode(!bulk);
                set([]);
                notify('');
              }}
            />
          </View>
          {!matches.length && (
            <Button
              label="Clear filters"
              kind="outline"
              onPress={() => {
                position('all');
                setRange('all');
                query('');
              }}
            />
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {matches.map((m) => {
              const chosen = selected.includes(m.id);
              const toggle = () =>
                set((prev) =>
                  prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id],
                );
              const select = bulk && !owned.has(m.id) ? toggle : undefined;
              return (
                <MoveCard
                  key={m.id}
                  move={m}
                  width={cardWidth}
                  open={select ?? (() => show(m))}
                  add={() => add([m])}
                  added={owned.has(m.id)}
                  selected={chosen}
                  select={select}
                />
              );
            })}
          </View>
        </Frame>
      </ScrollView>
      {(bulk || feedback !== '') && (
        <View
          style={{
            backgroundColor: c.paper,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderColor: c.border,
          }}
        >
          <Frame>
            {bulk ? (
              <Button
                label={'Add selected (' + selected.length + ')'}
                kind="accent"
                disabled={!selected.length}
                onPress={() => add(SIGNATURES.filter((s) => selected.includes(s.id)))}
              />
            ) : (
              <View style={ui.between}>
                <Text accessibilityLiveRegion="polite" style={[ui.strong, ui.fill]}>
                  {feedback}
                </Text>
                <Button label="View bag" icon={Backpack} onPress={bag} />
              </View>
            )}
          </Frame>
        </View>
      )}
      {custom && <CustomMove close={() => create(false)} created={bag} />}
      {detail && <MoveDetail move={detail} close={() => show(undefined)} />}
    </>
  );
}
