export type UserRole = 'user' | 'volunteer' | 'organizer' | 'admin';

export interface User {
  id: number;
  phone: string | null;
  vk_id?: string | null;
  avatar_url?: string;
  email: string | null;
  email_confirmed: boolean;
  first_name: string;
  city: string;
  address: string;
  role: UserRole;
  points_balance: number;
  /** Пункты, где пользователь волонтёр или организатор */
  memberships: Membership[];
}

export type TeamRole = 'volunteer' | 'organizer';

export interface Membership {
  point_id: number;
  point_name: string;
  role: TeamRole;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface LoginDto {
  phone: string | null;
  password: string;
}

export interface RegisterDto extends LoginDto {
  first_name: string;
  agree_personal_data: boolean;
}

export interface PointsOperation {
  amount: number;
  reason: 'intake' | 'issue' | 'exchange';
  created_at: string;
}

export interface PointsInfo {
  balance: number;
  history: PointsOperation[];
}

export interface EcoStats {
  textile_kg: number;
  co2_kg: number;
  water_l: number;
  level: number;
}
