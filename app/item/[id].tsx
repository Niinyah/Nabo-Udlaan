import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryPill, ItemImage } from '@/components/items';
import { RequestSheet } from '@/components/RequestSheet';
import { Avatar, Button, EmptyState, Skeleton, StatusBadge } from '@/components/ui';
import { useCurrentUser } from '@/context/AuthContext';
import { useUserLocation } from '@/context/LocationContext';
import { useItem, useRequests } from '@/hooks/data';
import { createRequest } from '@/services';
import { colors, font, radius, shadow, spacing } from '@/theme';
import { dateRange, fromISODate } from '@/utils/format';
import { distanceMeters, formatDistance } from '@/utils/geo';
import { isOverdue, returnText } from '@/utils/loans';

const IMAGE_H = 340;
const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const me = useCurrentUser();
  const { coords } = useUserLocation();
  const { data: item, loading, error, retry } = useItem(id);
  const { data: outgoing } = useRequests('outgoing');
  const { data: incoming } = useRequests('incoming');
  const [sheetOpen, setSheetOpen] = useState(false);

  const isMine = item?.ownerId === me.id;
  const myRequest = outgoing?.find(
    (r) => r.itemId === id && (r.status === 'pending' || r.status === 'approved' || r.status === 'handed_out'),
  );
  const forThis = incoming?.filter((r) => r.itemId === id) ?? [];
  const pendingForMine = forThis.filter((r) => r.status === 'pending').length;
  const activeLoan = forThis.find((r) => r.status === 'handed_out');

  const BackButton = (
    <Pressable onPress={() => router.back()} style={[styles.round, { top: insets.top + 8, left: spacing.lg }]} hitSlop={8}>
      <Ionicons name="chevron-back" size={24} color={colors.text} />
    </Pressable>
  );

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.card }}>
        <Skeleton style={{ height: IMAGE_H, borderRadius: 0 }} />
        <View style={{ padding: spacing.xl, gap: spacing.md }}>
          <Skeleton style={{ height: 26, width: '70%' }} />
          <Skeleton style={{ height: 16, width: '40%' }} />
          <Skeleton style={{ height: 64, marginTop: spacing.lg }} />
          <Skeleton style={{ height: 80 }} />
        </View>
        {BackButton}
      </View>
    );
  }

  if (!item) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EmptyState
          icon={error ? 'cloud-offline-outline' : 'search-outline'}
          title={error ? 'Kunne ikke hente tingen' : 'Tingen findes ikke'}
          text={error ?? 'Den er måske blevet fjernet af ejeren.'}
          action={
            error ? (
              <Button title="Prøv igen" variant="secondary" onPress={retry} />
            ) : (
              <Button title="Tilbage" variant="secondary" onPress={() => router.back()} />
            )
          }
        />
        {BackButton}
      </View>
    );
  }

  const distance = formatDistance(distanceMeters(coords, item));
  const since = fromISODate(item.owner.memberSince.slice(0, 10));

  const submit = async (input: { startDate: string; endDate: string; message?: string }) => {
    try {
      await createRequest({ itemId: item.id, ...input });
    } catch (e) {
      Alert.alert('Kunne ikke sende', e instanceof Error ? e.message : undefined);
      throw e;
    }
  };


  return (
    <View style={{ flex: 1, backgroundColor: colors.card }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <ItemImage item={item} style={{ height: IMAGE_H }} />

        <View style={styles.body}>
          <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
            <CategoryPill category={item.category} />
            <View style={styles.distPill}>
              <Ionicons name="walk-outline" size={13} color={colors.textMuted} />
              <Text style={styles.distText}>{isMine ? 'Din ting' : `${distance} væk`}</Text>
            </View>
          </View>
          <Text style={[font.h1, { marginTop: spacing.md }]}>{item.title}</Text>

          {isMine && activeLoan && (
            <Pressable onPress={() => router.navigate('/requests')} style={styles.loanBox}>
              <Avatar user={activeLoan.borrower} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>Hos {activeLoan.borrower.firstName}</Text>
                <Text style={[font.small, isOverdue(activeLoan) && { color: colors.red, fontWeight: '600' }]}>
                  {returnText(activeLoan)}
                </Text>
              </View>
              <StatusBadge status="handed_out" overdue={isOverdue(activeLoan)} />
            </Pressable>
          )}

          {!isMine && (
            <View style={styles.owner}>
              <Avatar user={item.owner} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>{item.owner.name}</Text>
                <Text style={font.small}>
                  {item.owner.street ? `${item.owner.street} · ` : ''}Nabo siden {MONTHS[since.getMonth()]} {since.getFullYear()}
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.section}>Om tingen</Text>
          <Text style={[font.body, { color: '#374151', lineHeight: 23 }]}>
            {item.description || 'Ingen beskrivelse.'}
          </Text>

          {!isMine && (
            <>
              <Text style={styles.section}>Afhentning</Text>
              <View style={styles.pickup}>
                <Ionicons name="location" size={18} color={colors.primary} />
                <Text style={[font.body, { flex: 1 }]}>
                  {item.owner.street ? `Hentes på ${item.owner.street}` : 'Aftal afhentning med ejeren'} · ca. {distance} fra dig
                </Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {BackButton}

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        {isMine ? (
          <Button
            title={
              pendingForMine
                ? `Se ${pendingForMine} ${pendingForMine === 1 ? 'anmodning' : 'anmodninger'}`
                : 'Se udlån og anmodninger'
            }
            variant={pendingForMine ? 'primary' : 'ghost'}
            icon={pendingForMine ? 'mail-unread-outline' : 'swap-horizontal'}
            onPress={() => router.navigate('/requests')}
          />
        ) : myRequest ? (
          <Pressable style={styles.requested} onPress={() => router.navigate('/requests')}>
            <View style={{ flex: 1 }}>
              <Text style={font.h3}>
                {myRequest.status === 'handed_out' ? 'Du har den lige nu' : 'Du har anmodet om lån'}
              </Text>
              <Text style={font.small}>
                {myRequest.status === 'handed_out' ? returnText(myRequest) : dateRange(myRequest.startDate, myRequest.endDate)}
              </Text>
            </View>
            <StatusBadge status={myRequest.status} overdue={isOverdue(myRequest)} />
          </Pressable>
        ) : (
          <Button title="Anmod om lån" icon="calendar" onPress={() => setSheetOpen(true)} />
        )}
      </View>

      {sheetOpen && <RequestSheet item={item} onClose={() => setSheetOpen(false)} onSubmit={submit} />}
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  body: {
    marginTop: -28,
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: spacing.xl,
  },
  distPill: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  distText: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  loanBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
  },
  owner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
  },
  section: { ...font.tiny, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: spacing.xl, marginBottom: spacing.sm },
  pickup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  requested: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 52,
  },
});
