import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { getFavorites, setFavorite } from '../../entities/listing/api.ts';
import type { Listing } from '../../entities/listing/types.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';

export const FAVORITES_KEY = ['favorites'];

/** Избранное участника: список хранится на сервере, сердечко переключается сразу (оптимистично) */
export function useFavorites() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const favorites = useQuery({ queryKey: FAVORITES_KEY, queryFn: getFavorites, enabled: Boolean(user) });
  const ids = new Set((favorites.data ?? []).map((listing) => listing.id));

  const mutation = useMutation({
    mutationFn: ({ listing, favorite }: { listing: Listing; favorite: boolean }) => setFavorite(listing.id, favorite),
    onMutate: async ({ listing, favorite }) => {
      await queryClient.cancelQueries({ queryKey: FAVORITES_KEY });
      const previous = queryClient.getQueryData<Listing[]>(FAVORITES_KEY);
      queryClient.setQueryData<Listing[]>(FAVORITES_KEY, (current = []) =>
        favorite ? [listing, ...current.filter((item) => item.id !== listing.id)] : current.filter((item) => item.id !== listing.id),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(FAVORITES_KEY, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: FAVORITES_KEY }),
  });

  const toggle = (listing: Listing) => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    mutation.mutate({ listing, favorite: !ids.has(listing.id) });
  };

  return { favorites, isFavorite: (id: string) => ids.has(id), toggle };
}
