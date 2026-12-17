import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LocationProvider } from '@/context/LocationContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, font, spacing } from '@/theme';

function RootNavigator() {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <View style={styles.splash}>
        <View style={styles.logo}>
          <Ionicons name="leaf" size={34} color={colors.primary} />
        </View>
        <ActivityIndicator color="#fff" style={{ marginTop: spacing.xl }} />
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="item/[id]" />
        <Stack.Screen name="item-new" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}

function MissingConfig() {
  return (
    <View style={[styles.splash, { backgroundColor: colors.bg, padding: spacing.xl }]}>
      <Ionicons name="construct-outline" size={40} color={colors.primary} />
      <Text style={[font.h2, { marginTop: spacing.md, textAlign: 'center' }]}>Supabase er ikke sat op</Text>
      <Text style={[font.body, { color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm }]}>
        Kopiér .env.example til .env.local, udfyld EXPO_PUBLIC_SUPABASE_URL og EXPO_PUBLIC_SUPABASE_KEY, og genstart
        Expo.
      </Text>
    </View>
  );
}

export default function RootLayout() {
  if (!isSupabaseConfigured) return <MissingConfig />;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LocationProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </LocationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
