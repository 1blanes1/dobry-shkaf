import { http } from '../../shared/api/http.ts';
import type {
  AuthResult,
  EcoStats,
  LoginDto,
  PointsInfo,
  RegisterDto,
  User,
} from './types.ts';

export async function login(data: LoginDto): Promise<AuthResult> {
  const response = await http.post<AuthResult>('/auth/login', data);
  return response.data;
}

export async function register(data: RegisterDto): Promise<AuthResult> {
  const response = await http.post<AuthResult>('/auth/register', data);
  return response.data;
}

export async function getMe(): Promise<User> {
  const response = await http.get<User>('/me');
  return response.data;
}

export async function getMyPoints(): Promise<PointsInfo> {
  const response = await http.get<PointsInfo>('/me/points');
  return response.data;
}

export async function getMyEco(): Promise<EcoStats> {
  const response = await http.get<EcoStats>('/me/eco');
  return response.data;
}

/** Вход через VK ID: сервер проверяет токен VK и находит или создаёт участника */
export async function loginWithVk(accessToken: string): Promise<AuthResult> {
  const response = await http.post<AuthResult>('/auth/vk', { access_token: accessToken });
  return response.data;
}
