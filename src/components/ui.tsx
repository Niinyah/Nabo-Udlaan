import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, font, radius, shadow, spacing } from '@/theme';
import type { RequestStatus, User } from '@/types';
import { initials } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

/* ---------- Button ---------- */

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  size?: 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, size = 'md', style }: ButtonProps) {
  const v = buttonVariants[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        isDisabled && !loading && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 19} color={v.fg} />}
          <Text style={[styles.buttonText, size === 'sm' && { fontSize: 14 }, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonVariants = {
  primary: { bg: colors.primary, fg: '#fff', border: colors.primary },
  secondary: { bg: colors.card, fg: colors.text, border: colors.border },
  ghost: { bg: colors.primaryTint, fg: colors.primaryDark, border: colors.primaryTint },
  danger: { bg: colors.card, fg: colors.red, border: colors.border },
};

/* ---------- Avatar ---------- */

export function Avatar({ user, size = 40 }: { user: Pick<User, 'name' | 'avatarColor'>; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: user.avatarColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials(user.name)}</Text>
    </View>
  );
}

/* ---------- Chip ---------- */

export function Chip({
  label,
  icon,
  selected,
  onPress,
  elevated,
}: {
  label: string;
  icon?: IconName;
  selected?: boolean;
  onPress?: () => void;
  elevated?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        elevated && shadow,
        selected && { backgroundColor: colors.primary, borderColor: colors.primary },
        pressed && { opacity: 0.8 },
      ]}
    >
      {icon && <Ionicons name={icon} size={15} color={selected ? '#fff' : colors.text} />}
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Status badge ---------- */

const STATUS: Record<RequestStatus | 'overdue', { label: string; fg: string; bg: string; icon: IconName }> = {
  pending: { label: 'Afventer', fg: colors.amber, bg: colors.amberSoft, icon: 'time-outline' },
  approved: { label: 'Godkendt', fg: colors.primaryDark, bg: colors.primarySoft, icon: 'checkmark-circle-outline' },
  handed_out: { label: 'Udlånt', fg: colors.blue, bg: colors.blueSoft, icon: 'swap-horizontal-outline' },
  overdue: { label: 'Forsinket', fg: colors.red, bg: colors.redSoft, icon: 'alert-circle-outline' },
  returned: { label: 'Afleveret', fg: colors.slate, bg: colors.slateSoft, icon: 'return-down-back-outline' },
  declined: { label: 'Afvist', fg: colors.red, bg: colors.redSoft, icon: 'close-circle-outline' },
  cancelled: { label: 'Annulleret', fg: colors.slate, bg: colors.slateSoft, icon: 'remove-circle-outline' },
};

export function StatusBadge({ status, overdue }: { status: RequestStatus; overdue?: boolean }) {
  const s = STATUS[overdue && status === 'handed_out' ? 'overdue' : status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Ionicons name={s.icon} size={13} color={s.fg} />
      <Text style={[styles.badgeText, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

/* ---------- Card ---------- */

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ---------- Empty state ---------- */

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <Text style={[font.h3, { textAlign: 'center' }]}>{title}</Text>
      {text && <Text style={[font.small, { textAlign: 'center', lineHeight: 19 }]}>{text}</Text>}
      {action && <View style={{ marginTop: spacing.sm }}>{action}</View>}
    </View>
  );
}

/* ---------- Skeleton ---------- */

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{ backgroundColor: '#E8EAE7', borderRadius: radius.sm, opacity }, style]} />;
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View style={{ gap: spacing.md }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Card key={i} style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
          <Skeleton style={{ width: 64, height: 64, borderRadius: radius.md }} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton style={{ height: 14, width: '70%' }} />
            <Skeleton style={{ height: 12, width: '45%' }} />
          </View>
        </Card>
      ))}
    </View>
  );
}

/* ---------- Segmented control ---------- */

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; badge?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segmentItem, active && styles.segmentActive]}>
            <Text style={[styles.segmentText, active && { color: colors.text }]}>{o.label}</Text>
            {!!o.badge && (
              <View style={styles.segmentBadge}>
                <Text style={styles.segmentBadgeText}>{o.badge}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Screen title ---------- */

export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={styles.titleRow}>
      <View style={{ flex: 1 }}>
        <Text style={font.h1}>{title}</Text>
        {subtitle && <Text style={[font.small, { marginTop: 2 }]}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
  },
  buttonSm: { height: 40, paddingHorizontal: spacing.lg, borderRadius: radius.sm + 2 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadow,
  },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl * 1.5, paddingHorizontal: spacing.xl },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#EBEDEA',
    borderRadius: radius.md,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    height: 36,
    borderRadius: radius.md - 3,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  segmentActive: { backgroundColor: colors.card, ...shadow },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  segmentBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
});
