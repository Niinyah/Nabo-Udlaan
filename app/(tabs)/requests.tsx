import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RequestCard } from '@/components/RequestCard';
import { Button, EmptyState, ListSkeleton, ScreenTitle, SegmentedControl } from '@/components/ui';
import { useRequests } from '@/hooks/data';
import { updateRequestStatus, type RequestDirection } from '@/services';
import { colors, spacing } from '@/theme';
import type { LoanRequestView, RequestStatus } from '@/types';
import { isOverdue } from '@/utils/loans';

/** Steps that deserve a "are you sure?" before they happen. */
function confirmText(r: LoanRequestView, status: RequestStatus): { title: string; body: string; cta: string; destructive?: boolean } | null {
  const item = r.item.title.toLowerCase();
  switch (status) {
    case 'handed_out':
      return { title: 'Udleveret?', body: `Bekræft at ${r.borrower.firstName} har fået ${item}.`, cta: 'Ja, udleveret' };
    case 'returned':
      return { title: 'Afleveret?', body: `Bekræft at du har fået ${item} tilbage fra ${r.borrower.firstName}.`, cta: 'Ja, jeg har den' };
    case 'declined':
      return r.status === 'approved'
        ? { title: 'Aflys lånet?', body: `${r.borrower.firstName} kan se under Anmodninger, at lånet er aflyst.`, cta: 'Aflys', destructive: true }
        : null;
    case 'cancelled':
      return { title: 'Annuller?', body: `${r.owner.firstName} kan se, at du ikke skal låne ${item} alligevel.`, cta: 'Annuller lånet', destructive: true };
    default:
      return null;
  }
}

export default function RequestsScreen() {
  const [tab, setTab] = useState<RequestDirection>('incoming');
  const incoming = useRequests('incoming');
  const outgoing = useRequests('outgoing');
  const q = tab === 'incoming' ? incoming : outgoing;
  const [busy, setBusy] = useState<{ id: string; status: RequestStatus } | null>(null);

  const needsAction = (incoming.data ?? []).filter((r) => r.status === 'pending' || isOverdue(r)).length;
  const outgoingActive = (outgoing.data ?? []).filter((r) => r.status === 'approved' || r.status === 'handed_out').length;

  const run = async (r: LoanRequestView, status: RequestStatus) => {
    setBusy({ id: r.id, status });
    try {
      await updateRequestStatus(r.id, status);
      Haptics.notificationAsync(
        status === 'declined' || status === 'cancelled'
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
    } catch (e) {
      Alert.alert('Det lykkedes ikke', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const onUpdate = (r: LoanRequestView, status: RequestStatus) => {
    const c = confirmText(r, status);
    if (!c) return run(r, status);
    Alert.alert(c.title, c.body, [
      { text: 'Fortryd', style: 'cancel' },
      { text: c.cta, style: c.destructive ? 'destructive' : 'default', onPress: () => run(r, status) },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScreenTitle title="Anmodninger" />
      <View style={styles.segment}>
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'incoming', label: 'Indgående', badge: needsAction },
            { value: 'outgoing', label: 'Udgående', badge: outgoingActive },
          ]}
        />
      </View>
      {q.loading ? (
        <View style={styles.list}>
          <ListSkeleton rows={3} />
        </View>
      ) : q.error && !q.data ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Kunne ikke hente anmodninger"
          text={q.error}
          action={<Button title="Prøv igen" variant="secondary" onPress={q.retry} />}
        />
      ) : (
        <FlatList
          data={q.data}
          keyExtractor={(r) => r.id}
          contentContainerStyle={[styles.list, { flexGrow: 1 }]}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <RequestCard
              request={item}
              direction={tab}
              busy={busy?.id === item.id ? busy.status : null}
              onUpdate={(s) => onUpdate(item, s)}
            />
          )}
          ListEmptyComponent={
            tab === 'incoming' ? (
              <EmptyState
                icon="mail-open-outline"
                title="Ingen anmodninger endnu"
                text="Når en nabo vil låne en af dine ting, dukker det op her."
              />
            ) : (
              <EmptyState
                icon="paper-plane-outline"
                title="Du har ikke spurgt om noget endnu"
                text="Find en ting på kortet og tryk “Anmod om lån”."
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  segment: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xxl },
});
