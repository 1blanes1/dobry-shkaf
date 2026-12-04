import { useEffect, useState } from 'react';

const STORAGE_KEY = 'dobry-shkaf:favorite-listings';
const FAVORITES_EVENT = 'dobry-shkaf:favorite-listings-change';

function readFavoriteIds(): string[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (id): id is string => typeof id === 'string',
    );
  } catch {
    return [];
  }
}

function writeFavoriteIds(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));

    // Сообщаем другим компонентам об изменении избранного
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  } catch {
    // Не прерываем работу приложения, если хранилище недоступно
  }
}

export function useListingFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(
    readFavoriteIds,
  );

  useEffect(() => {
    const syncFavorites = () => {
      setFavoriteIds(readFavoriteIds());
    };

    // Синхронизация внутри текущей вкладки и между вкладками
    window.addEventListener(FAVORITES_EVENT, syncFavorites);
    window.addEventListener('storage', syncFavorites);

    return () => {
      window.removeEventListener(FAVORITES_EVENT, syncFavorites);
      window.removeEventListener('storage', syncFavorites);
    };
  }, []);

  const toggleFavorite = (listingId: string) => {
    const currentIds = readFavoriteIds();

    const nextIds = currentIds.includes(listingId)
      ? currentIds.filter((id) => id !== listingId)
      : [...currentIds, listingId];

    setFavoriteIds(nextIds);
    writeFavoriteIds(nextIds);
  };

  const isFavorite = (listingId: string) => {
    return favoriteIds.includes(listingId);
  };

  return {
    favoriteIds,
    isFavorite,
    toggleFavorite,
  };
}