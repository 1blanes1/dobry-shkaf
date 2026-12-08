import { Outlet, Route, Routes, useLocation } from 'react-router-dom';

import { AppHeader } from '../../widgets/AppHeader/AppHeader.tsx';
import { ListingDetailsPage } from '../../pages/ListingDetailsPage/ListingDetailsPage.tsx';
import { MyListingsPage } from '../../pages/MyListingsPage/MyListingsPage.tsx';
import { EditListingPage } from '../../pages/EditListingPage/EditListingPage.tsx';

import './MainLayout.css';

export function MainLayout() {
  const location = useLocation();

  const backgroundLocation = (
    location.state as {
      backgroundLocation?: typeof location;
    } | null
  )?.backgroundLocation;

  return (
    <div className="app-layout">
      <AppHeader />

      <main className="app-content">
        {backgroundLocation ? (
          <>
            <Routes location={backgroundLocation}>
              <Route
                path="/listings/:id"
                element={<ListingDetailsPage />}
              />

              <Route
                path="/profile/listings"
                element={<MyListingsPage />}
              />
            </Routes>

            <Routes>
              <Route
                path="/listings/:id/edit"
                element={<EditListingPage />}
              />
            </Routes>
          </>
        ) : (
          <Outlet />
        )}
      </main>

      <footer className="app-footer">
        Добрый Шкаф — вещи получают вторую жизнь
      </footer>
    </div>
  );
}
