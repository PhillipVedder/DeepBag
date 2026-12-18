import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Rect, Polygon, Path, G, Text as SvgText } from 'react-native-svg';
import { colors, fonts, font, space } from '../theme/theme';

/**
 * Per-move marker shapes. Make/miss stays encoded by color (green/red); the
 * SHAPE encodes which move a dot belongs to. After the first nine shapes,
 * use jersey numbers so that even large bags have a unique key for every move.
 */
export type ShapeName =
  | number
  | 'circle'
  | 'triangleUp'
  | 'square'
  | 'diamond'
  | 'star'
  | 'triangleDown'
  | 'hexagon'
  | 'plus'
  | 'pentagon';

export const SHAPES: ShapeName[] = [
  'circle',
  'triangleUp',
  'square',
  'diamond',
  'star',
  'triangleDown',
  'hexagon',
  'plus',
  'pentagon',
];

export const shapeForIndex = (i: number): ShapeName => SHAPES[i] ?? i + 1;

const poly = (n: number, r: number, cx: number, cy: number, rot = -90): string => {
  let p = '';
  for (let i = 0; i < n; i++) {
    const a = ((rot + (i * 360) / n) * Math.PI) / 180;
    p += `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)} `;
  }
  return p.trim();
};

const starPts = (spikes: number, ro: number, ri: number, cx: number, cy: number, rot = -90): string => {
  let p = '';
  const step = 360 / (spikes * 2);
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? ro : ri;
    const a = ((rot + i * step) * Math.PI) / 180;
    p += `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)} `;
  }
  return p.trim();
};

const plusPath = (cx: number, cy: number, r: number): string => {
  const w = r * 0.4;
  const pts: [number, number][] = [
    [-w, -r],
    [w, -r],
    [w, -w],
    [r, -w],
    [r, w],
    [w, w],
    [w, r],
    [-w, r],
    [-w, w],
    [-r, w],
    [-r, -w],
    [-w, -w],
  ];
  return 'M' + pts.map(([x, y]) => `${(cx + x).toFixed(2)} ${(cy + y).toFixed(2)}`).join(' L') + ' Z';
};

export interface MarkerStyle {
  fill: string;
  missed?: boolean;
  stroke?: string;
  strokeWidth?: number;
}

/** A move-shaped marker as a react-native-svg element (rendered inside a court SVG). */
export function markerSvgEl(shape: ShapeName, cx: number, cy: number, r: number, st: MarkerStyle) {
  const common = {
    fill: st.fill,
    stroke: st.stroke ?? 'none',
    strokeWidth: st.strokeWidth ?? 0,
    strokeLinejoin: 'round' as const,
  };
  if (typeof shape === 'number') {
    const textSize = r * (shape < 100 ? 1.22 : 0.93);
    const ink = st.stroke ?? colors.white;
    return (
      <G>
        <Circle
          {...common}
          cx={cx}
          cy={cy}
          r={r * 1.35}
          fill={st.missed ? ink : st.fill}
          stroke={st.missed ? st.fill : common.stroke}
        />
        <SvgText
          x={cx}
          y={cy + textSize * 0.34}
          textAnchor="middle"
          fontSize={textSize}
          fontWeight="bold"
          fill={st.missed ? st.fill : ink}
        >
          {String(shape)}
        </SvgText>
      </G>
    );
  }
  switch (shape) {
    case 'square': {
      const s = r * 0.92;
      return <Rect {...common} x={cx - s} y={cy - s} width={2 * s} height={2 * s} rx={s * 0.25} />;
    }
    case 'triangleUp':
      return <Polygon {...common} points={poly(3, r * 1.2, cx, cy, -90)} />;
    case 'triangleDown':
      return <Polygon {...common} points={poly(3, r * 1.2, cx, cy, 90)} />;
    case 'diamond':
      return <Polygon {...common} points={poly(4, r * 1.15, cx, cy, -90)} />;
    case 'pentagon':
      return <Polygon {...common} points={poly(5, r * 1.1, cx, cy, -90)} />;
    case 'hexagon':
      return <Polygon {...common} points={poly(6, r * 1.05, cx, cy, -90)} />;
    case 'star':
      return <Polygon {...common} points={starPts(5, r * 1.32, r * 0.58, cx, cy, -90)} />;
    case 'plus':
      return <Path {...common} d={plusPath(cx, cy, r * 1.12)} strokeLinecap="round" />;
    case 'circle':
    default:
      return <Circle {...common} cx={cx} cy={cy} r={r} />;
  }
}

/** Standalone small glyph for legends / chips. */
export function MarkerGlyph({
  shape,
  size = 16,
  color = colors.text,
}: {
  shape: ShapeName;
  size?: number;
  color?: string;
}) {
  const c = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {markerSvgEl(shape, c, c, size * 0.34, { fill: color })}
    </Svg>
  );
}

/** A wrap of move → shape chips that explains the dot markers. */
export function MoveLegend({ entries }: { entries: { name: string; shape: ShapeName }[] }) {
  if (!entries.length) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Move markers</Text>
      <View style={styles.row}>
        {entries.map((e, i) => (
          <View key={`${e.name}-${i}`} style={styles.chip}>
            <MarkerGlyph shape={e.shape} size={15} color={colors.text} />
            <Text style={styles.name} numberOfLines={1}>
              {e.name}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space(2) },
  label: {
    color: colors.textFaint,
    fontFamily: fonts.bold,
    fontSize: font.micro,
    textTransform: 'uppercase',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    maxWidth: '100%',
    borderRadius: 6,
    paddingHorizontal: space(3),
    paddingVertical: 5,
  },
  name: { color: colors.textDim, fontFamily: fonts.semibold, fontSize: font.small, flexShrink: 1 },
});
