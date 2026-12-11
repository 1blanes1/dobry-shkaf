
import { useAuth } from '../../../features/auth/model/useAuth.ts';
import { useScopedLocalStorageIds } from '../../../shared/lib/useScopedLocalStorageIds.ts';

export function useListingFavorites() {
  const { user } = useAuth();

  const storageKey = `dobry-shkaf:favorite-listings:${user?.id ?? 'guest'}`;

  const {
    ids: favoriteIds,
    isIncluded,
    toggleId,
  } = useScopedLocalStorageIds(storageKey);

  return {
    favoriteIds,
    isFavorite: isIncluded,
    toggleFavorite: toggleId,
  };
}
