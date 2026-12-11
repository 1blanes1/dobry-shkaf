import { createBrowserRouter } from 'react-router-dom';

import { MainLayout } from '../layouts/MainLayout.tsx';
import { HomePage } from '../../pages/HomePage/HomePage.tsx';
import { PointsPage } from '../../pages/PointsPage/PointsPage.tsx';
import { ListingsPage } from '../../pages/ListingsPage/ListingsPage.tsx';
import { CreateListingPage } from '../../pages/CreateListingPage/CreateListingPage.tsx';
import { ListingDetailsPage } from '../../pages/ListingDetailsPage/ListingDetailsPage.tsx';
import { EditListingPage } from '../../pages/EditListingPage/EditListingPage.tsx';
import { ProfilePage } from '../../pages/ProfilePage/ProfilePage.tsx';
import { MyListingsPage } from '../../pages/MyListingsPage/MyListingsPage.tsx';
import { FavoritesPage } from '../../pages/FavoritesPage/FavoritesPage.tsx';
import { NotFoundPage } from '../../pages/NotFoundPage/NotFoundPage.tsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'points',
        element: <PointsPage />,
      },
      {
        path: 'listings',
        element: <ListingsPage />,
      },
      {
        path: 'listings/create',
        element: <CreateListingPage />,
      },
      {
        path: 'listings/:id',
        element: <ListingDetailsPage />,
      },
      {
        path: 'listings/:id/edit',
        element: <EditListingPage />,
      },
      {
        path: 'profile',
        element: <ProfilePage />,
      },
      {
        path: 'profile/listings',
        element: <MyListingsPage />,
      },
      {
        path: 'profile/favorites',
        element: <FavoritesPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
