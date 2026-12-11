
import { useAuth } from '../../../features/auth/model/useAuth.ts';
import { useScopedLocalStorageIds } from '../../../shared/lib/useScopedLocalStorageIds.ts';

export function usePointFavorites() {
  const { user } = useAuth();

  const storageKey = `dobry-shkaf:favorite-point-ids:${user?.id ?? 'guest'}`;

  const {
    ids: favoritePointIds,
    isIncluded,
    toggleId,
  } = useScopedLocalStorageIds(storageKey);

  return {
    favoritePointIds,
    isFavorite: isIncluded,
    toggleFavorite: toggleId,
  };
}
