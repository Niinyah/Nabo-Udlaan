import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryPill, ItemImage, MapPin } from '@/components/items';
import { Avatar, Chip } from '@/components/ui';
import { useCurrentUser } from '@/context/AuthContext';
import { useUserLocation } from '@/context/LocationContext';
import { useItems } from '@/hooks/data';
import { colors, font, radius, shadow, shadowStrong, spacing } from '@/theme';
import type { Category, ItemWithOwner } from '@/types';
import { CATEGORIES } from '@/utils/categories';
import { distanceMeters, formatDistance } from '@/utils/geo';

const DELTA = { latitudeDelta: 0.018, longitudeDelta: 0.018 };

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const me = useCurrentUser();
  const { coords, source } = useUserLocation();
  const [category, setCategory] = useState<Category | null>(null);
  const { data: items, loading } = useItems({
    category,
    near: { latitude: coords.latitude, longitude: coords.longitude, radiusKm: 3 },
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<MapView>(null);

  const selected = useMemo(() => items?.find((i) => i.id === selectedId) ?? null, [items, selectedId]);

  // Slide the preview card up each time a pin is selected.
  const [cardAnim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!selected) return;
    cardAnim.setValue(0);
    Animated.spring(cardAnim, { toValue: 1, useNativeDriver: true, friction: 9, tension: 70 }).start();
  }, [selected, cardAnim]);

  // Center on the user once their location is known.
  useEffect(() => {
    mapRef.current?.animateToRegion({ ...coords, ...DELTA }, 600);
  }, [coords]);

  const select = (it: ItemWithOwner) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedId(it.id);
    mapRef.current?.animateToRegion(
      { latitude: it.latitude - 0.0025, longitude: it.longitude, ...DELTA },
      400,
    );
  };

  const count = items?.length ?? 0;

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...coords, ...DELTA }}
        showsUserLocation={source === 'device'}
        showsPointsOfInterests={false}
        showsCompass={false}
        onPress={(e) => {
          if (e.nativeEvent.action !== 'marker-press') setSelectedId(null);
        }}
      >
        {source === 'fallback' && (
          <Marker coordinate={coords} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={styles.meDot} />
          </Marker>
        )}
        {items?.map((it) => {
          const isSel = it.id === selectedId;
          return (
            <Marker
              key={`${it.id}-${isSel ? 1 : 0}`}
              coordinate={{ latitude: it.latitude, longitude: it.longitude }}
              anchor={{ x: 0.5, y: 1 }}
              onPress={(e) => {
                e.stopPropagation();
                select(it);
              }}
              zIndex={isSel ? 10 : 1}
              tracksViewChanges={false}
            >
              <MapPin category={it.category} selected={isSel} mine={it.ownerId === me.id} />
            </Marker>
          );
        })}
      </MapView>

      {/* Soft scrim so the status bar stays readable over the map */}
      <View pointerEvents="none" style={[styles.scrim, { height: insets.top + 4 }]} />

      {/* Top overlay: header + category chips */}
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="leaf" size={18} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Ting i nærheden</Text>
            <Text style={font.small}>
              {source === 'device' ? 'Inden for 3 km af dig' : 'Nørrebro, København'}
            </Text>
          </View>
          <View style={styles.countPill}>
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={styles.countText}>{count} ting</Text>
            )}
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip label="Alle" selected={!category} onPress={() => setCategory(null)} elevated />
          {CATEGORIES.map((c) => (
            <Chip
              key={c.key}
              label={c.label}
              icon={c.icon}
              selected={category === c.key}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setSelectedId(null);
                setCategory(category === c.key ? null : c.key);
              }}
              elevated
            />
          ))}
        </ScrollView>
      </View>

      {/* Recenter button */}
      <Pressable
        style={[styles.locate, shadow]}
        onPress={() => mapRef.current?.animateToRegion({ ...coords, ...DELTA }, 500)}
      >
        <Ionicons name="navigate" size={20} color={colors.primary} />
      </Pressable>

      {/* Empty category hint */}
      {!loading && count === 0 && (
        <View style={styles.emptyHint}>
          <Text style={font.small}>
            {category ? 'Ingen ting i denne kategori i nærheden' : 'Ingen ting inden for 3 km endnu'}
          </Text>
        </View>
      )}

      {/* Preview card */}
      {selected && (
        <Animated.View
          style={[
            styles.cardWrap,
            {
              opacity: cardAnim,
              transform: [{ translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [220, 0] }) }],
            },
          ]}
        >
          <Pressable style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]} onPress={() => router.push(`/item/${selected.id}`)}>
            <ItemImage item={selected} style={styles.cardImage} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={font.h3} numberOfLines={1}>
                {selected.title}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                <CategoryPill category={selected.category} />
                <View style={styles.dist}>
                  <Ionicons name="walk-outline" size={13} color={colors.textMuted} />
                  <Text style={font.small}>{formatDistance(distanceMeters(coords, selected))}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Avatar user={selected.owner} size={20} />
                <Text style={font.small} numberOfLines={1}>
                  {selected.ownerId === me.id ? 'Din ting' : selected.owner.firstName}
                </Text>
              </View>
            </View>
            <View style={styles.cardArrow}>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, gap: spacing.sm },
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: 'rgba(255,255,255,0.82)' },
  header: {
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...shadow,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  countPill: {
    minWidth: 60,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
  chips: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.sm },
  locate: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 150,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHint: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    ...shadow,
  },
  meDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: '#fff',
    ...shadow,
  },
  cardWrap: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.md,
    ...shadowStrong,
  },
  cardImage: { width: 88, height: 88, borderRadius: radius.lg },
  dist: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  cardArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
