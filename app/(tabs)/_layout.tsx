import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useRequestStats } from '@/hooks/data';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, active, color, focused }: { name: IconName; active: IconName; color: ColorValue; focused: boolean }) {
  return <Ionicons name={focused ? active : name} size={24} color={color as string} />;
}

/** Outline icon normally, filled icon on the active tab. */
const icon = (name: IconName, active: IconName) =>
  function Icon(props: { color: ColorValue; focused: boolean }) {
    return <TabIcon name={name} active={active} {...props} />;
  };

export default function TabsLayout() {
  const { data: stats } = useRequestStats();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.divider },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Kort', tabBarIcon: icon('map-outline', 'map') }} />
      <Tabs.Screen name="mine" options={{ title: 'Mine ting', tabBarIcon: icon('cube-outline', 'cube') }} />
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Anmodninger',
          tabBarIcon: icon('swap-horizontal-outline', 'swap-horizontal'),
          tabBarBadge: (stats?.pendingIncoming ?? 0) + (stats?.overdueIncoming ?? 0) || undefined,
          tabBarBadgeStyle: { backgroundColor: colors.primary, fontSize: 11 },
        }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  );
}
