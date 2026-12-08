import { http } from '../../shared/api/http.ts';
import type {
  ApiCategory,
  ApiListing,
  CreateListingDto,
  Listing,
  UpdateListingDto,
} from './types.ts';

// Сервер отдаёт до 100 объявлений за запрос; фильтрация и постраничный вывод — на странице
const CATALOG_PAGE_SIZE = 100;

function fromApi(listing: ApiListing): Listing {
  return {
    id: String(listing.id),
    title: listing.title,
    description: listing.description,
    category: listing.category ?? '',
    subcategory: listing.subcategory ?? undefined,
    size: listing.size || undefined,
    condition: listing.condition ?? 'good',
    images: listing.photos,
    exchangeType: listing.deal_type,
    pointsCost: listing.price_points ?? undefined,
    status: listing.status,
    rejectionReason: listing.rejection_reason,
    city: listing.city,
    userId: String(listing.owner_id),
    ownerName: listing.owner_name,
    createdAt: listing.created_at,
  };
}

// Категории на сервере те же, что в constants.ts; здесь только переводим код и название в id
let categoriesPromise: Promise<ApiCategory[]> | null = null;

export function getCategories(): Promise<ApiCategory[]> {
  categoriesPromise ??= http
    .get<ApiCategory[]>('/categories')
    .then((response) => response.data)
    .catch((error) => {
      categoriesPromise = null;
      throw error;
    });

  return categoriesPromise;
}

async function toApi(data: UpdateListingDto) {
  const payload: Record<string, unknown> = {};

  if (data.title !== undefined) payload.title = data.title;
  if (data.description !== undefined) payload.description = data.description;
  if (data.size !== undefined) payload.size = data.size ?? '';
  if (data.condition !== undefined) payload.condition = data.condition;
  if (data.city !== undefined) payload.city = data.city;
  if (data.images !== undefined) payload.photos = data.images;
  if (data.status !== undefined) payload.status = data.status;

  if (data.exchangeType !== undefined) {
    payload.deal_type = data.exchangeType;
    payload.price_points =
      data.exchangeType === 'points' ? (data.pointsCost ?? null) : null;
  }

  if (data.category !== undefined) {
    const categories = await getCategories();
    const category = categories.find((item) => item.slug === data.category);

    payload.category_id = category?.id ?? null;
    payload.subcategory_id =
      category?.subcategories.find((item) => item.name === data.subcategory)
        ?.id ?? null;
  }

  return payload;
}

export async function getListings(): Promise<Listing[]> {
  const response = await http.get<ApiListing[]>('/listings', {
    params: { page_size: CATALOG_PAGE_SIZE },
  });
  return response.data.map(fromApi);
}

export async function getMyListings(): Promise<Listing[]> {
  const response = await http.get<ApiListing[]>('/me/listings', {
    params: { page_size: CATALOG_PAGE_SIZE },
  });
  return response.data.map(fromApi);
}

export async function getModerationQueue(): Promise<Listing[]> {
  const response = await http.get<ApiListing[]>('/admin/listings', {
    params: { status: 'pending', page_size: CATALOG_PAGE_SIZE },
  });
  return response.data.map(fromApi);
}

export async function getListingById(id: string): Promise<Listing> {
  const response = await http.get<ApiListing>(`/listings/${id}`);
  return fromApi(response.data);
}

export async function createListing(
  data: CreateListingDto,
): Promise<Listing> {
  const response = await http.post<ApiListing>('/listings', await toApi(data));
  return fromApi(response.data);
}

interface UploadImagesResponse {
  urls: string[];
}

export async function uploadListingImages(
  files: File[],
): Promise<string[]> {
  if (files.length === 0) {
    return [];
  }

  const formData = new FormData();

  files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await http.post<UploadImagesResponse>(
    '/uploads',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );

  if (
    !Array.isArray(response.data.urls) ||
    response.data.urls.length !== files.length
  ) {
    throw new Error('Сервер вернул некорректные ссылки на фотографии.');
  }

  return response.data.urls;
}

export async function updateListing(
  id: string,
  data: UpdateListingDto,
): Promise<Listing> {
  const response = await http.patch<ApiListing>(
    `/listings/${id}`,
    await toApi(data),
  );

  return fromApi(response.data);
}

export async function deleteListing(id: string): Promise<void> {
  await http.delete(`/listings/${id}`);
}

export type ModerationDecision = 'approve' | 'reject' | 'block';

export async function decideListing(
  id: string,
  decision: ModerationDecision,
  reason?: string,
): Promise<Listing> {
  const response = await http.post<ApiListing>(
    `/admin/listings/${id}/decision`,
    { decision, reason },
  );
  return fromApi(response.data);
}

// --- Избранное (лайки) ---

export interface FavoriteState {
  listing_id: number;
  is_favorite: boolean;
  likes: number;
}

export async function getFavorites(): Promise<Listing[]> {
  const response = await http.get<ApiListing[]>('/me/favorites', { params: { page_size: 100 } });
  return response.data.map(fromApi);
}

export async function setFavorite(listingId: string | number, favorite: boolean): Promise<FavoriteState> {
  const url = `/listings/${listingId}/favorite`;
  const response = favorite ? await http.put<FavoriteState>(url) : await http.delete<FavoriteState>(url);
  return response.data;
}
