import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, font, radius, spacing } from '@/theme';
import type { Category, Item, ItemWithOwner } from '@/types';
import { categoryIcon, categoryLabel } from '@/utils/categories';

export function ItemImage({
  item,
  style,
  showCategory,
}: {
  item: Pick<Item, 'imageUrl' | 'category'>;
  style?: StyleProp<ViewStyle>;
  showCategory?: boolean;
}) {
  return (
    <View style={[styles.imageWrap, style]}>
      <Ionicons name={categoryIcon(item.category)} size={28} color={colors.textFaint} style={styles.placeholderIcon} />
      {item.imageUrl && (
        <Image source={{ uri: item.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      )}
      {showCategory && (
        <View style={styles.catBadge}>
          <Ionicons name={categoryIcon(item.category)} size={13} color={colors.primaryDark} />
        </View>
      )}
    </View>
  );
}

export function CategoryPill({ category }: { category: Category }) {
  return (
    <View style={styles.pill}>
      <Ionicons name={categoryIcon(category)} size={13} color={colors.primaryDark} />
      <Text style={styles.pillText}>{categoryLabel(category)}</Text>
    </View>
  );
}

export function ItemRow({
  item,
  onPress,
  right,
  meta,
}: {
  item: ItemWithOwner;
  onPress?: () => void;
  right?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
      <ItemImage item={item} style={styles.rowImage} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={font.h3} numberOfLines={1}>
          {item.title}
        </Text>
        <CategoryPill category={item.category} />
        {meta}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={20} color={colors.textFaint} />}
    </Pressable>
  );
}

/** Round green map pin with a category icon. */
export function MapPin({ category, selected, mine }: { category: Category; selected?: boolean; mine?: boolean }) {
  const size = selected ? 46 : 36;
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        style={[
          styles.pin,
          { width: size, height: size, borderRadius: size / 2 },
          mine && { backgroundColor: colors.card, borderColor: colors.primary },
          selected && { backgroundColor: colors.primaryDark, borderColor: '#fff' },
        ]}
      >
        <Ionicons
          name={categoryIcon(category)}
          size={selected ? 22 : 17}
          color={mine && !selected ? colors.primary : '#fff'}
        />
      </View>
      <View style={[styles.pinTip, selected && { borderTopColor: colors.primaryDark }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrap: {
    backgroundColor: '#EEF0ED',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: { position: 'absolute' },
  catBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.pill,
  },
  pillText: { fontSize: 12, fontWeight: '600', color: colors.primaryDark },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  rowImage: { width: 72, height: 72, borderRadius: radius.md },
  pin: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  pinTip: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.primary,
  },
});
