import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';
import type { LoanRequest } from '@/types';
import { shortDate } from '@/utils/format';
import { isOverdue } from '@/utils/loans';

const STEPS = [
  { key: 'pending', label: 'Anmodet' },
  { key: 'approved', label: 'Godkendt' },
  { key: 'handed_out', label: 'Udleveret' },
  { key: 'returned', label: 'Afleveret' },
] as const;

const ORDER = { pending: 0, approved: 1, handed_out: 2, returned: 3 } as const;

const day = (iso: string | null) => (iso ? shortDate(iso.slice(0, 10)) : null);

/** Four-step progress for an active or finished loan. */
export function LoanTimeline({ request: r }: { request: LoanRequest }) {
  if (!(r.status in ORDER)) return null;
  const current = ORDER[r.status as keyof typeof ORDER];
  const late = isOverdue(r);
  const dates = [day(r.createdAt), null, day(r.handedOutAt), day(r.returnedAt)];

  return (
    <View style={styles.row}>
      {STEPS.map((s, i) => {
        const done = i <= current;
        const isCurrent = i === current && r.status !== 'returned';
        const tint = late && i === 2 ? colors.red : colors.primary;
        return (
          <View key={s.key} style={styles.step}>
            <View style={styles.lineRow}>
              <View style={[styles.line, i === 0 && styles.hidden, i <= current && { backgroundColor: colors.primary }]} />
              <View
                style={[
                  styles.dot,
                  done && { backgroundColor: tint, borderColor: tint },
                  isCurrent && styles.dotCurrent,
                  isCurrent && { borderColor: late ? colors.redSoft : colors.primarySoft },
                ]}
              >
                {done && <Ionicons name={late && i === 2 ? 'alert' : 'checkmark'} size={11} color="#fff" />}
              </View>
              <View style={[styles.line, i === STEPS.length - 1 && styles.hidden, i < current && { backgroundColor: colors.primary }]} />
            </View>
            <Text style={[styles.label, done && { color: colors.text }]} numberOfLines={1}>
              {s.label}
            </Text>
            {dates[i] && done && <Text style={styles.date}>{dates[i]}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  lineRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  line: { flex: 1, height: 2, backgroundColor: colors.border },
  hidden: { opacity: 0 },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCurrent: { borderWidth: 4, width: 24, height: 24, borderRadius: 12 },
  label: { fontSize: 11, fontWeight: '600', color: colors.textFaint },
  date: { fontSize: 10, color: colors.textMuted, marginTop: -2 },
});
