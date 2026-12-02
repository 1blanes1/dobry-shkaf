export type ListingExchangeType = 'free' | 'points' | 'barter';

export type ListingCondition =
  | 'new-with-tag'
  | 'excellent'
  | 'good'
  | 'used';

export type ListingStatus =
  | 'draft'
  | 'pending'
  | 'active'
  | 'completed'
  | 'rejected'
  | 'blocked'
  | 'archived';

export interface Listing {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  size?: string;
  condition: ListingCondition;
  images?: string[];
  exchangeType?: ListingExchangeType;
  pointsCost?: number;
  status?: ListingStatus;
  rejectionReason?: string;
  city: string;
  userId: string;
  ownerName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateListingDto {
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  size?: string;
  condition: ListingCondition;
  images?: string[];
  exchangeType?: ListingExchangeType;
  pointsCost?: number;
  status?: 'draft' | 'pending';
  city: string;
}

export type UpdateListingDto = Partial<CreateListingDto>;

/** Объявление в том виде, как его отдаёт сервер (docs/openapi.yaml, схема Listing) */
export interface ApiListing {
  id: number;
  title: string;
  description: string;
  category_id: number | null;
  category: string | null;
  subcategory_id: number | null;
  subcategory: string | null;
  size: string;
  condition?: ListingCondition;
  city: string;
  deal_type: ListingExchangeType;
  price_points: number | null;
  photos: string[];
  status: ListingStatus;
  owner_id: number;
  owner_name: string;
  created_at: string;
  rejection_reason?: string;
}

export interface ApiCategory {
  id: number;
  slug: string;
  name: string;
  subcategories: { id: number; name: string }[];
}
