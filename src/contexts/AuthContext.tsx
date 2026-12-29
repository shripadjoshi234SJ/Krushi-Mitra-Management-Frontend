import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiErrorMessage, TOKEN_KEY, USER_KEY } from "@/services/api";
import {
  fetchCurrentUser,
  loginRequest,
  logoutRequest,
  registerRequest,
  type RegisterPayload,
} from "@/services/auth";
import type { User } from "@/types";

interface AuthValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persist = useCallback((nextUser: User, token?: string) => {
    setUserState(nextUser);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    if (token) localStorage.setItem(TOKEN_KEY, token);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    fetchCurrentUser()
      .then((current) => {
        if (!cancelled) persist(current);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        if (!cancelled) setUserState(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [persist]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      try {
        const response = await loginRequest(identifier, password);
        persist(response.user, response.access_token);
        return response.user;
      } catch (error) {
        throw new Error(apiErrorMessage(error));
      }
    },
    [persist],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      try {
        const response = await registerRequest(payload);
        persist(response.user, response.access_token);
        return response.user;
      } catch (error) {
        throw new Error(apiErrorMessage(error));
      }
    },
    [persist],
  );

  const logout = useCallback(async () => {
    await logoutRequest();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUserState(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const current = await fetchCurrentUser();
      persist(current);
    } catch {
      // ignore refresh failures
    }
  }, [persist]);

  const value = useMemo<AuthValue>(
    () => ({ user, loading, login, register, logout, refresh, setUser: persist }),
    [user, loading, login, register, logout, refresh, persist],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
