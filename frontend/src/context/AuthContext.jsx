import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "../services/api";
import { AuthContext, readStoredAuth, saveStoredAuth } from "./authState";

export function AuthProvider({ children }) {
  const initial = readStoredAuth();
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [authLoading, setAuthLoading] = useState(Boolean(initial.token));

  useEffect(() => {
    if (!token) return;

    let active = true;
    authApi
      .me()
      .then((res) => {
        if (!active) return;
        const verifiedUser = res.data?.user || null;
        setUser(verifiedUser);
        saveStoredAuth(token, verifiedUser);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) {
          setToken("");
          setUser(null);
          saveStoredAuth("", null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    const nextToken = res.data?.token || "";
    const nextUser = res.data?.user || null;
    setToken(nextToken);
    setUser(nextUser);
    saveStoredAuth(nextToken, nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload);
    const nextToken = res.data?.token || "";
    const nextUser = res.data?.user || null;
    setToken(nextToken);
    setUser(nextUser);
    saveStoredAuth(nextToken, nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(() => {
    authApi.logout().catch(() => {});
    setToken("");
    setUser(null);
    saveStoredAuth("", null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      authLoading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout
    }),
    [user, token, authLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
