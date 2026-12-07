import type { User } from './types.ts';

/** Режим интерфейса: от него зависят шапка, навигация и доступные разделы */
export type ViewRole = 'user' | 'volunteer' | 'organizer' | 'admin';

export const ROLE_LABELS: Record<ViewRole, string> = {
  user: 'Участник',
  volunteer: 'Волонтёр',
  organizer: 'Организатор',
  admin: 'Администратор',
};

/** Стартовая страница каждого режима */
export const ROLE_HOME: Record<ViewRole, string> = {
  user: '/',
  volunteer: '/volunteer/shifts',
  organizer: '/organizer/points',
  admin: '/admin/points',
};

/**
 * Роли, которые пользователю выдали. Участник — всегда; волонтёр — если он в
 * команде хотя бы одного пункта (организатор тоже может работать как волонтёр);
 * организатор — если он организатор хотя бы одного пункта; администратор — по праву.
 */
export function availableRoles(user: User | null): ViewRole[] {
  if (!user) {
    return ['user'];
  }

  const roles: ViewRole[] = ['user'];
  if (user.memberships.length > 0) roles.push('volunteer');
  if (user.memberships.some((membership) => membership.role === 'organizer')) roles.push('organizer');
  if (user.role === 'admin') roles.push('admin');
  return roles;
}
