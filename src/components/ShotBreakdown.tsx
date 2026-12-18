import React from 'react';
import { Text, View } from 'react-native';
import { Shot } from '../types';
import { breakdown } from '../lib/court';
import { styles as ui } from './ui';
import { colors as c, fonts as f } from '../theme/theme';

export const percent = (made: number, n: number) => (n ? Math.round((made * 100) / n) + '%' : '—');
export function ShotBreakdown({ shots }: { shots: Shot[] }) {
  const b = breakdown(shots);
  return (
    <View style={{ gap: 11 }}>
      <View style={ui.between}>
        <Text style={ui.section}>{b.points} PTS</Text>
        <Text style={ui.strong}>
          {b.makes}/{b.attempts} FG · {percent(b.makes, b.attempts)}
        </Text>
      </View>
      <View style={ui.divider} />
      {[
        ['Range', 'Made', 'Miss', 'Att', 'FG%'],
        ...[b.two, b.three].map(({ makes, attempts }, i) => [
          i + 2 + 'PT',
          makes,
          attempts - makes,
          attempts,
          percent(makes, attempts),
        ]),
      ].map((line, i) => (
        <View key={i} style={ui.row}>
          {line.map((v, j) => (
            <Text
              key={j}
              style={[
                i ? ui.strong : ui.label,
                { flex: 1, textAlign: j ? 'right' : 'left', fontVariant: ['tabular-nums'] },
                i > 0 && j > 0 && j < 4 && { fontFamily: f.medium, color: c.secondary },
              ]}
            >
              {v}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}
