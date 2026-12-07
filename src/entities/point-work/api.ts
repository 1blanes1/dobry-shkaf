/** Работа пункта: приём вещей, команда, график смен (docs/openapi.yaml, тег «Работа пункта») */
import { http } from '../../shared/api/http.ts';
import type { TeamRole } from '../session/types.ts';

export interface PublicUser {
  id: number;
  first_name: string;
}

export interface IntakeItemDto {
  category_id: number;
  weight_kg: number;
  for_recycling: boolean;
}

export interface IntakeResult {
  id: number;
  points_added: number;
}

export interface TeamMember {
  user_id: number;
  first_name: string;
  role: TeamRole;
}

export interface ShiftVolunteer {
  user_id: number;
  first_name: string;
  checked_in_at: string | null;
  checked_out_at: string | null;
}

export interface Shift {
  id: number;
  point_id: number;
  point_name: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  note: string;
  volunteers: ShiftVolunteer[];
  signed_up: boolean;
}

export interface ShiftCreateDto {
  starts_at: string;
  ends_at: string;
  capacity: number;
  note: string;
}

export async function lookupUser(userId: number): Promise<PublicUser> {
  return (await http.get<PublicUser>(`/users/${userId}`)).data;
}

export async function createIntake(
  pointId: number,
  userId: number,
  items: IntakeItemDto[],
): Promise<IntakeResult> {
  return (await http.post<IntakeResult>(`/points/${pointId}/intakes`, { user_id: userId, items })).data;
}

export async function getTeam(pointId: number): Promise<TeamMember[]> {
  return (await http.get<TeamMember[]>(`/points/${pointId}/team`)).data;
}

export async function addTeamMember(pointId: number, userId: number, role: TeamRole): Promise<TeamMember> {
  return (await http.post<TeamMember>(`/points/${pointId}/team`, { user_id: userId, role })).data;
}

export async function removeTeamMember(pointId: number, userId: number): Promise<void> {
  await http.delete(`/points/${pointId}/team/${userId}`);
}

export async function getShifts(pointId: number, dateFrom?: string, dateTo?: string): Promise<Shift[]> {
  return (
    await http.get<Shift[]>(`/points/${pointId}/shifts`, {
      params: { date_from: dateFrom, date_to: dateTo },
    })
  ).data;
}

// --- Пункты: создание и изменение (администратор, организатор своего пункта) ---

export interface PointWriteDto {
  name: string;
  city: string;
  address: string;
  description: string;
  phone: string;
  latitude: number;
  longitude: number;
  work_hours: string;
  has_ramp: boolean;
  has_parking: boolean;
  exchange_formats: string[];
  categories: string[];
}

export async function createPoint(data: PointWriteDto): Promise<{ id: number }> {
  return (await http.post<{ id: number }>('/points', data)).data;
}

export async function updatePoint(pointId: number, data: Partial<PointWriteDto>): Promise<{ id: number }> {
  return (await http.patch<{ id: number }>(`/points/${pointId}`, data)).data;
}

export async function removePoint(pointId: number): Promise<void> {
  await http.delete(`/points/${pointId}`);
}

// --- Пользователи (администратор) ---

export interface AdminUser {
  id: number;
  phone: string;
  first_name: string;
  city: string;
  role: 'user' | 'volunteer' | 'organizer' | 'admin';
  is_admin: boolean;
  memberships: { point_id: number; point_name: string; role: TeamRole }[];
  date_joined: string;
  is_active: boolean;
}

export async function getAdminUsers(q: string): Promise<AdminUser[]> {
  return (await http.get<AdminUser[]>('/admin/users', { params: { q: q || undefined, page_size: 100 } })).data;
}

export async function setUserAdmin(userId: number, isAdmin: boolean): Promise<AdminUser> {
  return (await http.patch<AdminUser>(`/admin/users/${userId}`, { is_admin: isAdmin })).data;
}

export async function getMyShifts(): Promise<Shift[]> {
  return (await http.get<Shift[]>('/me/shifts')).data;
}

export async function createShift(pointId: number, data: ShiftCreateDto): Promise<Shift> {
  return (await http.post<Shift>(`/points/${pointId}/shifts`, data)).data;
}

export async function deleteShift(shiftId: number): Promise<void> {
  await http.delete(`/shifts/${shiftId}`);
}

export async function signUpForShift(shiftId: number): Promise<Shift> {
  return (await http.post<Shift>(`/shifts/${shiftId}/signup`)).data;
}

export async function cancelShiftSignup(shiftId: number): Promise<void> {
  await http.delete(`/shifts/${shiftId}/signup`);
}

export async function checkIn(shiftId: number): Promise<Shift> {
  return (await http.post<Shift>(`/shifts/${shiftId}/check-in`)).data;
}

export async function checkOut(shiftId: number): Promise<Shift> {
  return (await http.post<Shift>(`/shifts/${shiftId}/check-out`)).data;
}
