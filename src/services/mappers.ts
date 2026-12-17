import type { Tables } from '@/lib/database.types';
import type { Category, Item, LoanRequest, User } from '@/types';

export function toUser(p: Tables<'profiles'>): User {
  return {
    id: p.id,
    name: p.name,
    firstName: p.name.split(' ')[0] || p.name,
    street: p.street,
    avatarColor: p.avatar_color,
    memberSince: p.created_at,
  };
}

export function toItem(i: Tables<'items'>): Item {
  return {
    id: i.id,
    ownerId: i.owner_id,
    title: i.title,
    description: i.description,
    category: i.category as Category,
    imageUrl: i.image_url,
    latitude: i.latitude,
    longitude: i.longitude,
    createdAt: i.created_at,
  };
}

export function toRequest(r: Tables<'loan_requests'>): LoanRequest {
  return {
    id: r.id,
    itemId: r.item_id,
    borrowerId: r.borrower_id,
    ownerId: r.owner_id,
    startDate: r.start_date,
    endDate: r.end_date,
    message: r.message,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    handedOutAt: r.handed_out_at,
    returnedAt: r.returned_at,
  };
}

/** Turn Supabase errors into a readable Danish message. */
export function toError(e: unknown): Error {
  const msg = typeof e === 'object' && e && 'message' in e ? String(e.message) : 'Noget gik galt';
  if (/invalid login credentials/i.test(msg)) return new Error('Forkert e-mail eller adgangskode');
  if (/user already registered/i.test(msg)) return new Error('Der findes allerede en konto med den e-mail');
  if (/network request failed|fetch failed/i.test(msg)) return new Error('Ingen forbindelse. Prøv igen');
  return new Error(msg); // our own database messages are already in Danish
}
