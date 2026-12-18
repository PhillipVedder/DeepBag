import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Backpack, LibraryBig, Crosshair, PersonStanding, Plus, LucideIcon } from 'lucide-react-native';
import Svg, { Circle, Path, G } from 'react-native-svg';
import { colors as c, fonts as f } from '../theme/theme';
import { styles as ui, Frame, useLayout, Button } from './ui';
import { useStore } from '../store/StoreContext';
import { breakdown } from '../lib/court';

export type Tab = 'bag' | 'library' | 'map' | 'stretch';
const tabs: [Tab, string, LucideIcon][] = [
  ['bag', 'My Bag', Backpack],
  ['map', 'Shot Map', Crosshair],
  ['library', 'Library', LibraryBig],
  ['stretch', 'Warm-up', PersonStanding],
];
type Nav = { tab: Tab; go: (t: Tab) => void };
export function Tabs({ tab, go }: Nav) {
  const { wide } = useLayout();
  return (
    <View style={[s.nav, { gap: wide ? 26 : 0 }]}>
      {tabs.map(([id, label, Glyph]) => (
        <TabLink
          key={id}
          label={label}
          Glyph={Glyph}
          wide={wide}
          active={id === tab}
          onPress={() => go(id)}
        />
      ))}
    </View>
  );
}
function TabLink({
  label,
  Glyph,
  wide,
  active,
  onPress,
}: {
  label: string;
  Glyph: LucideIcon;
  wide: boolean;
  active: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  const color = active ? c.orange : hover ? c.white : '#C1C1C1';
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={[
        s.tab,
        wide ? { flexDirection: 'row', height: 72, gap: 9 } : { flex: 1, height: 64, gap: 4 },
      ]}
    >
      <Glyph size={wide ? 18 : 21} color={color} />
      <Text
        style={{
          fontFamily: f.semibold,
          color: active && wide ? c.white : color,
          fontSize: wide ? 14 : 11,
        }}
      >
        {label}
      </Text>
      {active && <View style={[s.line, wide ? { bottom: 0, width: '100%' } : { top: 0, width: 40 }]} />}
    </Pressable>
  );
}
export function Header({ tab, go, log, liveMap }: Nav & { log: () => void; liveMap: boolean }) {
  const { wide } = useLayout();
  const { state } = useStore();
  const live = liveMap ? breakdown(state.shots.filter((s) => !s.sessionId)) : null;
  return (
    <View style={s.header}>
      <Frame>
        <View style={[ui.between, { minHeight: wide ? 72 : 60 }]}>
          <Pressable
            onPress={() => go('bag')}
            accessibilityRole="button"
            accessibilityLabel="DeepBag home"
            style={[ui.row, { gap: 4 }]}
          >
            <Svg width={wide ? 46 : 38} height={36} viewBox="0 0 46 36">
              <Path d="M0 12h16v3H0zM3 19h13v3H3zM7 26h11v3H7z" fill={c.orange} />
              <G rotation={32} origin="28,18">
                <Circle cx={28} cy={18} r={16} fill={c.orange} />
                <Path
                  d="M28 1v34M11 18h34M16 6Q28 18 16 30M40 6Q28 18 40 30"
                  fill="none"
                  stroke={c.ink}
                  strokeWidth={2}
                />
              </G>
            </Svg>
            <Text
              style={{
                fontFamily: f.display,
                fontSize: wide ? 32 : 26,
                color: c.white,
                paddingRight: 4,
              }}
            >
              DEEPBAG
            </Text>
          </Pressable>
          {wide && <Tabs tab={tab} go={go} />}
          {live ? (
            <View style={[ui.row, { flexShrink: 1 }]} accessibilityLiveRegion="polite">
              <Text style={[ui.label, { color: c.orange }]}>Live</Text>
              <Text
                style={{
                  flexShrink: 1,
                  textAlign: 'right',
                  fontFamily: f.title,
                  color: c.white,
                  fontSize: 20,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {live.makes}/{live.attempts} FG · {live.points} PTS
              </Text>
            </View>
          ) : (
            <Button icon={Plus} label="Log shots" kind="accent" small={!wide} onPress={log} />
          )}
        </View>
      </Frame>
    </View>
  );
}
const s = StyleSheet.create({
  header: { backgroundColor: c.ink, borderBottomWidth: 1, borderBottomColor: '#303030' },
  nav: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.ink },
  tab: { alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', height: 3, backgroundColor: c.orange },
});
