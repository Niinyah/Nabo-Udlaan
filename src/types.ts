export type Category =
  | 'vaerktoej'
  | 'have'
  | 'friluft'
  | 'transport'
  | 'hjem'
  | 'fest';

export type User = {
  id: string;
  name: string;
  firstName: string;
  street: string;
  avatarColor: string;
  memberSince: string; // ISO datetime
};

export type Item = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: Category;
  imageUrl: string | null;
  latitude: number;
  longitude: number;
  createdAt: string; // ISO datetime
};

/**
 * pending → approved → handed_out → returned
 * pending → declined | cancelled, approved → cancelled
 */
export type RequestStatus = 'pending' | 'approved' | 'declined' | 'cancelled' | 'handed_out' | 'returned';

export type LoanRequest = {
  id: string;
  itemId: string;
  borrowerId: string;
  ownerId: string;
  startDate: string; // yyyy-mm-dd
  endDate: string; // yyyy-mm-dd
  message: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  handedOutAt: string | null;
  returnedAt: string | null;
};

/** A request joined with the item and both parties, ready for display. */
export type LoanRequestView = LoanRequest & {
  item: Item;
  borrower: User;
  owner: User;
};

export type ItemWithOwner = Item & { owner: User };

export type NewItemInput = {
  title: string;
  description: string;
  category: Category;
  /** Local file URI from the image picker; uploaded to storage on create. */
  imageUri: string | null;
  latitude: number;
  longitude: number;
};

export type NewRequestInput = {
  itemId: string;
  startDate: string;
  endDate: string;
  message?: string;
};
