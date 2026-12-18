import React, { useMemo, useState, useRef } from 'react';
import { View, StyleSheet, GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import Svg, {
  Rect,
  Circle,
  Line,
  Path,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Shot } from '../types';
import { colors, radius } from '../theme/theme';
import { clamp } from '../lib/stats';
import { VBW, VBH, RIMX, RIMY, TWO_PT_PATH } from '../lib/court';
import { markerSvgEl, ShapeName } from './markers';

export type CourtMode = 'dots' | 'clusters' | 'heatmap';

/**
 * Court is drawn in a fixed viewBox (VBW x VBH "tenths of a foot"); the container
 * is locked to that aspect ratio and the SVG stretches to fill it 1:1, so a tap
 * at pixel (px, py) maps linearly to normalized coords nx = px/width, ny = py/height.
 * Geometry constants live in lib/court.ts (shared with the 2/3-point math).
 */
const RX = RIMX; // rim center x
const RY = RIMY; // rim center y (5.25 ft off the baseline)
const GRID = 20; // cluster/heatmap grid resolution

interface Cell {
  cx: number; // normalized 0..1
  cy: number; // normalized 0..1
  count: number;
  hits: number;
}

function bucketShots(shots: Shot[]): Cell[] {
  const cells = new Map<string, Cell>();
  for (const s of shots) {
    const gx = clamp(Math.floor(s.x * GRID), 0, GRID - 1);
    const gy = clamp(Math.floor(s.y * GRID), 0, GRID - 1);
    const key = `${gx}:${gy}`;
    const cell = cells.get(key) ?? { cx: (gx + 0.5) / GRID, cy: (gy + 0.5) / GRID, count: 0, hits: 0 };
    cell.count += 1;
    if (s.hit) cell.hits += 1;
    cells.set(key, cell);
  }
  return [...cells.values()];
}

const isGreen = (cell: Cell) => cell.hits / cell.count >= 0.5;

/** Dim the region where a make is NOT allowed for the selected ranged move. */
function NoMakeZone({ zone }: { zone: '2' | '3' }) {
  const courtRect = `M1.5 1.5 H${VBW - 1.5} V${VBH - 1.5} H1.5 Z`;
  // zone '2' = inside the arc; zone '3' = everything outside it (evenodd hole).
  const d = zone === '2' ? TWO_PT_PATH : `${courtRect} ${TWO_PT_PATH}`;
  return (
    <Path
      d={d}
      fill={colors.miss}
      fillOpacity={0.13}
      fillRule={zone === '3' ? 'evenodd' : 'nonzero'}
      stroke={colors.miss}
      strokeOpacity={0.35}
      strokeWidth={1.5}
      strokeDasharray="6 7"
    />
  );
}

function CourtLines({ noMakeZone }: { noMakeZone?: '2' | '3' }) {
  const line = { stroke: colors.courtLine, strokeWidth: 2.5, fill: 'none' as const };
  return (
    <G>
      {/* Court surface + boundary (baseline is the bottom edge). */}
      <Rect
        x={1.5}
        y={1.5}
        width={VBW - 3}
        height={VBH - 3}
        rx={10}
        {...line}
        fill="url(#courtSurface)"
      />
      {Array.from({ length: 24 }, (_, i) => (
        <Line
          key={i}
          x1={20 * (i + 1)}
          y1={2}
          x2={20 * (i + 1)}
          y2={VBH - 2}
          stroke="#ffffff"
          strokeOpacity={0.055}
        />
      ))}
      {noMakeZone ? <NoMakeZone zone={noMakeZone} /> : null}
      {/* Paint / lane (subtle brand tint) + free-throw circle. */}
      <Rect x={170} y={280} width={160} height={190} {...line} fill={colors.courtPaint} />
      <Path d="M190 280 A60 60 0 0 1 310 280" {...line} />
      <Path d="M190 280 A60 60 0 0 0 310 280" strokeDasharray="10 9" {...line} />
      {/* Half-court line + center circle (top). */}
      <Line x1={0} y1={2} x2={VBW} y2={2} {...line} />
      <Circle cx={RX} cy={0} r={60} {...line} />
      {/* Three-point line: corners + arc. */}
      <Path d={TWO_PT_PATH} stroke={colors.courtLineBright} strokeWidth={2.5} fill="none" />
      {[170, 330].map((x) => (
        <G key={x}>
          {[325, 355, 385, 415].map((y) => (
            <Line key={y} x1={x} x2={x + (x === 170 ? -9 : 9)} y1={y} y2={y} {...line} />
          ))}
        </G>
      ))}
      {/* Rim glow + backboard + rim + restricted area. */}
      <Circle cx={RX} cy={RY} r={26} fill="url(#rimGlow)" />
      <Line
        x1={216}
        y1={430}
        x2={284}
        y2={430}
        stroke={colors.rim}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Line x1={RX} y1={430} x2={RX} y2={425} stroke={colors.courtLineBright} strokeWidth={3} />
      <Circle cx={RX} cy={RY} r={7.5} stroke={colors.rim} strokeWidth={3} fill="none" />
      <Path
        d="M210 417.5 A40 40 0 0 1 290 417.5"
        stroke={colors.courtLine}
        strokeWidth={2}
        fill="none"
      />
    </G>
  );
}

function Dots({ shots, markers }: { shots: Shot[]; markers?: Record<string, ShapeName> }) {
  return (
    <G>
      {shots.map((s) => {
        const color = s.hit ? colors.hit : colors.miss;
        const shape = markers?.[s.moveId] ?? 'circle';
        const cx = s.x * VBW;
        const cy = s.y * VBH;
        return (
          <G key={s.id}>
            <Circle cx={cx} cy={cy} r={12.5} fill={color} opacity={0.16} />
            {markerSvgEl(shape, cx, cy, 9, {
              fill: color,
              missed: !s.hit,
              stroke: '#0A0B10',
              strokeWidth: 1.5,
            })}
            {!s.hit && typeof shape !== 'number' && <Circle cx={cx} cy={cy} r={3.4} fill="#151515" />}
          </G>
        );
      })}
    </G>
  );
}

function Clusters({ cells }: { cells: Cell[] }) {
  return (
    <G>
      {cells.map((c, i) => {
        const r = Math.min(55, 14 + 7 * Math.sqrt(c.count));
        const color = isGreen(c) ? colors.hit : colors.miss;
        return (
          <G key={i}>
            <Circle cx={c.cx * VBW} cy={c.cy * VBH} r={r} fill={color} fillOpacity={0.22} />
            <Circle cx={c.cx * VBW} cy={c.cy * VBH} r={r} fill="none" stroke={color} strokeWidth={2.5} />
            <SvgText
              x={c.cx * VBW}
              y={c.cy * VBH + 6}
              fontSize={17}
              fontWeight="bold"
              fill={colors.white}
              textAnchor="middle"
            >
              {c.count}
            </SvgText>
          </G>
        );
      })}
    </G>
  );
}

function Heatmap({ cells }: { cells: Cell[] }) {
  return (
    <G>
      {cells.map((c, i) => {
        const r = Math.min(120, 32 + 16 * Math.sqrt(c.count));
        return (
          <Circle
            key={i}
            cx={c.cx * VBW}
            cy={c.cy * VBH}
            r={r}
            fill={isGreen(c) ? 'url(#heatGreen)' : 'url(#heatRed)'}
          />
        );
      })}
    </G>
  );
}

export function Court({
  shots,
  mode,
  onTap,
  disabled,
  noMakeZone,
  markers,
}: {
  shots: Shot[];
  mode: CourtMode;
  onTap: (x: number, y: number) => void;
  disabled?: boolean;
  /** Dim the zone where a make is blocked for the active ranged move. */
  noMakeZone?: '2' | '3';
  /** Per-move marker shapes (Dots view). */
  markers?: Record<string, ShapeName>;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const cells = useMemo(() => (mode === 'dots' ? [] : bucketShots(shots)), [shots, mode]);
  const start = useRef<{ x: number; y: number } | null>(null);
  function track(e: GestureResponderEvent) {
    const p = start.current;
    const { pageX, pageY } = e.nativeEvent;
    if (p && Math.hypot(pageX - p.x, pageY - p.y) > 9) start.current = null;
  }

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: width, h: height });
  };

  const handleRelease = (e: GestureResponderEvent) => {
    track(e);
    if (!start.current || disabled || size.w === 0 || size.h === 0) return;
    start.current = null;
    const { locationX, locationY } = e.nativeEvent;
    onTap(clamp(locationX / size.w, 0, 1), clamp(locationY / size.h, 0, 1));
  };

  return (
    <View
      style={[styles.court, disabled && styles.courtReadonly]}
      onLayout={onLayout}
      onStartShouldSetResponder={() => !disabled}
      onResponderGrant={(e) => {
        start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      }}
      onResponderMove={track}
      onResponderTerminate={() => {
        start.current = null;
      }}
      onResponderRelease={handleRelease}
      accessibilityRole="image"
      accessibilityLabel={
        disabled ? 'Saved shot map.' : 'Half court. Tap to log a shot at that location.'
      }
    >
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox={`0 0 ${VBW} ${VBH}`}
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="courtSurface" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#30312E" />
            <Stop offset="100%" stopColor="#181917" />
          </LinearGradient>
          <RadialGradient id="rimGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={colors.rim} stopOpacity={0.55} />
            <Stop offset="100%" stopColor={colors.rim} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="heatGreen" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={colors.hit} stopOpacity={0.62} />
            <Stop offset="100%" stopColor={colors.hit} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="heatRed" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={colors.miss} stopOpacity={0.62} />
            <Stop offset="100%" stopColor={colors.miss} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <CourtLines noMakeZone={noMakeZone} />
        {mode === 'heatmap' && <Heatmap cells={cells} />}
        {mode === 'clusters' && <Clusters cells={cells} />}
        {mode === 'dots' && <Dots shots={shots} markers={markers} />}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  court: {
    width: '100%',
    aspectRatio: VBW / VBH,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.ink,
  },
  courtReadonly: { opacity: 0.96 },
});
