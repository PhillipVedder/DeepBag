import React, { useState } from 'react';
import { View, Text, Image, ScrollView, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Plus,
  CalendarDays,
  ArrowUpRight,
  ChevronRight,
  Pencil,
  Target,
  ChartNoAxesCombined,
  LibraryBig,
  Archive,
} from 'lucide-react-native';
import { useStore } from '../store/StoreContext';
import { starters } from '../store/reducer';
import { fullDate, shiftDay, weekStart, shortDate } from '../lib/date';
import { statsByMove, EMPTY_STATS } from '../lib/stats';
import { Move, Shot } from '../types';
import { MoveDetail, CustomMove } from '../components/MoveSheets';
import { MoveCard } from '../components/MoveCard';
import {
  styles as ui,
  Frame,
  Section,
  Button,
  useLayout,
  Input,
  Sheet,
  Segments,
} from '../components/ui';
import { colors as c, fonts as f } from '../theme/theme';
import { ShotBreakdown, percent } from '../components/ShotBreakdown';
import { AiPlaceholder } from '../components/AiPlaceholder';

export default function MyBag({ browse, log }: { browse: () => void; log: (id: string) => void }) {
  const { state, dispatch } = useStore();
  const { moves, shots, archived } = state;
  const [detail, setDetail] = useState<Move>();
  const [panel, setPanel] = useState<'custom' | 'progress' | 'archive'>();
  const { wide, width, inner, pad } = useLayout();
  const empty = !moves.length;
  const compact = width < 700;
  const cols = width >= 1050 ? 5 : wide ? 4 : width >= 600 ? 3 : 2;
  const gap = compact ? 12 : 18;
  const carousel = empty && cols < 5;
  const cardWidth = carousel
    ? Math.min(213, Math.round(inner * 0.466))
    : Math.floor((inner - (cols - 1) * gap) / cols);
  const stats = statsByMove(shots);
  const add = (payload: Move[]) => dispatch({ type: 'ADD_MOVES', payload });
  const cards = (empty ? starters : moves).map((m) => (
    <MoveCard
      key={m.id}
      width={cardWidth}
      compact={compact}
      move={m}
      stats={empty ? undefined : (stats[m.id] ?? EMPTY_STATS)}
      open={() => setDetail(m)}
      add={empty ? () => add([m]) : undefined}
    />
  ));
  const close = () => setPanel(undefined);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      <Cover shots={shots} count={moves.length} browse={browse} create={() => setPanel('custom')} />
      <View style={{ height: wide ? 32 : 21 }} />
      <Frame gap={wide ? 18 : 12}>
        {!empty && <Goal open={() => setPanel('progress')} above />}
        <Section
          title={empty ? 'Starter pack' : 'My moves'}
          action={
            empty ? (
              <Button
                label="Add all 5"
                accessibilityLabel="Add Sample Moves"
                small
                icon={Plus}
                onPress={() => add(starters)}
              />
            ) : (
              <Button small label="Add move" icon={Plus} onPress={browse} />
            )
          }
        />
        {carousel ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + gap}
            decelerationRate="fast"
            style={{ marginHorizontal: -pad }}
            contentContainerStyle={{ paddingHorizontal: pad, gap }}
          >
            {cards}
          </ScrollView>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{cards}</View>
        )}
        {!empty && (
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            <Button label="Create move" kind="outline" icon={Plus} onPress={() => setPanel('custom')} />
            <Button label="View library" kind="quiet" icon={LibraryBig} onPress={browse} />
          </View>
        )}
        {!!archived.length && (
          <Button
            label={'Removed moves (' + archived.length + ')'}
            icon={Archive}
            onPress={() => setPanel('archive')}
            kind="quiet"
          />
        )}
        {empty && <Goal open={() => setPanel('progress')} />}
      </Frame>
      {panel === 'progress' && <Progress close={close} />}
      {panel === 'custom' && <CustomMove close={close} created={close} />}
      {panel === 'archive' && (
        <Sheet title="Removed moves" close={close}>
          {archived.map((m) => (
            <View key={m.id} style={ui.between}>
              <Text style={[ui.strong, ui.fill]}>{m.name}</Text>
              <Button
                kind="outline"
                label="Restore"
                onPress={() => {
                  add([m]);
                  close();
                }}
              />
            </View>
          ))}
        </Sheet>
      )}
      {detail && <MoveDetail move={detail} close={() => setDetail(undefined)} log={log} />}
    </ScrollView>
  );
}

function Cover({
  count,
  shots,
  browse,
  create,
}: {
  count: number;
  shots: Shot[];
  browse: () => void;
  create: () => void;
}) {
  const { wide, width, inner, pad } = useLayout();
  const small = width < 600;
  const h = wide ? 284 : small ? 204 : 236;
  const makes = shots.filter((s) => s.hit).length;
  const w = h * 3;
  const offset = small
    ? Math.round(width * 0.766 - w * 0.62)
    : Math.round((width + inner) / 2 - w + (wide ? 44 : pad));
  return (
    <View
      style={{ backgroundColor: '#121212', minHeight: h, justifyContent: 'center', overflow: 'hidden' }}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Image
          source={require('../../assets/cover.jpg')}
          style={{ position: 'absolute', left: offset, width: w, height: h }}
        />
        <LinearGradient
          colors={['#121212', '#12121200', '#12121200', width > inner + 100 ? '#121212' : '#12121200']}
          locations={[0, 0.21, 0.94, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', left: offset, width: w, height: h }}
        />
        <LinearGradient
          colors={['#121212', '#121212D9', '#12121200']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          locations={[0, 0.36, 0.64]}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <Frame gap={0}>
        <View style={[ui.row, { gap: 7 }]}>
          <CalendarDays size={14} color={c.orange} />
          <Text style={{ fontFamily: f.semibold, color: '#EFEFEF', fontSize: small ? 11 : 13 }}>
            {fullDate(Date.now())}
          </Text>
        </View>
        <Text
          accessibilityRole="header"
          style={[
            s.title,
            { fontSize: small ? 54 : wide ? 86 : 69, lineHeight: small ? 70 : wide ? 108 : 88 },
          ]}
        >
          MY BAG<Text style={{ color: c.orange }}>.</Text>
        </Text>
        {count ? (
          <View style={[ui.row, { gap: small ? 10 : 26, marginTop: 7 }]}>
            {[
              ['Moves', count],
              ['Makes', makes],
              ['FG%', percent(makes, shots.length)],
            ].map(([k, v], i) => (
              <View
                key={k}
                style={
                  i
                    ? { borderLeftWidth: 1, borderLeftColor: '#555', paddingLeft: small ? 10 : 26 }
                    : null
                }
              >
                <Text style={{ color: c.white, fontFamily: f.title, fontSize: small ? 23 : 32 }}>
                  {v}
                </Text>
                <Text style={[ui.label, { color: '#DDD', fontSize: small ? 10 : 12 }]}>{k}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={[ui.row, { marginTop: 10, gap: 10 }]}>
            <Pressable
              accessibilityLabel="Browse Signature Library"
              accessibilityRole="button"
              onPress={browse}
              style={({ pressed }) => [s.browse, pressed && ui.pressed]}
            >
              <Text style={[ui.strong, { fontSize: small ? 13 : 14 }]}>Browse library</Text>
              <ArrowUpRight size={17} color={c.ink} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create move"
              onPress={create}
              style={({ pressed }) => [s.create, pressed && ui.pressed]}
            >
              <Plus size={17} color={c.white} />
              {!small && <Text style={[ui.strong, { color: c.paper }]}>Create move</Text>}
            </Pressable>
          </View>
        )}
      </Frame>
    </View>
  );
}

function useWeek() {
  const { state } = useStore();
  const start = weekStart(Date.now());
  const dates = new Map(state.sessions.map((s) => [s.id, s.ts]));
  const training = state.shots
    .filter((s) => s.bucket === 'training')
    .map((s) => (s.sessionId ? (dates.get(s.sessionId) ?? s.ts) : s.ts));
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const from = shiftDay(start, (i - 5) * 7);
    const until = shiftDay(from, 7);
    return { from, count: training.filter((ts) => ts >= from && ts < until).length };
  });
  return { weeks, goal: state.goal, count: weeks[5].count };
}
function Goal({ open, above = false }: { open: () => void; above?: boolean }) {
  const { count, goal } = useWeek();
  const { wide } = useLayout();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="View progress and edit weekly goal"
      onPress={open}
      style={({ pressed }) => [
        s.goal,
        above
          ? { borderBottomWidth: 1, borderTopWidth: 0, paddingTop: 0, borderBottomColor: c.border }
          : { marginTop: wide ? 16 : 8 },
        pressed && ui.pressed,
      ]}
    >
      <View style={[ui.row, { gap: 14 }]}>
        <Target size={29} color={c.deepOrange} />
        <View style={ui.fill}>
          <Text style={ui.strong}>Weekly goal</Text>
          <Text style={ui.sub}>
            {count} / {goal} training shots
          </Text>
        </View>
        {wide && (
          <View style={{ flex: 2 }}>
            <Bar ratio={count / goal} />
          </View>
        )}
        <Text style={[ui.strong, { fontSize: 13 }]}>{percent(count, goal)}</Text>
        {wide && (
          <View style={[ui.row, { marginLeft: 22 }]}>
            <ChartNoAxesCombined color={c.ink} size={17} />
            <Text style={ui.strong}>View progress</Text>
          </View>
        )}
        <ChevronRight color={c.ink} size={18} />
      </View>
      {!wide && <Bar ratio={count / goal} />}
    </Pressable>
  );
}
function Bar({ ratio }: { ratio: number }) {
  return (
    <View style={{ height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: '#DEDFDB' }}>
      <View
        style={{
          height: 7,
          width: (Math.min(100, ratio * 100) + '%') as `${number}%`,
          backgroundColor: ratio >= 1 ? c.green : c.orange,
        }}
      />
    </View>
  );
}
function Progress({ close }: { close: () => void }) {
  const { weeks, goal } = useWeek();
  const { state, dispatch } = useStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(goal));
  const [split, setSplit] = useState('all');
  const max = Math.max(...weeks.map((w) => w.count), 1);
  return (
    <Sheet title="My progress" close={close}>
      <View style={ui.between}>
        <Text style={[ui.strong, ui.fill]}>Weekly goal · {goal} training shots</Text>
        <Button
          label="Edit weekly goal"
          kind="quiet"
          iconOnly
          icon={Pencil}
          onPress={() => setEditing(!editing)}
        />
      </View>
      {editing && (
        <View style={ui.row}>
          <View style={ui.fill}>
            <Input
              keyboardType="number-pad"
              maxLength={5}
              value={draft}
              accessibilityLabel="Weekly training shots"
              onChangeText={setDraft}
            />
          </View>
          <Button
            label="Save goal"
            disabled={!/^[1-9][0-9]{0,4}$/.test(draft)}
            onPress={() => {
              dispatch({ type: 'GOAL', value: Number(draft) });
              setEditing(false);
            }}
          />
        </View>
      )}
      <Text style={ui.label}>Training shots by week</Text>
      <View style={[ui.row, { alignItems: 'flex-end' }]}>
        {weeks.map(({ from, count }, i) => (
          <View key={from} style={[ui.fill, { alignItems: 'center', gap: 5 }]}>
            <Text style={ui.strong}>{count}</Text>
            <View
              style={{
                width: '80%',
                height: Math.max(2, (count / max) * 70),
                backgroundColor: i === 5 ? c.orange : c.ink,
              }}
            />
            <Text style={[ui.sub, { fontSize: 11, textAlign: 'center' }]}>{shortDate(from)}</Text>
          </View>
        ))}
      </View>
      <Text style={ui.label}>All-time shooting</Text>
      <Segments
        value={split}
        onChange={setSplit}
        options={[
          ['all', 'All'],
          ['training', 'Training'],
          ['game', 'Game'],
        ]}
      />
      <ShotBreakdown shots={state.shots.filter((s) => split === 'all' || s.bucket === split)} />
      <View style={ui.divider} />
      <AiPlaceholder />
    </Sheet>
  );
}
const s = StyleSheet.create({
  title: { fontFamily: f.display, color: c.white, paddingRight: 6 },
  browse: {
    flexDirection: 'row',
    backgroundColor: c.white,
    paddingHorizontal: 14,
    borderRadius: 7,
    gap: 7,
    height: 44,
    alignItems: 'center',
  },
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: '#FFFFFF65',
    borderRadius: 7,
    height: 44,
    gap: 7,
    backgroundColor: '#111A',
  },
  goal: { borderTopWidth: 1, borderTopColor: c.border, paddingVertical: 16, gap: 13 },
});
