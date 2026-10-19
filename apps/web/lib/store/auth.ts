import { create } from 'zustand';

type User = {
  id: string;
  email: string;
  name?: string;
  role?: string;
};

type AuthState = {
  token: string | null;
  user: User | null;

  setAuth: (token: string, user: User) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,

  setAuth: (token, user) =>
    set({
      token,
      user,
    }),

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');

    set({
      token: null,
      user: null,
    });
  },
}));
