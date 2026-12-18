import React, { ReactNode, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  useWindowDimensions,
} from 'react-native';
import { LucideIcon, X, Search } from 'lucide-react-native';
import { colors as c, fonts as f } from '../theme/theme';

export const MAX = 1160;
export const useLayout = () => {
  const { width, height } = useWindowDimensions();
  const wide = width >= 860;
  const pad = width < 540 ? 16 : 32;
  return { width, height, wide, pad, inner: Math.min(MAX, width - pad * 2) };
};

export function Frame({ children, gap = 20 }: { children: ReactNode; gap?: number }) {
  const { pad } = useLayout();
  return (
    <View style={{ paddingHorizontal: pad }}>
      <View style={[styles.wrap, { gap }]}>{children}</View>
    </View>
  );
}
type BtnProps = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  kind?: 'accent' | 'dark' | 'outline' | 'quiet' | 'danger' | 'light';
  disabled?: boolean;
  iconOnly?: boolean;
  accessibilityLabel?: string;
  small?: boolean;
};
export function Button({
  label,
  icon: Glyph,
  kind = 'dark',
  disabled,
  iconOnly,
  onPress,
  accessibilityLabel,
  small,
}: BtnProps) {
  const [hover, setHover] = useState(false);
  const bg = {
    accent: c.orange,
    dark: c.ink,
    outline: c.paper,
    quiet: 'transparent',
    danger: c.red,
    light: c.soft,
  }[kind];
  const color = kind === 'dark' || kind === 'danger' ? c.white : c.ink;
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: bg,
          borderColor: kind === 'outline' ? c.border : 'transparent',
          paddingHorizontal: iconOnly ? 0 : small ? 12 : 17,
          minWidth: 44,
          minHeight: 44,
          opacity: disabled ? 0.45 : pressed ? 0.66 : hover ? 0.8 : 1,
        },
        iconOnly && { width: 44, zIndex: hover ? 5 : 0 },
      ]}
    >
      {Glyph && <Glyph color={color} size={iconOnly ? 19 : 17} strokeWidth={2.2} />}
      {!iconOnly && (
        <Text
          style={[
            styles.strong,
            { color, fontSize: small ? 13 : 14, textAlign: 'center', flexShrink: 1 },
          ]}
        >
          {label}
        </Text>
      )}
      {hover && iconOnly && (
        <View pointerEvents="none" style={styles.tip}>
          <Text style={{ color: 'white', fontSize: 12, textAlign: 'center' }}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Segments<T extends string>({
  options,
  value,
  onChange,
}: {
  options: ReadonlyArray<readonly [T, string]>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segments}>
      {options.map(([key, name]) => {
        const active = value === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(key)}
            style={({ pressed }) => [
              styles.segment,
              active && { backgroundColor: c.ink },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.strong,
                { fontSize: 13, textAlign: 'center', color: active ? c.white : c.secondary },
              ]}
            >
              {name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Input({ search, ...props }: TextInputProps & { search?: boolean }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[styles.input, focus && { borderColor: c.ink }]}>
      {search && <Search color={c.secondary} size={18} />}
      <TextInput
        placeholderTextColor={c.secondary}
        autoCorrect={false}
        {...props}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[styles.fill, styles.body, { fontSize: 16, minHeight: 44 }, props.style]}
      />
      {search && !!props.value && (
        <Button
          kind="quiet"
          label="Clear search"
          iconOnly
          icon={X}
          onPress={() => props.onChangeText?.('')}
        />
      )}
    </View>
  );
}
export function Section({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={[styles.between, { flexWrap: 'wrap' }]}>
      <View style={styles.row}>
        <View
          style={{ width: 5, height: 21, backgroundColor: c.orange, transform: [{ skewX: '-12deg' }] }}
        />
        <Text accessibilityRole="header" style={styles.section}>
          {title}
        </Text>
      </View>
      {action}
    </View>
  );
}
export function Sheet({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const { width } = useLayout();
  return (
    <Modal visible transparent animationType="none" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { justifyContent: width < 580 ? 'flex-end' : 'center' }]}
      >
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={close} />
        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={styles.between}>
            <Text accessibilityRole="header" style={[styles.section, { flex: 1 }]}>
              {title}
            </Text>
            <Button label="Close" kind="quiet" iconOnly icon={X} onPress={close} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 16, paddingBottom: 20, paddingTop: 12 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function Confirm({
  title,
  message,
  action,
  close,
  confirm,
}: {
  title: string;
  message: string;
  action: string;
  close: () => void;
  confirm: () => void;
}) {
  return (
    <Sheet title={title} close={close}>
      <Text style={styles.body}>{message}</Text>
      <View style={[styles.row, { justifyContent: 'flex-end' }]}>
        <Button kind="quiet" label="Cancel" onPress={close} />
        <Button kind="danger" label={action} onPress={confirm} />
      </View>
    </Sheet>
  );
}

export const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  wrap: { alignSelf: 'center', width: '100%', maxWidth: MAX },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  center: { padding: 24, alignItems: 'center', justifyContent: 'center', gap: 14, flex: 1 },
  btn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 7,
    paddingVertical: 9,
    maxWidth: '100%',
  },
  tip: {
    position: 'absolute',
    top: 41,
    right: 0,
    backgroundColor: c.ink,
    width: 112,
    padding: 5,
    borderRadius: 4,
  },
  pressed: { opacity: 0.65 },
  segments: { flexDirection: 'row', backgroundColor: c.soft, borderRadius: 7, padding: 3, gap: 2 },
  segment: {
    flex: 1,
    borderRadius: 5,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.paper,
  },
  title: {
    fontFamily: f.display,
    fontSize: 42,
    color: c.ink,
    textTransform: 'uppercase',
    paddingRight: 6,
  },
  section: {
    fontFamily: f.title,
    fontSize: 27,
    lineHeight: 33,
    color: c.ink,
    textTransform: 'uppercase',
  },
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 21, color: c.ink },
  sub: { fontFamily: f.medium, fontSize: 13, lineHeight: 19, color: c.secondary },
  strong: { fontFamily: f.bold, fontSize: 14, color: c.ink },
  label: { fontFamily: f.bold, fontSize: 11, color: c.secondary, textTransform: 'uppercase' },
  divider: { height: 1, backgroundColor: c.border },
  overlay: { flex: 1, backgroundColor: '#0009', alignItems: 'center', paddingVertical: 22 },
  sheet: {
    width: '100%',
    maxWidth: 490,
    backgroundColor: c.paper,
    padding: 20,
    paddingBottom: 4,
    borderRadius: 8,
    maxHeight: '94%',
  },
});
