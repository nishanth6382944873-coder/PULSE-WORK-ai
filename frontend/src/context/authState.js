import { createContext, useContext } from "react";
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from "../services/api";

export const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

export function readStoredAuth() {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY) || "";
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token, user };
  } catch {
    return { token: "", user: null };
  }
}

export function saveStoredAuth(token, user) {
  try {
    if (token && user) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}
