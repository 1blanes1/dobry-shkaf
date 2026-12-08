import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';

import { MainLayout } from '../layouts/MainLayout.tsx';
import { RequireAuth } from '../../entities/session/RequireAuth.tsx';
import { RequireRole } from '../../entities/session/RequireRole.tsx';
import type { ViewRole } from '../../entities/session/roles.ts';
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
import { ChatsPage } from '../../pages/ChatsPage/ChatsPage.tsx';
import { FavoritesPage } from '../../pages/FavoritesPage/FavoritesPage.tsx';
import { RoleRequestPage } from '../../pages/RoleRequestPage/RoleRequestPage.tsx';
import { NotFoundPage } from '../../pages/NotFoundPage/NotFoundPage.tsx';
import {
  VolunteerChatPage,
  VolunteerIntakePage,
  VolunteerIssuePage,
  VolunteerShiftsPage,
} from '../../pages/roles/VolunteerPages.tsx';
import {
  OrganizerChatPage,
  OrganizerPointsPage,
  OrganizerReportsPage,
  OrganizerShiftsPage,
  OrganizerWarehousePage,
} from '../../pages/roles/OrganizerPages.tsx';
import {
  AdminAnalyticsPage,
  AdminComplaintsPage,
  AdminIntegrationsPage,
  AdminRoleRequestsPage,
  AdminListingsPage,
  AdminPointsPage,
  AdminUsersPage,
} from '../../pages/roles/AdminPages.tsx';

const authed = (element: ReactNode) => <RequireAuth>{element}</RequireAuth>;
const forRole = (role: ViewRole, element: ReactNode) => <RequireRole role={role}>{element}</RequireRole>;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      // Участник
      { index: true, element: <HomePage /> },
      { path: 'points', element: <PointsPage /> },
      { path: 'points/:id', element: <PointDetailsPage /> },
      { path: 'listings', element: <ListingsPage /> },
      { path: 'listings/create', element: authed(<CreateListingPage />) },
      { path: 'listings/:id', element: <ListingDetailsPage /> },
      { path: 'listings/:id/edit', element: authed(<EditListingPage />) },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'profile', element: authed(<ProfilePage />) },
      { path: 'chats', element: authed(<ChatsPage />) },
      { path: 'favorites', element: authed(<FavoritesPage />) },
      { path: 'role-request', element: authed(<RoleRequestPage />) },
      { path: 'chats/:id', element: authed(<ChatsPage />) },

      // Волонтёр
      { path: 'volunteer', element: <Navigate to="/volunteer/shifts" replace /> },
      { path: 'volunteer/shifts', element: forRole('volunteer', <VolunteerShiftsPage />) },
      { path: 'volunteer/intake', element: forRole('volunteer', <VolunteerIntakePage />) },
      { path: 'volunteer/issue', element: forRole('volunteer', <VolunteerIssuePage />) },
      { path: 'volunteer/chat', element: forRole('volunteer', <VolunteerChatPage />) },

      // Организатор
      { path: 'organizer', element: <Navigate to="/organizer/points" replace /> },
      { path: 'organizer/points', element: forRole('organizer', <OrganizerPointsPage />) },
      { path: 'organizer/warehouse', element: forRole('organizer', <OrganizerWarehousePage />) },
      { path: 'organizer/shifts', element: forRole('organizer', <OrganizerShiftsPage />) },
      { path: 'organizer/chat', element: forRole('organizer', <OrganizerChatPage />) },
      { path: 'organizer/reports', element: forRole('organizer', <OrganizerReportsPage />) },

      // Администратор
      { path: 'admin', element: <Navigate to="/admin/points" replace /> },
      { path: 'admin/points', element: forRole('admin', <AdminPointsPage />) },
      { path: 'admin/listings', element: forRole('admin', <AdminListingsPage />) },
      { path: 'admin/users', element: forRole('admin', <AdminUsersPage />) },
      { path: 'admin/role-requests', element: forRole('admin', <AdminRoleRequestsPage />) },
      { path: 'admin/complaints', element: forRole('admin', <AdminComplaintsPage />) },
      { path: 'admin/analytics', element: forRole('admin', <AdminAnalyticsPage />) },
      { path: 'admin/integrations', element: forRole('admin', <AdminIntegrationsPage />) },

      // Старые адреса
      { path: 'my-point', element: <Navigate to="/volunteer/intake" replace /> },
      { path: 'moderation', element: <Navigate to="/admin/listings" replace /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
