import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Button, Card, Skeleton } from '@/components/ui';
import { useAuth, useCurrentUser } from '@/context/AuthContext';
import { useItems, useRequestStats } from '@/hooks/data';
import { colors, font, spacing } from '@/theme';
import { fromISODate } from '@/utils/format';

const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];

export default function ProfileScreen() {
  const me = useCurrentUser();
  const { logout } = useAuth();
  const { data: items } = useItems({ ownerId: me.id });
  const { data: stats } = useRequestStats();
  const [loggingOut, setLoggingOut] = useState(false);

  const since = fromISODate(me.memberSince.slice(0, 10));

  const confirmLogout = () =>
    Alert.alert('Log ud?', 'Du kan altid logge ind igen.', [
      { text: 'Annuller', style: 'cancel' },
      {
        text: 'Log ud',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await logout();
          } catch (e) {
            setLoggingOut(false);
            Alert.alert('Kunne ikke logge ud', e instanceof Error ? e.message : undefined);
          }
        },
      },
    ]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Avatar user={me} size={92} />
          <Text style={[font.h2, { marginTop: spacing.md }]}>{me.name}</Text>
          <View style={styles.loc}>
            <Ionicons name="location-outline" size={15} color={colors.textMuted} />
            <Text style={font.small}>
              {me.street ? `${me.street} · ` : ''}Nabo siden {MONTHS[since.getMonth()]} {since.getFullYear()}
            </Text>
          </View>
        </View>

        <Card style={styles.stats}>
          <Stat label="Mine ting" value={items?.length} />
          <View style={styles.vr} />
          <Stat label="Udlånt" value={stats?.lent} />
          <View style={styles.vr} />
          <Stat label="Lånt" value={stats?.borrowed} />
        </Card>

        <Button title="Log ud" variant="danger" icon="log-out-outline" onPress={confirmLogout} loading={loggingOut} />
        <Text style={[font.tiny, { textAlign: 'center', color: colors.textFaint }]}>Naboudlån · version 1.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value?: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      {value === undefined ? (
        <Skeleton style={{ width: 28, height: 26 }} />
      ) : (
        <Text style={styles.statValue}>{value}</Text>
      )}
      <Text style={font.small}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  head: { alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.sm },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  stats: { flexDirection: 'row', paddingVertical: spacing.lg },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.text },
  vr: { width: 1, backgroundColor: colors.divider },
});
