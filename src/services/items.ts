import { File } from 'expo-file-system';
import { ITEM_IMAGES_BUCKET, supabase } from '@/lib/supabase';
import type { Category, ItemWithOwner, NewItemInput } from '@/types';
import { requireUserId } from './auth';
import { emit } from './events';
import { toError, toItem, toUser } from './mappers';

export type ItemFilter = {
  category?: Category | null;
  ownerId?: string;
  /** Only items within roughly `radiusKm` of this point. */
  near?: { latitude: number; longitude: number; radiusKm: number };
};

// Fetch each item together with its owner's profile (a join through owner_id).
const SELECT = '*, owner:profiles!items_owner_id_fkey(*)';

type Row = Parameters<typeof toItem>[0] & { owner: Parameters<typeof toUser>[0] | null };

const withOwner = (row: Row): ItemWithOwner => {
  if (!row.owner) throw new Error('Ejeren findes ikke');
  return { ...toItem(row), owner: toUser(row.owner) };
};

export async function getItems(filter: ItemFilter = {}): Promise<ItemWithOwner[]> {
  let q = supabase.from('items').select(SELECT).order('created_at', { ascending: false }).limit(300);
  if (filter.category) q = q.eq('category', filter.category);
  if (filter.ownerId) q = q.eq('owner_id', filter.ownerId);
  if (filter.near) {
    // A simple box around the point: 1° latitude ≈ 111 km.
    const { latitude, longitude, radiusKm } = filter.near;
    const dLat = radiusKm / 111;
    const dLon = radiusKm / (111 * Math.cos((latitude * Math.PI) / 180));
    q = q
      .gte('latitude', latitude - dLat)
      .lte('latitude', latitude + dLat)
      .gte('longitude', longitude - dLon)
      .lte('longitude', longitude + dLon);
  }
  const { data, error } = await q;
  if (error) throw toError(error);
  return (data as Row[]).map(withOwner);
}

export async function getItem(id: string): Promise<ItemWithOwner | null> {
  const { data, error } = await supabase.from('items').select(SELECT).eq('id', id).maybeSingle();
  if (error) throw toError(error);
  return data ? withOwner(data as Row) : null;
}

/** Upload a photo from the phone to Supabase Storage and return its public URL. */
async function uploadImage(userId: string, uri: string): Promise<string> {
  const path = `${userId}/${Date.now()}.jpg`; // each user has their own folder
  const bytes = await new File(uri).arrayBuffer();
  const { error } = await supabase.storage.from(ITEM_IMAGES_BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
  if (error) throw toError(error);
  return supabase.storage.from(ITEM_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function createItem(input: NewItemInput): Promise<ItemWithOwner> {
  const userId = await requireUserId();
  const imageUrl = input.imageUri ? await uploadImage(userId, input.imageUri) : null;
  const { data, error } = await supabase
    .from('items')
    .insert({
      owner_id: userId,
      title: input.title,
      description: input.description,
      category: input.category,
      image_url: imageUrl,
      latitude: input.latitude,
      longitude: input.longitude,
    })
    .select(SELECT)
    .single();
  if (error) throw toError(error);
  emit('items');
  return withOwner(data as Row);
}
