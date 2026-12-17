import { supabase } from '@/lib/supabase';
import { toISODate } from '@/utils/format';
import type { LoanRequestView, NewRequestInput, RequestStatus } from '@/types';
import { requireUserId } from './auth';
import { emit } from './events';
import { toError, toItem, toRequest, toUser } from './mappers';

export type RequestDirection = 'incoming' | 'outgoing';

const SELECT = `*,
  item:items!loan_requests_item_id_fkey(*),
  borrower:profiles!loan_requests_borrower_id_fkey(*),
  owner:profiles!loan_requests_owner_id_fkey(*)`;

type Row = Parameters<typeof toRequest>[0] & {
  item: Parameters<typeof toItem>[0] | null;
  borrower: Parameters<typeof toUser>[0] | null;
  owner: Parameters<typeof toUser>[0] | null;
};

const toView = (r: Row): LoanRequestView | null =>
  r.item && r.borrower && r.owner
    ? { ...toRequest(r), item: toItem(r.item), borrower: toUser(r.borrower), owner: toUser(r.owner) }
    : null;

// Things that need attention first, then newest.
const PRIORITY: Record<RequestStatus, number> = {
  pending: 0,
  handed_out: 1,
  approved: 2,
  returned: 3,
  declined: 4,
  cancelled: 5,
};

export async function getRequests(direction: RequestDirection): Promise<LoanRequestView[]> {
  const me = await requireUserId();
  const { data, error } = await supabase
    .from('loan_requests')
    .select(SELECT)
    .eq(direction === 'incoming' ? 'owner_id' : 'borrower_id', me)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw toError(error);
  return (data as Row[])
    .map(toView)
    .filter((r): r is LoanRequestView => r !== null)
    .sort((a, b) => PRIORITY[a.status] - PRIORITY[b.status]);
}

export async function getRequest(id: string): Promise<LoanRequestView | null> {
  const { data, error } = await supabase.from('loan_requests').select(SELECT).eq('id', id).maybeSingle();
  if (error) throw toError(error);
  return data ? toView(data as Row) : null;
}

export async function createRequest(input: NewRequestInput): Promise<LoanRequestView> {
  const me = await requireUserId();
  const { data: item, error: itemError } = await supabase
    .from('items')
    .select('owner_id')
    .eq('id', input.itemId)
    .single();
  if (itemError) throw toError(itemError);

  const { data, error } = await supabase
    .from('loan_requests')
    .insert({
      item_id: input.itemId,
      owner_id: item.owner_id, // the database sets this from the item; sent for typing only
      borrower_id: me,
      start_date: input.startDate,
      end_date: input.endDate,
      message: input.message ?? null,
    })
    .select(SELECT)
    .single();
  if (error) throw toError(error);
  emit('requests');
  const view = toView(data as Row);
  if (!view) throw new Error('Kunne ikke hente anmodningen');
  return view;
}

/**
 * Move a request along its lifecycle. The database enforces who may do what:
 *   owner:    pending → approved/declined, approved → handed_out/declined, handed_out → returned
 *   borrower: pending/approved → cancelled
 */
export async function updateRequestStatus(id: string, status: RequestStatus): Promise<LoanRequestView> {
  const { data, error } = await supabase.from('loan_requests').update({ status }).eq('id', id).select(SELECT).single();
  if (error) throw toError(error);
  emit('requests');
  const view = toView(data as Row);
  if (!view) throw new Error('Kunne ikke hente anmodningen');
  return view;
}

/** Counts for the profile screen and tab badge. */
export async function getRequestStats() {
  const me = await requireUserId();
  const { data, error } = await supabase
    .from('loan_requests')
    .select('owner_id, borrower_id, status, end_date');
  if (error) throw toError(error);
  const today = toISODate(new Date());
  const done = (s: RequestStatus) => s === 'handed_out' || s === 'returned';
  return {
    lent: data.filter((r) => r.owner_id === me && done(r.status)).length,
    borrowed: data.filter((r) => r.borrower_id === me && done(r.status)).length,
    pendingIncoming: data.filter((r) => r.owner_id === me && r.status === 'pending').length,
    overdueIncoming: data.filter((r) => r.owner_id === me && r.status === 'handed_out' && r.end_date < today).length,
  };
}
