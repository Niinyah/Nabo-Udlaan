import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Category } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const CATEGORIES: { key: Category; label: string; icon: IconName }[] = [
  { key: 'vaerktoej', label: 'Værktøj', icon: 'hammer-outline' },
  { key: 'have', label: 'Have', icon: 'leaf-outline' },
  { key: 'friluft', label: 'Friluft', icon: 'bonfire-outline' },
  { key: 'transport', label: 'Transport', icon: 'bicycle-outline' },
  { key: 'hjem', label: 'Hjem', icon: 'home-outline' },
  { key: 'fest', label: 'Fest', icon: 'musical-notes-outline' },
];

export function categoryLabel(c: Category) {
  return CATEGORIES.find((x) => x.key === c)?.label ?? c;
}

export function categoryIcon(c: Category): IconName {
  return CATEGORIES.find((x) => x.key === c)?.icon ?? 'cube-outline';
}
