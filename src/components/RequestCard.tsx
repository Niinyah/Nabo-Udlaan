import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, shadow, spacing } from '@/theme';
import type { LoanRequestView, RequestStatus } from '@/types';
import { addDays, dateRange, daysBetween, fromISODate, shortDate, timeAgo, toISODate } from '@/utils/format';
import { canHandOutNow, isOverdue, returnText } from '@/utils/loans';
import { ItemImage } from './items';
import { LoanTimeline } from './LoanTimeline';
import { Avatar, Button, StatusBadge } from './ui';

type Props = {
  request: LoanRequestView;
  direction: 'incoming' | 'outgoing';
  busy?: RequestStatus | null;
  onUpdate?: (status: RequestStatus) => void;
};

export function RequestCard({ request: r, direction, busy, onUpdate }: Props) {
  const incoming = direction === 'incoming';
  const other = incoming ? r.borrower : r.owner;
  const days = daysBetween(r.startDate, r.endDate);
  const late = isOverdue(r);
  const inactive = r.status === 'declined' || r.status === 'cancelled';

  const headline = incoming ? (
    <>
      <Text style={styles.strong}>{other.firstName}</Text>
      {r.status === 'handed_out' || r.status === 'returned' ? ' låner' : ' vil gerne låne'}
    </>
  ) : (
    <>
      Du låner af <Text style={styles.strong}>{other.firstName}</Text>
    </>
  );

  return (
    <View style={[styles.card, late && styles.cardLate, inactive && { opacity: 0.7 }]}>
      <View style={styles.top}>
        <Avatar user={other} size={34} />
        <Text style={styles.headline} numberOfLines={1}>
          {headline}
        </Text>
        <Text style={font.tiny}>{timeAgo(r.updatedAt)}</Text>
      </View>

      <Pressable onPress={() => router.push(`/item/${r.item.id}`)} style={styles.itemRow}>
        <ItemImage item={r.item} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={font.h3} numberOfLines={1}>
            {r.item.title}
          </Text>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={font.small}>
              {dateRange(r.startDate, r.endDate)} · {days} {days === 1 ? 'dag' : 'dage'}
            </Text>
          </View>
        </View>
        <StatusBadge status={r.status} overdue={late} />
      </Pressable>

      {!!r.message && r.status === 'pending' && (
        <View style={styles.message}>
          <Text style={styles.messageText}>“{r.message}”</Text>
        </View>
      )}

      {(r.status === 'approved' || r.status === 'handed_out' || r.status === 'returned') && (
        <View style={styles.timeline}>
          <LoanTimeline request={r} />
        </View>
      )}

      {/* ----- Owner actions ----- */}
      {incoming && onUpdate && r.status === 'pending' && (
        <View style={styles.actions}>
          <Button title="Afvis" variant="danger" size="sm" icon="close" style={{ flex: 1 }}
            loading={busy === 'declined'} disabled={!!busy} onPress={() => onUpdate('declined')} />
          <Button title="Godkend" size="sm" icon="checkmark" style={{ flex: 1.4 }}
            loading={busy === 'approved'} disabled={!!busy} onPress={() => onUpdate('approved')} />
        </View>
      )}

      {incoming && onUpdate && r.status === 'approved' && (
        <>
          <Hint icon="hand-left-outline" tone="green">
            {canHandOutNow(r)
              ? `Afhentes ${r.startDate <= toISODate(new Date()) ? 'i dag' : shortDate(r.startDate)} – tryk, når ${other.firstName} har fået den`
              : `Kan udleveres fra ${shortDate(toISODate(addDays(fromISODate(r.startDate), -1)))}`}
          </Hint>
          <View style={styles.actions}>
            <Button title="Aflys" variant="danger" size="sm" style={{ flex: 1 }}
              loading={busy === 'declined'} disabled={!!busy} onPress={() => onUpdate('declined')} />
            <Button title="Markér som udleveret" size="sm" icon="arrow-forward-circle-outline" style={{ flex: 2.2 }}
              loading={busy === 'handed_out'} disabled={!!busy || !canHandOutNow(r)} onPress={() => onUpdate('handed_out')} />
          </View>
        </>
      )}

      {incoming && onUpdate && r.status === 'handed_out' && (
        <>
          <Hint icon={late ? 'alert-circle-outline' : 'time-outline'} tone={late ? 'red' : 'blue'}>
            Hos {other.firstName} siden {shortDate((r.handedOutAt ?? r.startDate).slice(0, 10))} · {returnText(r)}
          </Hint>
          <Button title="Markér som afleveret" size="sm" icon="return-down-back"
            loading={busy === 'returned'} disabled={!!busy} onPress={() => onUpdate('returned')} />
        </>
      )}

      {/* ----- Borrower info / actions ----- */}
      {!incoming && r.status === 'pending' && onUpdate && (
        <Button title="Træk anmodning tilbage" variant="secondary" size="sm"
          loading={busy === 'cancelled'} disabled={!!busy} onPress={() => onUpdate('cancelled')} />
      )}

      {!incoming && r.status === 'approved' && (
        <>
          <Hint icon="location-outline" tone="green">
            Hent hos {other.firstName} på {other.street || 'adressen I aftaler'} · {shortDate(r.startDate)}
          </Hint>
          {onUpdate && (
            <Button title="Annuller lånet" variant="secondary" size="sm"
              loading={busy === 'cancelled'} disabled={!!busy} onPress={() => onUpdate('cancelled')} />
          )}
        </>
      )}

      {!incoming && r.status === 'handed_out' && (
        <Hint icon={late ? 'alert-circle-outline' : 'return-down-back-outline'} tone={late ? 'red' : 'blue'}>
          Aflever til {other.firstName}{other.street ? ` på ${other.street}` : ''} · {returnText(r)}
        </Hint>
      )}
    </View>
  );
}

const TONES = {
  green: { bg: colors.primaryTint, fg: colors.primaryDark },
  blue: { bg: colors.blueSoft, fg: colors.blue },
  red: { bg: colors.redSoft, fg: colors.red },
};

function Hint({
  icon,
  tone,
  children,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  tone: keyof typeof TONES;
  children: React.ReactNode;
}) {
  const t = TONES[tone];
  return (
    <View style={[styles.hint, { backgroundColor: t.bg }]}>
      <Ionicons name={icon} size={16} color={t.fg} />
      <Text style={[styles.hintText, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow,
  },
  cardLate: { borderWidth: 1.5, borderColor: colors.redSoft },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headline: { flex: 1, fontSize: 15, color: colors.textMuted },
  strong: { fontWeight: '700', color: colors.text },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  message: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  messageText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  timeline: { paddingVertical: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  hintText: { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
});
