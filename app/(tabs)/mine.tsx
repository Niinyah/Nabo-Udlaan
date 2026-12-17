import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ItemRow } from '@/components/items';
import { Button, EmptyState, ListSkeleton, ScreenTitle } from '@/components/ui';
import { useCurrentUser } from '@/context/AuthContext';
import { useItems, useRequests } from '@/hooks/data';
import { colors, font, radius, shadow, spacing } from '@/theme';
import type { LoanRequestView } from '@/types';
import { shortDate } from '@/utils/format';
import { isOverdue, returnText } from '@/utils/loans';

type ItemState = { pending: number; lent?: LoanRequestView; reserved?: LoanRequestView };

function ItemStatus({ s }: { s?: ItemState }) {
  if (s?.lent) {
    const late = isOverdue(s.lent);
    return (
      <Text style={[styles.meta, { color: late ? colors.red : colors.blue }]} numberOfLines={1}>
        ● Hos {s.lent.borrower.firstName} · {returnText(s.lent).toLowerCase()}
      </Text>
    );
  }
  if (s?.pending) {
    return (
      <Text style={[styles.meta, { color: colors.amber }]}>
        ● {s.pending} {s.pending === 1 ? 'ny anmodning' : 'nye anmodninger'}
      </Text>
    );
  }
  if (s?.reserved) {
    return (
      <Text style={[styles.meta, { color: colors.primaryDark }]} numberOfLines={1}>
        ● Reserveret af {s.reserved.borrower.firstName} fra {shortDate(s.reserved.startDate)}
      </Text>
    );
  }
  return <Text style={[styles.meta, { color: colors.primary }]}>● Ledig</Text>;
}

export default function MyItemsScreen() {
  const me = useCurrentUser();
  const { data: items, loading, refreshing, refresh, error, retry } = useItems({ ownerId: me.id });
  const { data: incoming } = useRequests('incoming');

  const statusByItem = useMemo(() => {
    const map: Record<string, ItemState> = {};
    incoming?.forEach((r) => {
      const s = (map[r.itemId] ??= { pending: 0 });
      if (r.status === 'pending') s.pending++;
      if (r.status === 'handed_out') s.lent = r;
      if (r.status === 'approved' && (!s.reserved || r.startDate < s.reserved.startDate)) s.reserved = r;
    });
    return map;
  }, [incoming]);

  const openNew = () => router.push('/item-new');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScreenTitle
        title="Mine ting"
        subtitle={items ? `${items.length} ting deles med naboerne` : ' '}
        right={
          <Pressable onPress={openNew} style={({ pressed }) => [styles.add, pressed && { opacity: 0.85 }]}>
            <Ionicons name="add" size={26} color="#fff" />
          </Pressable>
        }
      />
      {loading ? (
        <View style={styles.list}>
          <ListSkeleton rows={3} />
        </View>
      ) : error && !items ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Kunne ikke hente dine ting"
          text={error}
          action={<Button title="Prøv igen" variant="secondary" onPress={retry} />}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={[styles.list, { flexGrow: 1 }]}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => {
            return (
              <View style={shadow}>
                <ItemRow
                  item={item}
                  onPress={() => router.push(`/item/${item.id}`)}
                  meta={<ItemStatus s={statusByItem[item.id]} />}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="cube-outline"
              title="Du deler ingen ting endnu"
              text="Har du en boremaskine, en stige eller et telt, der mest står i skabet? Del den med naboerne."
              action={<Button title="Tilføj din første ting" icon="add" onPress={openNew} />}
            />
          }
          ListFooterComponent={
            items && items.length > 0 ? (
              <Pressable onPress={openNew} style={styles.footer}>
                <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                <Text style={[font.body, { color: colors.primary, fontWeight: '600' }]}>Tilføj en ting mere</Text>
              </Pressable>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  add: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  meta: { fontSize: 13, fontWeight: '600' },
  footer: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 56,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
});
