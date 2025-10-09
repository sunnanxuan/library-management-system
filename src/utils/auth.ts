// src/utils/auth.ts
export type Role = 'admin' | 'user';

export type AuthUser = {
  id?: string;
  account?: string;
  name?: string;
  role?: Role;
};

export type AuthObj = {
  token?: string;
  user?: AuthUser;
};

const KEY = 'auth';

export const setAuth = (obj: AuthObj | null) => {
  if (!obj) {
    localStorage.removeItem(KEY);
  } else {
    localStorage.setItem(KEY, JSON.stringify(obj));
  }
};

export const getAuth = (): AuthObj | null => {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthObj;
  } catch {
    // 兼容旧逻辑（以前可能存的是 '1'）
    return { token: raw, user: { role: 'user' } };
  }
};

export const clearAuth = () => localStorage.removeItem(KEY);

export const isLoggedIn = () => !!getAuth();

export const getRole = (): Role | undefined => getAuth()?.user?.role as Role | undefined;
