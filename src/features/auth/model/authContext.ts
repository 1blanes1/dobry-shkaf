import { createContext } from 'react';

import type { VkUser } from '../api/vkId.ts';

export interface AuthContextValue {
  user: VkUser | null;
  isLoading: boolean;
  error: string | null;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(
  null,
);