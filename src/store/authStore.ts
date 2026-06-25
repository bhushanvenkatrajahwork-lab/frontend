import { create } from 'zustand';

export interface UserPayload {
  id: string;
  name: string;
  email: string;
  role: 'SCHOOL_ADMIN' | 'PRINCIPAL' | 'TEACHER';
  schoolId?: string;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: UserPayload | null;
  setAuth: (token: string, refreshToken: string, user: UserPayload) => void;
  clearAuth: () => void;
  loadAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  refreshToken: null,
  user: null,

  setAuth: (token, refreshToken, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, refreshToken, user });
  },

  clearAuth: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    set({ token: null, refreshToken: null, user: null });
  },

  loadAuth: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      const refreshToken = localStorage.getItem('refreshToken');
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      set({ token, refreshToken, user });
    }
  }
}));
