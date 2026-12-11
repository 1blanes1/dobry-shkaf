
import { useEffect, useState } from 'react';

const FAVORITES_CHANGE_EVENT = 'dobry-shkaf:scoped-favorites-change';

interface FavoritesSnapshot {
  storageKey: string;
  ids: string[];
}

function readIds(storageKey: string): string[] {
  try {
    const stored = window.localStorage.getItem(storageKey);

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

function writeIds(storageKey: string, ids: string[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(ids));
  } catch {
    // Интерфейс продолжает работать, даже если хранилище недоступно.
  }

  window.dispatchEvent(
    new CustomEvent(FAVORITES_CHANGE_EVENT, {
      detail: { storageKey },
    }),
  );
}

export function useScopedLocalStorageIds(storageKey: string) {
  const [snapshot, setSnapshot] = useState<FavoritesSnapshot>(() => ({
    storageKey,
    ids: readIds(storageKey),
  }));

  // При смене аккаунта сразу читаем соответствующий список.
  const ids =
    snapshot.storageKey === storageKey
      ? snapshot.ids
      : readIds(storageKey);

  useEffect(() => {
    const syncFavorites = (event: Event) => {
      if (event.type === 'storage') {
        const storageEvent = event as StorageEvent;

        if (storageEvent.key !== storageKey) {
          return;
        }
      } else {
        const customEvent =
          event as CustomEvent<{ storageKey?: string }>;

        if (customEvent.detail?.storageKey !== storageKey) {
          return;
        }
      }

      setSnapshot({
        storageKey,
        ids: readIds(storageKey),
      });
    };

    window.addEventListener(
      FAVORITES_CHANGE_EVENT,
      syncFavorites,
    );
    window.addEventListener('storage', syncFavorites);

    return () => {
      window.removeEventListener(
        FAVORITES_CHANGE_EVENT,
        syncFavorites,
      );
      window.removeEventListener('storage', syncFavorites);
    };
  }, [storageKey]);

  const toggleId = (id: string) => {
    const currentIds = readIds(storageKey);

    const nextIds = currentIds.includes(id)
      ? currentIds.filter((currentId) => currentId !== id)
      : [...currentIds, id];

    setSnapshot({
      storageKey,
      ids: nextIds,
    });

    writeIds(storageKey, nextIds);
  };

  return {
    ids,
    isIncluded: (id: string) => ids.includes(id),
    toggleId,
  };
}
