import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin } from '@/components/items';
import { Button, Chip } from '@/components/ui';
import { useUserLocation } from '@/context/LocationContext';
import { createItem } from '@/services';
import { colors, font, radius, spacing } from '@/theme';
import type { Category } from '@/types';
import { CATEGORIES } from '@/utils/categories';

export default function NewItemScreen() {
  const insets = useSafeAreaInsets();
  const { coords, source, ready } = useUserLocation();
  const [image, setImage] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const canSave = title.trim().length > 1 && !!category && !saving;

  const pickFrom = async (from: 'camera' | 'library') => {
    try {
      if (from === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Ingen adgang til kamera', 'Du kan give adgang under Indstillinger.');
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      };
      const res =
        from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (!res.canceled && res.assets[0]) setImage(res.assets[0].uri);
    } catch {
      Alert.alert('Kameraet er ikke tilgængeligt', 'Vælg et billede fra dit bibliotek i stedet.');
    }
  };

  const choosePhoto = () => {
    const options = ['Tag billede', 'Vælg fra bibliotek', 'Annuller'];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: 2 }, (i) => {
        if (i === 0) pickFrom('camera');
        if (i === 1) pickFrom('library');
      });
    } else {
      Alert.alert('Tilføj billede', undefined, [
        { text: options[0], onPress: () => pickFrom('camera') },
        { text: options[1], onPress: () => pickFrom('library') },
        { text: options[2], style: 'cancel' },
      ]);
    }
  };

  const save = async () => {
    if (!category) return;
    setSaving(true);
    try {
      const item = await createItem({
        title: title.trim(),
        description: description.trim() || 'Ingen beskrivelse endnu.',
        category,
        imageUri: image,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setCreatedId(item.id);
    } catch (e) {
      Alert.alert('Kunne ikke gemme', e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  if (createdId) {
    return (
      <View style={[styles.success, { paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={48} color="#fff" />
          </View>
          <Text style={[font.h1, { textAlign: 'center' }]}>Din ting er delt!</Text>
          <Text style={[font.body, { textAlign: 'center', color: colors.textMuted, paddingHorizontal: spacing.xl }]}>
            “{title.trim()}” er nu synlig på kortet for dine naboer på Nørrebro.
          </Text>
        </View>
        <View style={{ gap: spacing.sm }}>
          <Button
            title="Se på kortet"
            icon="map"
            onPress={() => router.dismissTo('/')}
          />
          <Button title="Færdig" variant="secondary" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.card }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.cancel}>Annuller</Text>
        </Pressable>
        <Text style={font.h3}>Ny ting</Text>
        <View style={{ width: 70 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={choosePhoto} style={[styles.photo, image && { borderWidth: 0 }]}>
            {image ? (
              <>
                <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                <View style={styles.photoEdit}>
                  <Ionicons name="camera" size={16} color="#fff" />
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Skift billede</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.photoIcon}>
                  <Ionicons name="camera" size={28} color={colors.primary} />
                </View>
                <Text style={[font.h3, { color: colors.primaryDark }]}>Tilføj billede</Text>
                <Text style={font.small}>Tag et billede eller vælg fra biblioteket</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.label}>Titel</Text>
          <TextInput
            style={styles.input}
            placeholder="F.eks. Boremaskine"
            placeholderTextColor={colors.textFaint}
            value={title}
            onChangeText={setTitle}
            maxLength={40}
          />

          <Text style={styles.label}>Beskrivelse</Text>
          <TextInput
            style={[styles.input, { minHeight: 96, paddingTop: spacing.md, textAlignVertical: 'top' }]}
            placeholder="Hvad kan den, og er der noget naboen skal vide?"
            placeholderTextColor={colors.textFaint}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={styles.label}>Kategori</Text>
          <View style={styles.cats}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c.key}
                label={c.label}
                icon={c.icon}
                selected={category === c.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setCategory(c.key);
                }}
              />
            ))}
          </View>

          <Text style={styles.label}>Placering</Text>
          <View style={styles.locCard}>
            <MapView
              style={styles.miniMap}
              region={{ ...coords, latitudeDelta: 0.006, longitudeDelta: 0.006 }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              pointerEvents="none"
            >
              <Marker coordinate={coords} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false}>
                <MapPin category={category ?? 'vaerktoej'} />
              </Marker>
            </MapView>
            <View style={styles.locRow}>
              <Ionicons
                name={source === 'device' ? 'navigate' : 'location-outline'}
                size={16}
                color={colors.primary}
              />
              <Text style={[font.small, { flex: 1, color: colors.text }]}>
                {!ready
                  ? 'Finder din placering…'
                  : source === 'device'
                    ? 'Bruger din nuværende placering'
                    : 'Bruger Nørrebro, København'}
              </Text>
            </View>
          </View>
          <Text style={[font.small, { marginTop: spacing.sm }]}>
            Tingen vises på kortet der, hvor du er nu.
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <Button title="Del med naboerne" icon="leaf" onPress={save} loading={saving} disabled={!canSave} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    height: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  cancel: { fontSize: 16, color: colors.primary, fontWeight: '600', width: 70 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  photo: {
    height: 210,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  photoIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  photoEdit: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  label: { ...font.tiny, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: spacing.xl, marginBottom: spacing.sm },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  locCard: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  miniMap: { height: 130 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: spacing.md, backgroundColor: colors.card },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  success: { flex: 1, backgroundColor: colors.card, padding: spacing.xl },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
});
