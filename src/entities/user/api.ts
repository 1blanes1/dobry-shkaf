
import axios from 'axios';

import { http } from '../../shared/api/http.ts';

import type {
  UserProfile,
  UserProfileSeed,
  UpdateUserProfileDto,
} from './types.ts';

/**
 * Получает профиль пользователя.
 * Если профиль ещё не создан, создаёт его из данных VK ID.
 */
export async function getOrCreateUserProfile(
  seed: UserProfileSeed,
): Promise<UserProfile> {
  const encodedId = encodeURIComponent(seed.id);

  try {
    const response = await http.get<UserProfile>(
      `/users/${encodedId}`,
    );

    return response.data;
  } catch (error) {
    // Создаём профиль только при отсутствии записи.
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 404
    ) {
      throw error;
    }
  }

  const now = new Date().toISOString();

  const newProfile: UserProfile = {
    id: seed.id,
    vkId: seed.id,
    firstName: seed.firstName,
    lastName: seed.lastName,
    birthDate: '',
    gender: '',
    phone: '',
    email: seed.email ?? '',
    avatar: seed.avatar,
    createdAt: now,
    updatedAt: now,
  };

  const response = await http.post<UserProfile>(
    '/users',
    newProfile,
  );

  return response.data;
}

/**
 * Обновляет данные пользователя.
 */
export async function updateUserProfile(
  id: string,
  data: UpdateUserProfileDto,
): Promise<UserProfile> {
  const response = await http.patch<UserProfile>(
    `/users/${encodeURIComponent(id)}`,
    {
      ...data,
      updatedAt: new Date().toISOString(),
    },
  );

  return response.data;
}
