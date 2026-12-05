
import { Outlet } from 'react-router-dom';

import { AppHeader } from '../../widgets/AppHeader/AppHeader.tsx';

import './MainLayout.css';

export function MainLayout() {
  return (
    <div className="app-layout">
      <AppHeader />

      <main className="app-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        Добрый Шкаф — вещи получают вторую жизнь
      </footer>
    </div>
  );
}
