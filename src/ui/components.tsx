import { Ionicons } from '@expo/vector-icons';
import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { findObject, MATERIAL_DETAILS, OBJECT_DETAILS } from '../content';
import { MATERIALS, type Guidance, type Material } from '../domain/types';
import { useApp, useLanguage, useT } from '../store/app';
import { MATERIAL_STYLE, RECYCLABILITY_STYLE, useColors, type IconName } from './theme';

export function Screen({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerStyle={{ padding: 16, paddingBottom: 24 + bottom, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <View className={`gap-3 rounded-2xl border border-line bg-card p-4 ${className}`}>{children}</View>;
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" className="text-lg font-bold text-ink">
      {children}
    </Text>
  );
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text className={`text-base leading-6 ${muted ? 'text-muted' : 'text-ink'}`}>{children}</Text>;
}

type ButtonKind = 'primary' | 'secondary' | 'danger';
const BUTTON: Record<ButtonKind, [box: string, text: string]> = {
  primary: ['bg-primary', 'text-onPrimary'],
  secondary: ['border border-line bg-card', 'text-ink'],
  danger: ['border border-danger bg-card', 'text-danger'],
};

export function Button(props: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: ButtonKind;
  disabled?: boolean;
  testID?: string;
}) {
  const { label, onPress, icon, kind = 'primary', disabled = false, testID } = props;
  const colors = useColors();
  const iconColor = { primary: colors.onPrimary, secondary: colors.ink, danger: colors.danger }[kind];
  const [box, text] = BUTTON[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      className={`min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl px-4 py-3 active:opacity-70 ${box} ${disabled ? 'opacity-40' : ''}`}
    >
      {icon && <Ionicons name={icon} size={20} color={iconColor} />}
      <Text className={`shrink text-center text-base font-semibold ${text}`}>{label}</Text>
    </Pressable>
  );
}

export function Chip(props: { label: string; selected: boolean; onPress: () => void; icon?: IconName; testID?: string }) {
  const { label, selected, onPress, icon, testID } = props;
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      testID={testID}
      className={`min-h-[48px] flex-row items-center gap-2 rounded-full border px-4 active:opacity-70 ${
        selected ? 'border-primary bg-primary' : 'border-line bg-card'
      }`}
    >
      {icon && <Ionicons name={icon} size={18} color={selected ? colors.onPrimary : colors.ink} />}
      <Text className={`text-base ${selected ? 'font-semibold text-onPrimary' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row flex-wrap gap-2">
      {children}
    </View>
  );
}

export function MaterialChips({ value, onChange }: { value: Material | null; onChange: (m: Material) => void }) {
  const t = useT();
  return (
    <Chips label={t('whichMaterial')}>
      {MATERIALS.map((m) => (
        <Chip
          key={m}
          label={t(m)}
          icon={MATERIAL_STYLE[m].icon}
          selected={value === m}
          onPress={() => onChange(m)}
          testID={`material-${m}`}
        />
      ))}
    </Chips>
  );
}

export function MaterialIcon({ material, size = 40 }: { material: Material; size?: number }) {
  const { icon, color } = MATERIAL_STYLE[material];
  return (
    <View
      className="items-center justify-center rounded-full"
      style={{ width: size, height: size, backgroundColor: color }}
    >
      <Ionicons name={icon} size={size * 0.55} color="#FFFFFF" />
    </View>
  );
}

/** A tappable line with an icon, a title and an optional second line. */
export function Row(props: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  testID?: string;
}) {
  const { title, subtitle, left, right, onPress, testID } = props;
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      testID={testID}
      className="min-h-[48px] flex-row items-center gap-3 active:opacity-70"
    >
      {left}
      <View className="flex-1">
        <Text className="text-base font-medium text-ink">{title}</Text>
        {subtitle ? <Text className="text-sm text-muted">{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={20} color={colors.muted} /> : null)}
    </Pressable>
  );
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: value }}
      className="h-2.5 overflow-hidden rounded-full bg-line"
    >
      <View className="h-full rounded-full bg-primary" style={[{ width: `${percent}%` }, color ? { backgroundColor: color } : null]} />
    </View>
  );
}

export function Stat({ value, label }: { value: number | undefined; label: string }) {
  return (
    <View accessible className="flex-1 items-center rounded-2xl border border-line bg-card p-3">
      <Text className="text-2xl font-bold text-ink">{value ?? '–'}</Text>
      <Text className="text-center text-sm text-muted">{label}</Text>
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const t = useT();
  const colors = useColors();
  return (
    <View accessibilityLiveRegion="polite" className="items-center justify-center gap-3 p-8">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text className="text-base text-ink">{label ?? t('loading')}</Text>
    </View>
  );
}

export function Notice({ icon, children }: { icon: IconName; children: ReactNode }) {
  const colors = useColors();
  return (
    <View className="flex-row gap-3 rounded-xl border border-warn p-3">
      <Ionicons name={icon} size={22} color={colors.warn} />
      <Text className="flex-1 text-base text-ink">{children}</Text>
    </View>
  );
}

export function List(props: { title: string; lines: string[]; numbered?: boolean; icon?: IconName; tone?: 'primary' | 'danger' | 'warn' }) {
  const { title, lines, numbered, icon, tone = 'primary' } = props;
  const colors = useColors();
  if (lines.length === 0) return null;
  return (
    <View className="gap-1">
      <Text accessibilityRole="header" className="text-base font-semibold text-ink">
        {title}
      </Text>
      {lines.map((line, i) => (
        <View key={line} className="flex-row gap-2">
          {icon ? (
            <Ionicons name={icon} size={20} color={colors[tone]} style={{ marginTop: 2 }} />
          ) : (
            <Text className="text-base text-muted">{numbered ? `${i + 1}.` : '•'}</Text>
          )}
          <Text className="flex-1 text-base leading-6 text-ink">{line}</Text>
        </View>
      ))}
    </View>
  );
}

export function GuidanceView({ guidance }: { guidance: Guidance | null }) {
  const t = useT();
  const language = useLanguage();
  const colors = useColors();
  const status = guidance?.recyclability ?? 'unknown';
  const { icon, tone } = RECYCLABILITY_STYLE[status];
  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name={icon} size={24} color={colors[tone]} />
        <Text className="flex-1 text-base font-bold text-ink" testID="recyclability">
          {t(status)}
        </Text>
      </View>
      {guidance && (
        <>
          <List title={t('prepare')} lines={guidance.preparation[language]} numbered />
          <List title={t('howTo')} lines={guidance.instructions[language]} numbered />
          <List title={t('warnings')} lines={guidance.warnings[language]} />
        </>
      )}
      <Text className="text-sm text-muted">{t('visualLimit')}</Text>
    </View>
  );
}

/** Background for one object: what it is, what it is recycled into, and what the bin takes. */
export function ObjectDetails({ objectId }: { objectId: string }) {
  const t = useT();
  const language = useLanguage();
  const object = findObject(objectId);
  const details = OBJECT_DETAILS[objectId];
  if (!object || !details) return null;
  const { yes, no } = MATERIAL_DETAILS[object.material];
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text accessibilityRole="header" className="text-base font-semibold text-ink">
          {t('whatItIs')}
        </Text>
        <Body>{details.about[language]}</Body>
      </View>
      <List title={t('industry')} lines={details.becomes[language]} icon="sync" />
      <List title={`${t(object.material)}: ${t('accepted').toLowerCase()}`} lines={yes[language]} icon="checkmark-circle" />
      <List title={`${t(object.material)}: ${t('notAccepted').toLowerCase()}`} lines={no[language]} icon="close-circle" tone="danger" />
    </View>
  );
}

/** Short message at the bottom: rewards and errors. Also read out by screen readers. */
export function Toast() {
  const message = useApp((s) => s.message);
  const notify = useApp((s) => s.notify);
  const { bottom } = useSafeAreaInsets();
  const t = useT();
  useEffect(() => {
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message);
    const timer = setTimeout(() => notify(null), 6000);
    return () => clearTimeout(timer);
  }, [message, notify]);
  if (!message) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('close')}
      onPress={() => notify(null)}
      className="absolute left-4 right-4 rounded-xl bg-ink p-4"
      style={{ bottom: bottom + 72 }}
    >
      <Text className="text-base text-bg">{message}</Text>
    </Pressable>
  );
}
