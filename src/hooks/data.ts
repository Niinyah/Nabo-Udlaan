import { getItem, getItems, getRequests, getRequestStats, type ItemFilter, type RequestDirection } from '@/services';
import { useQuery } from './useQuery';

export function useItems(filter: ItemFilter = {}) {
  const near = filter.near;
  return useQuery(
    () => getItems(filter),
    [filter.category, filter.ownerId, near?.latitude, near?.longitude, near?.radiusKm],
    ['items'],
  );
}

export function useItem(id: string | undefined) {
  return useQuery(() => (id ? getItem(id) : Promise.resolve(null)), [id], ['items']);
}

export function useRequests(direction: RequestDirection) {
  return useQuery(() => getRequests(direction), [direction], ['requests', 'items']);
}

export function useRequestStats() {
  return useQuery(() => getRequestStats(), [], ['requests']);
}
