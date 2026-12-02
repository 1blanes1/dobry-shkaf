import { Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import { getListings } from '../../entities/listing/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { ListingCard } from '../../widgets/ListingList/ListingCard/ListingCard.tsx';

import './HomePage.css';

const steps = [
  {
    title: 'Разместите вещь',
    text: 'Сфотографируйте, опишите и выберите формат: даром, за эко-баллы или обмен.',
  },
  {
    title: 'Договоритесь о передаче',
    text: 'Тот, кому вещь нужна, нажимает «Хочу забрать». Встречаетесь в удобном месте или в пункте приёма.',
  },
  {
    title: 'Подтвердите обмен',
    text: 'Когда оба подтвердили передачу, начисляются баллы и растёт ваш экотрекер.',
  },
];

export function HomePage() {
  const { user } = useAuth();
  const latest = useQuery({ queryKey: ['listings'], queryFn: getListings });

  return (
    <div className="home">
      <section className="home-hero">
        <div className="home-hero__content">
          <span className="home-hero__badge">Добрый Шкаф</span>
          <h1>Вещам — вторую жизнь, людям — помощь</h1>
          <p>
            Отдавайте ненужную одежду, игрушки и книги тем, кому они пригодятся,
            находите пункты приёма рядом и копите эко-баллы за каждую спасённую вещь.
          </p>
          <div className="home-hero__actions">
            <Button component={Link} to="/listings" variant="contained" size="large" color="inherit" className="home-hero__primary">
              Найти вещь
            </Button>
            <Button component={Link} to={user ? '/listings/create' : '/register'} variant="outlined" size="large" color="inherit">
              {user ? 'Отдать вещь' : 'Присоединиться'}
            </Button>
          </div>
        </div>
      </section>

      <section className="home-steps">
        {steps.map((step, index) => (
          <article key={step.title} className="home-step">
            <span className="home-step__number">{index + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </article>
        ))}
      </section>

      <section className="home-latest">
        <div className="home-latest__heading">
          <h2>Свежие объявления</h2>
          <Link to="/listings">Все объявления →</Link>
        </div>

        {latest.isPending && <p>Загружаем...</p>}
        {latest.isError && <p>Не удалось загрузить объявления.</p>}
        {latest.data && latest.data.length === 0 && <p>Пока пусто — станьте первым!</p>}
        {latest.data && latest.data.length > 0 && (
          <div className="home-latest__grid">
            {latest.data.slice(0, 4).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      <section className="home-points">
        <div>
          <h2>Пункты приёма рядом</h2>
          <p>Сдайте вещи волонтёрам — они взвесят их и начислят эко-баллы.</p>
        </div>
        <Button component={Link} to="/points" variant="contained" size="large">
          Открыть карту
        </Button>
      </section>
    </div>
  );
}
