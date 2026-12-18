
import type { User } from "../types";
import { request, TAB_SESSION_KEY } from "./users";

interface AuthResponse {
  data: User;
  tabSessionId: string;
}

const saveTabSession = (tabSessionId: string) => {
  if (!tabSessionId) {
    throw new Error("The server did not return a tab session ID.");
  }

  sessionStorage.setItem(TAB_SESSION_KEY, tabSessionId);
};

export const login = async (
  email: string,
  password: string
): Promise<User> => {
  const response = await request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  saveTabSession(response.tabSessionId);
  return response.data;
};

export interface RegisterInput {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone_number?: string;
}

export const register = async (input: RegisterInput): Promise<User> => {
  const response = await request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });

  saveTabSession(response.tabSessionId);
  return response.data;
};

export const logout = async (): Promise<void> => {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } finally {
    sessionStorage.removeItem(TAB_SESSION_KEY);
  }
};

export const getCurrentUser = async (): Promise<User> =>
  (await request<{ data: User }>("/api/auth/me")).data;

export const heartbeat = async (): Promise<void> => {
  await request("/api/auth/heartbeat", {
    method: "POST",
  });
};
