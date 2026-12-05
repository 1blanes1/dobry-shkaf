import { http } from '../../shared/api/http.ts';

import type {
  Listing,
  CreateListingDto,
  CreateDraftListingDto,
  UpdateListingDto,
} from './types.ts';

export async function getListings(): Promise<Listing[]> {
  const response = await http.get<Listing[]>('/listings');

  return response.data;
}

export async function getMyListings(
  userId: string,
): Promise<Listing[]> {
  const response = await http.get<Listing[]>('/listings', {
    params: { userId },
  });

  return response.data;
}

export async function getListingById(id: string): Promise<Listing> {
  const response = await http.get<Listing>(`/listings/${id}`);

  return response.data;
}

export async function createListing(
  data: CreateListingDto,
): Promise<Listing> {
  const now = new Date().toISOString();

  const response = await http.post<Listing>('/listings', {
    ...data,
    status: data.status ?? 'active',
    createdAt: now,
    updatedAt: now,
  });

  return response.data;
}

export async function createDraftListing(
  data: CreateDraftListingDto,
): Promise<Listing> {
  const now = new Date().toISOString();

  const response = await http.post<Listing>('/listings', {
    title: data.title?.trim() ?? '',
    description: data.description?.trim() ?? '',
    category: data.category ?? '',
    subcategory: data.subcategory || undefined,
    size: data.size || undefined,
    ...(data.condition ? { condition: data.condition } : {}),
    images: data.images ?? [],
    exchangeType: data.exchangeType ?? 'free',
    ...(data.exchangeType === 'points' &&
    data.pointsCost !== undefined
      ? { pointsCost: data.pointsCost }
      : {}),
    city: data.city?.trim() ?? '',
    collectionPointId: data.collectionPointId || undefined,
    userId: data.userId,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  });

  return response.data;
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
  const response = await http.patch<Listing>(
    `/listings/${id}`,
    {
      ...data,
      updatedAt: new Date().toISOString(),
    },
  );

  return response.data;
}

export async function deleteListing(id: string): Promise<void> {
  await http.delete(`/listings/${id}`);
}