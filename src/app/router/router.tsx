import { createBrowserRouter } from 'react-router-dom';

import { MainLayout } from '../layouts/MainLayout.tsx';
import { RequireAuth } from '../../entities/session/RequireAuth.tsx';
import { HomePage } from '../../pages/HomePage/HomePage.tsx';
import { PointsPage } from '../../pages/PointsPage/PointsPage.tsx';
import { PointDetailsPage } from '../../pages/PointDetailsPage/PointDetailsPage.tsx';
import { ListingsPage } from '../../pages/ListingsPage/ListingsPage.tsx';
import { CreateListingPage } from '../../pages/CreateListingPage/CreateListingPage.tsx';
import { ListingDetailsPage } from '../../pages/ListingDetailsPage/ListingDetailsPage.tsx';
import { EditListingPage } from '../../pages/EditListingPage/EditListingPage.tsx';
import { LoginPage } from '../../pages/AuthPage/LoginPage.tsx';
import { RegisterPage } from '../../pages/AuthPage/RegisterPage.tsx';
import { ProfilePage } from '../../pages/ProfilePage/ProfilePage.tsx';
import { ModerationPage } from '../../pages/ModerationPage/ModerationPage.tsx';
import { ChatsPage } from '../../pages/ChatsPage/ChatsPage.tsx';
import { PointWorkPage } from '../../pages/PointWorkPage/PointWorkPage.tsx';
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
        path: 'points/:id',
        element: <PointDetailsPage />,
      },
      {
        path: 'listings',
        element: <ListingsPage />,
      },
      {
        path: 'listings/create',
        element: (
          <RequireAuth>
            <CreateListingPage />
          </RequireAuth>
        ),
      },
      {
        path: 'listings/:id',
        element: <ListingDetailsPage />,
      },
      {
        path: 'listings/:id/edit',
        element: (
          <RequireAuth>
            <EditListingPage />
          </RequireAuth>
        ),
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      {
        path: 'profile',
        element: (
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        ),
      },
      {
        path: 'chats',
        element: (
          <RequireAuth>
            <ChatsPage />
          </RequireAuth>
        ),
      },
      {
        path: 'chats/:id',
        element: (
          <RequireAuth>
            <ChatsPage />
          </RequireAuth>
        ),
      },
      {
        path: 'my-point',
        element: (
          <RequireAuth>
            <PointWorkPage />
          </RequireAuth>
        ),
      },
      {
        path: 'moderation',
        element: (
          <RequireAuth adminOnly>
            <ModerationPage />
          </RequireAuth>
        ),
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
