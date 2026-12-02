export type UserRole = 'user' | 'volunteer' | 'organizer' | 'admin';

export interface User {
  id: number;
  phone: string;
  email: string | null;
  email_confirmed: boolean;
  first_name: string;
  city: string;
  address: string;
  role: UserRole;
  points_balance: number;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface LoginDto {
  phone: string;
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
