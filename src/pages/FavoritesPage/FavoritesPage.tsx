import { Alert, Button } from '@mui/material';
import { Link } from 'react-router-dom';

import { useFavorites } from '../../features/favorites/useFavorites.ts';
import { getErrorMessage } from '../../shared/api/http.ts';
import { RoleHero } from '../../shared/ui/RoleHero.tsx';
import { ListingList } from '../../widgets/ListingList/ListingList.tsx';

/** Объявления, отмеченные сердечком */
export function FavoritesPage() {
  const { favorites } = useFavorites();
  const items = favorites.data ?? [];

  return (
    <section>
      <RoleHero
        title="Избранное"
        text="Вещи, которые вы отметили сердечком. Список сохраняется в вашем аккаунте."
        stats={[{ label: 'В избранном', value: favorites.data ? items.length : '—' }]}
      />
      {favorites.isError && <Alert severity="error">{getErrorMessage(favorites.error)}</Alert>}
      {favorites.isSuccess && items.length === 0 && (
        <div className="panel">
          <p className="panel-muted">Пока пусто. Нажмите на сердечко у объявления в каталоге, чтобы сохранить его.</p>
          <Button component={Link} to="/listings" variant="contained">
            Перейти в каталог
          </Button>
        </div>
      )}
      {items.length > 0 && <ListingList listings={items} />}
    </section>
  );
}
