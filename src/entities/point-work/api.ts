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
  phone: string | null;
  vk_id?: string | null;
  first_name: string;
  city: string;
  role: 'user' | 'volunteer' | 'organizer' | 'admin';
  is_admin: boolean;
  points_balance: number;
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

// --- Склад: остатки, выдача, списание, история, отчёт ---

export interface StockItem {
  category_id: number;
  category: string;
  category_name: string;
  items_in: number;
  items_issued: number;
  items_written_off: number;
  items_left: number;
  weight_left_kg: number;
}

export type OperationKind = 'intake' | 'issue' | 'writeoff';

export interface StockOperation {
  kind: OperationKind;
  id: number;
  created_at: string;
  user_id: number | null;
  user_name: string;
  staff_name: string;
  items_count: number;
  weight_kg: number;
  points: number;
  description: string;
}

export interface StockItemInput {
  category_id: number;
  weight_kg?: number;
}

export interface PointReport {
  date_from: string;
  date_to: string;
  intakes: number;
  intake_items: number;
  intake_kg: number;
  points_awarded: number;
  issues: number;
  issued_items: number;
  points_spent: number;
  writeoffs: number;
  shifts: number;
  shift_signups: number;
  check_ins: number;
  eco_mass_kg: number;
  eco_co2_kg: number;
  eco_water_l: number;
}

export async function getStock(pointId: number): Promise<StockItem[]> {
  return (await http.get<StockItem[]>(`/points/${pointId}/stock`)).data;
}

export async function getOperations(pointId: number): Promise<StockOperation[]> {
  return (await http.get<StockOperation[]>(`/points/${pointId}/operations`)).data;
}

export async function createIssue(
  pointId: number,
  userId: number,
  items: StockItemInput[],
  pointsCost: number,
): Promise<{ id: number; points_spent: number }> {
  return (
    await http.post<{ id: number; points_spent: number }>(`/points/${pointId}/issues`, {
      user_id: userId,
      items,
      points_cost: pointsCost,
    })
  ).data;
}

export async function createWriteOff(pointId: number, items: StockItemInput[], reason: string): Promise<{ id: number }> {
  return (await http.post<{ id: number }>(`/points/${pointId}/writeoffs`, { items, reason })).data;
}

export async function getReport(pointId: number, dateFrom: string, dateTo: string): Promise<PointReport> {
  return (
    await http.get<PointReport>(`/points/${pointId}/report`, { params: { date_from: dateFrom, date_to: dateTo } })
  ).data;
}

// --- Чат команды пункта ---

export interface TeamMessage {
  id: number;
  sender_id: number;
  sender_name: string;
  text: string;
  created_at: string;
}

/** Последние сообщения в хронологическом порядке */
export async function getTeamMessages(pointId: number): Promise<TeamMessage[]> {
  const response = await http.get<TeamMessage[]>(`/points/${pointId}/team-chat`, { params: { page_size: 100 } });
  return [...response.data].reverse();
}

export async function sendTeamMessage(pointId: number, text: string): Promise<TeamMessage> {
  return (await http.post<TeamMessage>(`/points/${pointId}/team-chat`, { text })).data;
}

// --- Заявки на роль ---

export interface RoleRequest {
  id: number;
  user_id: number;
  user_name: string;
  point_id: number;
  point_name: string;
  role: TeamRole;
  message: string;
  status: 'pending' | 'approved' | 'rejected';
  comment: string;
  created_at: string;
  decided_at: string | null;
}

export async function getMyRoleRequests(): Promise<RoleRequest[]> {
  return (await http.get<RoleRequest[]>('/me/role-requests')).data;
}

export async function createRoleRequest(pointId: number, role: TeamRole, message: string): Promise<RoleRequest> {
  return (await http.post<RoleRequest>('/me/role-requests', { point_id: pointId, role, message })).data;
}

export async function getAdminRoleRequests(status: RoleRequest['status']): Promise<RoleRequest[]> {
  return (await http.get<RoleRequest[]>('/admin/role-requests', { params: { status, page_size: 100 } })).data;
}

export async function decideRoleRequest(
  requestId: number,
  decision: 'approve' | 'reject',
  comment: string,
): Promise<RoleRequest> {
  return (await http.post<RoleRequest>(`/admin/role-requests/${requestId}/decision`, { decision, comment })).data;
}

// --- Эко-баллы от администратора ---

export async function grantPoints(userId: number, amount: number, comment: string): Promise<{ balance: number }> {
  return (await http.post<{ balance: number }>(`/admin/users/${userId}/points`, { amount, comment })).data;
}
