
import { createContext } from 'react';

import type { VkUser } from '../api/vkId.ts';

export type AuthUserUpdates = Partial<
  Pick<VkUser, 'firstName' | 'lastName' | 'email'>
>;

export interface AuthContextValue {
  user: VkUser | null;
  isLoading: boolean;
  error: string | null;
  updateUser: (updates: AuthUserUpdates) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(
  null,
);
