import React, { useState } from 'react';
import { View, Text, Pressable, Image, StyleSheet } from 'react-native';
import { Plus, Check, ArrowUpRight } from 'lucide-react-native';
import { art } from '../data/art';
import { Move } from '../types';
import { MoveStats, attempts, pct, totalMakes } from '../lib/stats';
import { styles as ui } from './ui';
import { colors as c, fonts as f } from '../theme/theme';

export function MoveCard({
  move: m,
  width,
  open,
  add,
  stats,
  added,
  selected,
  select,
  compact = false,
}: {
  move: Move;
  width: number;
  open: () => void;
  add?: () => void;
  stats?: MoveStats;
  added?: boolean;
  selected?: boolean;
  select?: () => void;
  compact?: boolean;
}) {
  const [hover, setHover] = useState(false);
  const chosen = added || selected;
  const Glyph = chosen ? Check : stats ? ArrowUpRight : Plus;
  const action = select ?? add ?? open;
  const mixed = m.range === 'any' || !m.range;
  return (
    <View
      style={[
        s.card,
        { width },
        (hover || selected) && { borderColor: selected ? c.deepOrange : c.ink },
      ]}
    >
      <Pressable
        onPress={open}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        accessibilityRole="button"
        accessibilityLabel={m.name + ', ' + (m.player ?? 'Custom move')}
        style={({ pressed }) => [ui.fill, pressed && ui.pressed]}
      >
        <Image
          style={{
            width: '100%',
            height: Math.round((width - 2) * (compact ? 0.86 : 0.81)),
            backgroundColor: c.soft,
          }}
          source={art(m.id)}
          resizeMode="cover"
        />
        <View style={{ padding: width < 185 ? 11 : 15, gap: 4 }}>
          <Text style={[s.name, { fontSize: width < 185 ? 21 : 24 }]}>{m.name}</Text>
          <Text style={[ui.sub, { fontSize: width < 185 ? 12 : 13 }]}>{m.player || 'Custom move'}</Text>
          {!stats && (
            <Text style={[ui.label, { marginTop: 8, fontSize: 10 }]}>
              {m.position ? { G: 'Guard', C: 'Center', F: 'Forward' }[m.position] + '  /  ' : ''}
              {mixed ? 'All ranges' : m.range + 'PT'}
            </Text>
          )}
        </View>
      </Pressable>
      {stats && (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 6 }}>
          <View style={[ui.divider, { marginBottom: 4 }]} />
          {(['training', 'game'] as const).map((k) => (
            <View key={k} style={[ui.between, { gap: 4, flexWrap: 'wrap' }]}>
              <Text style={ui.sub}>{k === 'training' ? 'Training' : 'Game'}</Text>
              <Text style={[ui.strong, { fontSize: 12 }]}>
                <Text style={{ fontFamily: f.body }}>
                  {stats[k].hit}/{attempts(stats[k])}{' '}
                </Text>
                {pct(stats[k])}
              </Text>
            </View>
          ))}
          <Text style={[ui.label, { marginTop: 4 }]}>
            {totalMakes(stats.training, stats.game)} makes{!mixed ? '  /  ' + m.range + 'PT' : ''}
          </Text>
        </View>
      )}
      <Pressable
        accessibilityRole={select ? 'checkbox' : 'button'}
        accessibilityLabel={
          (added ? 'In bag: ' : select ? 'Select ' : stats ? 'View ' : 'Add ') + m.name
        }
        accessibilityState={select ? { checked: !!selected } : { disabled: !!added }}
        disabled={added}
        style={({ pressed }) => [s.action, pressed && ui.pressed]}
        onPress={action}
      >
        <View
          style={[
            s.circle,
            { backgroundColor: chosen ? c.ink : c.white, borderRadius: select ? 6 : 20 },
          ]}
        >
          {select && !selected ? null : (
            <Glyph size={19} strokeWidth={2.3} color={chosen ? c.white : c.ink} />
          )}
        </View>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.paper,
    overflow: 'hidden',
  },
  name: { color: c.ink, fontFamily: f.title, textTransform: 'uppercase' },
  action: {
    position: 'absolute',
    right: 1,
    top: 1,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});
