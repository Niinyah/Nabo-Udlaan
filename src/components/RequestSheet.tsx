import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, spacing } from '@/theme';
import type { ItemWithOwner } from '@/types';
import { addDays, dateRange, daysBetween, toISODate, weekday } from '@/utils/format';
import { Avatar, Button } from './ui';

type Props = {
  item: ItemWithOwner;
  onClose: () => void;
  onSubmit: (input: { startDate: string; endDate: string; message?: string }) => Promise<void>;
};

const DAYS = 21;

/**
 * Bottom sheet where the borrower picks dates and sends the request.
 * The parent only renders it while it's open, so it starts fresh every time.
 */
export function RequestSheet({ item, onClose, onSubmit }: Props) {
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0));

  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDays(new Date(), i)), []);
  const todayIso = toISODate(days[0]!);

  // Default: tomorrow and the day after.
  const [start, setStart] = useState(toISODate(days[1]!));
  const [end, setEnd] = useState<string | null>(toISODate(days[2]!));
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'form' | 'sending' | 'sent'>('form');

  // Slide up when opened.
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 10, tension: 65 }).start();
  }, [anim]);

  // First tap picks the start, second tap (on or after it) the end.
  const pick = (iso: string) => {
    if (end === null && iso >= start) {
      setEnd(iso);
    } else {
      setStart(iso);
      setEnd(null);
    }
  };

  const effectiveEnd = end ?? start;
  const n = daysBetween(start, effectiveEnd);

  const send = async () => {
    setState('sending');
    try {
      await onSubmit({ startDate: start, endDate: effectiveEnd, message: message.trim() || undefined });
      setState('sent');
    } catch {
      setState('form');
    }
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: anim }]}>
        <Pressable style={{ flex: 1 }} onPress={state === 'sending' ? undefined : onClose} />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.kav}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + spacing.lg },
            { transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [600, 0] }) }] },
          ]}
        >
          <View style={styles.grabber} />

          {state === 'sent' ? (
            <View style={styles.success}>
              <View style={styles.successIcon}>
                <Ionicons name="checkmark" size={44} color="#fff" />
              </View>
              <Text style={[font.h2, { textAlign: 'center' }]}>Anmodning sendt!</Text>
              <Text style={[font.body, { textAlign: 'center', color: colors.textMuted }]}>
                Anmodningen er sendt til {item.owner.firstName}. Du kan følge den under Anmodninger.
              </Text>
              <View style={styles.summary}>
                <Ionicons name="calendar-outline" size={16} color={colors.primaryDark} />
                <Text style={styles.summaryText}>
                  {item.title} · {dateRange(start, effectiveEnd)}
                </Text>
              </View>
              <Button title="Færdig" onPress={onClose} style={{ alignSelf: 'stretch', marginTop: spacing.sm }} />
            </View>
          ) : (
            <>
              <View style={styles.headRow}>
                <Avatar user={item.owner} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={font.h3}>Lån {item.title.toLowerCase()}</Text>
                  <Text style={font.small}>fra {item.owner.firstName}</Text>
                </View>
                <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </Pressable>
              </View>

              <Text style={styles.label}>Hvornår?</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingHorizontal: spacing.xl }}
                style={{ marginHorizontal: -spacing.xl }}
              >
                {days.map((d) => {
                  const iso = toISODate(d);
                  const isEdge = iso === start || iso === effectiveEnd;
                  const inRange = iso > start && iso < effectiveEnd;
                  return (
                    <Pressable
                      key={iso}
                      onPress={() => pick(iso)}
                      style={[styles.day, inRange && styles.dayInRange, isEdge && styles.daySelected]}
                    >
                      <Text style={[styles.dayWeek, isEdge && { color: 'rgba(255,255,255,0.85)' }]}>
                        {iso === todayIso ? 'i dag' : weekday(d)}
                      </Text>
                      <Text style={[styles.dayNum, isEdge && { color: '#fff' }]}>{d.getDate()}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <View style={styles.rangeRow}>
                <Ionicons name="calendar-outline" size={16} color={colors.primaryDark} />
                <Text style={styles.rangeText}>
                  {dateRange(start, effectiveEnd)} · {n} {n === 1 ? 'dag' : 'dage'}
                </Text>
                {!end && <Text style={font.small}>Vælg slutdato</Text>}
              </View>

              <Text style={styles.label}>Besked (valgfri)</Text>
              <TextInput
                style={styles.input}
                placeholder={`Hej ${item.owner.firstName}! Må jeg låne den?`}
                placeholderTextColor={colors.textFaint}
                value={message}
                onChangeText={setMessage}
                multiline
              />

              <Button
                title="Send anmodning"
                icon="paper-plane"
                onPress={send}
                loading={state === 'sending'}
                style={{ marginTop: spacing.lg }}
              />
            </>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(15,23,42,0.4)' },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { ...font.tiny, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: spacing.xl, marginBottom: spacing.sm },
  day: {
    width: 52,
    height: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    gap: 2,
  },
  dayInRange: { backgroundColor: colors.primarySoft },
  daySelected: { backgroundColor: colors.primary },
  dayWeek: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  dayNum: { fontSize: 19, fontWeight: '800', color: colors.text },
  rangeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  rangeText: { fontSize: 14, fontWeight: '700', color: colors.primaryDark, flex: 1 },
  input: {
    minHeight: 72,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    paddingTop: spacing.md,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: 'top',
  },
  success: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  successIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryTint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  summaryText: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
});
