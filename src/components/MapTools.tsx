import React, { useState } from 'react';
import { Text, View, Image, Pressable, StyleSheet } from 'react-native';
import { Check, SlidersHorizontal, MapPinPlus } from 'lucide-react-native';
import { art } from '../data/art';
import { shotPoints, SHOT_SPOTS } from '../lib/court';
import { Shot, Move } from '../types';
import { ShapeName, MarkerGlyph, shapeForIndex, MoveLegend } from './markers';
import { Court, CourtMode } from './Court';
import { ShotBreakdown } from './ShotBreakdown';
import { Button, Sheet, Segments, styles as ui, Input, useLayout } from './ui';
import { colors as c } from '../theme/theme';

export function MovePicker({
  moves,
  selected,
  toggle,
}: {
  moves: Move[];
  selected: string[];
  toggle: (id: string) => void;
}) {
  const [query, set] = useState('');
  const shown = moves.filter((m) =>
    (m.name + ' ' + (m.player ?? '')).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      {moves.length > 5 && (
        <Input
          search
          accessibilityLabel="Search my moves"
          placeholder="Search my moves"
          value={query}
          onChangeText={set}
        />
      )}
      {shown.length === 0 && <Text style={ui.sub}>No moves found</Text>}
      {shown.map((m) => (
        <Pressable
          key={m.id}
          accessibilityRole="button"
          accessibilityLabel={m.name}
          accessibilityState={{ selected: selected.includes(m.id) }}
          onPress={() => toggle(m.id)}
          style={({ pressed }) => [ui.row, pressed && ui.pressed]}
        >
          <Image source={art(m.id)} style={{ width: 50, height: 46, borderRadius: 5 }} />
          <View style={ui.fill}>
            <Text style={ui.strong}>{m.name}</Text>
            <Text style={ui.sub}>{m.player ?? 'Custom move'}</Text>
          </View>
          <MarkerGlyph shape={shapeForIndex(m.marker ?? 0)} />
          {selected.includes(m.id) && <Check color={c.green} size={21} />}
        </Pressable>
      ))}
    </>
  );
}

type Filters = { moves: string[]; range: string; outcome: string };
const initial: Filters = { moves: [], range: 'all', outcome: 'both' };
export const matches = (s: Shot, filter: Filters) =>
  (!filter.moves.length || filter.moves.includes(s.moveId)) &&
  (filter.outcome === 'both' || (filter.outcome === 'hit') === s.hit) &&
  (filter.range === 'all' || filter.range === String(shotPoints(s.x, s.y)));

interface Props {
  shots: Shot[];
  moves: Move[];
  controls?: React.ReactNode;
  actions: React.ReactNode;
  onTap?: (x: number, y: number, filtered: boolean) => void;
  blocked?: '2' | '3';
  spotLabel?: string;
}
export function MapTools({ shots, moves, controls, actions, onTap, blocked, spotLabel }: Props) {
  const { wide, inner, width } = useLayout();
  const [mode, setMode] = useState<CourtMode>('dots');
  const [filters, setFilters] = useState(initial);
  const [open, setOpen] = useState(false);
  const [spots, chooseSpot] = useState(false);
  const [draft, edit] = useState(initial);
  const active = moves.filter((m) => shots.some((s) => s.moveId === m.id));
  const selected = filters.moves.filter((id) => active.some((m) => m.id === id));
  const filter = { ...filters, moves: selected };
  const visible = shots.filter((s) => matches(s, filter));
  const matchingCount = shots.filter((s) => matches(s, draft)).length;
  const count = Number(filter.range !== 'all') + Number(filter.outcome !== 'both') + selected.length;
  const markers: Record<string, ShapeName> = {};
  moves.forEach((m) => {
    markers[m.id] = shapeForIndex(m.marker ?? 0);
  });
  const entries = active
    .filter((m) => visible.some((s) => s.moveId === m.id))
    .map((m) => ({
      name: active.some((x) => x.name === m.name && x.id !== m.id) ? m.name + ' · ' + m.player : m.name,
      shape: markers[m.id],
    }));
  const chart = (
    <View
      style={{
        width: wide ? Math.min(inner * 0.55, 574) : '100%',
        maxWidth: 580,
        alignSelf: wide ? 'flex-start' : 'center',
        gap: 12,
      }}
    >
      <View style={ui.row}>
        <View style={ui.fill}>
          <Segments<CourtMode>
            options={[
              ['dots', 'Dots'],
              ['clusters', 'Clusters'],
              ['heatmap', 'Heatmap'],
            ]}
            value={mode}
            onChange={setMode}
          />
        </View>
        <Button
          label={count ? 'Filters (' + count + ')' : 'Filters'}
          accessibilityLabel={'Shot filters' + (count ? ', ' + count + ' active' : '')}
          small
          iconOnly={width < 470}
          icon={SlidersHorizontal}
          kind={count ? 'accent' : 'outline'}
          onPress={() => {
            edit(filter);
            setOpen(true);
          }}
        />
      </View>
      {count > 0 && (
        <View style={ui.between}>
          <Text style={ui.sub}>
            {visible.length} of {shots.length} shown
          </Text>
          <Button label="Clear filters" kind="quiet" small onPress={() => setFilters(initial)} />
        </View>
      )}
      <Court
        shots={visible}
        mode={mode}
        markers={markers}
        noMakeZone={blocked}
        disabled={!onTap}
        onTap={(x, y) => onTap?.(x, y, count > 0)}
      />
      <View style={[ui.between, { alignItems: 'flex-start' }]}>
        <View style={ui.fill}>{mode === 'dots' && <MoveLegend entries={entries} />}</View>
        {onTap && (
          <Button
            label="Log by spot"
            icon={MapPinPlus}
            small
            kind="outline"
            onPress={() => chooseSpot(true)}
          />
        )}
      </View>
    </View>
  );
  const stats = (
    <View style={s.stats}>
      <ShotBreakdown shots={visible} />
      {actions}
    </View>
  );
  return (
    <>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 40, justifyContent: 'center' }}>
          {chart}
          <View style={[ui.fill, { gap: 20, maxWidth: 470 }]}>
            {controls}
            {stats}
          </View>
        </View>
      ) : (
        <>
          {controls}
          {chart}
          {stats}
        </>
      )}
      {spots && onTap && (
        <Sheet title="Log by spot" close={() => chooseSpot(false)}>
          <Text style={ui.strong}>{spotLabel}</Text>
          {(['2', '3'] as const)
            .filter((range) => range !== blocked)
            .map((range) => (
              <View key={range} style={{ gap: 10 }}>
                <Text style={ui.label}>{range}PT</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {SHOT_SPOTS.filter((p) => String(shotPoints(p.x, p.y)) === range).map((p) => (
                    <View key={p.name} style={{ flexGrow: 1, flexBasis: '46%' }}>
                      <Button
                        label={p.name}
                        accessibilityLabel={p.name + ' ' + range + 'PT'}
                        kind="outline"
                        small
                        onPress={() => {
                          onTap(p.x, p.y, count > 0);
                          chooseSpot(false);
                        }}
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}
        </Sheet>
      )}
      {open && (
        <Sheet title="Shot filters" close={() => setOpen(false)}>
          <Text style={ui.strong}>Range</Text>
          <Segments
            options={[
              ['all', 'All'],
              ['2', '2PT'],
              ['3', '3PT'],
            ]}
            value={draft.range}
            onChange={(range) => edit({ ...draft, range })}
          />
          <Text style={ui.strong}>Outcome</Text>
          <Segments
            options={[
              ['both', 'Both'],
              ['hit', 'Hits'],
              ['miss', 'Misses'],
            ]}
            value={draft.outcome}
            onChange={(outcome) => edit({ ...draft, outcome })}
          />
          <View style={ui.row}>
            <Button label="Reset" kind="outline" onPress={() => edit(initial)} />
            <View style={ui.fill}>
              <Button
                label={'Show ' + matchingCount + (matchingCount === 1 ? ' shot' : ' shots')}
                kind="accent"
                onPress={() => {
                  setFilters(draft);
                  setOpen(false);
                }}
              />
            </View>
          </View>
          {active.length > 0 && (
            <>
              <Text style={ui.strong}>
                {draft.moves.length ? draft.moves.length + ' moves selected' : 'All moves'}
              </Text>
              <MovePicker
                moves={active}
                selected={draft.moves}
                toggle={(id) =>
                  edit({
                    ...draft,
                    moves: draft.moves.includes(id)
                      ? draft.moves.filter((m) => m !== id)
                      : [...draft.moves, id],
                  })
                }
              />
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
const s = StyleSheet.create({
  stats: { gap: 18, borderTopWidth: 1, borderColor: c.border, paddingVertical: 14 },
});
