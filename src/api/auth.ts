
import type { User } from "../types";
import { request, TAB_SESSION_KEY, TAB_TOKEN_KEY } from "./users";

interface AuthResponse {
  data: User;
  tabSessionId: string;
  accessToken: string;
}

const saveTabSession = (tabSessionId: string) => {
  if (!tabSessionId) {
    throw new Error("The server did not return a tab session ID.");
  }

  sessionStorage.setItem(TAB_SESSION_KEY, tabSessionId);
};

const saveTabAuth = (response: AuthResponse) => {
  saveTabSession(response.tabSessionId);
  if (!response.accessToken) throw new Error("The server did not return a tab access token.");
  sessionStorage.setItem(TAB_TOKEN_KEY, response.accessToken);
};

export const login = async (
  email: string,
  password: string
): Promise<User> => {
  const response = await request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  saveTabAuth(response);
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

  saveTabAuth(response);
  return response.data;
};

export const logout = async (): Promise<void> => {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } finally {
    sessionStorage.removeItem(TAB_SESSION_KEY);
    sessionStorage.removeItem(TAB_TOKEN_KEY);
  }
};

export const getCurrentUser = async (): Promise<User> =>
  (await request<{ data: User }>("/api/auth/me")).data;

export const heartbeat = async (): Promise<void> => {
  await request("/api/auth/heartbeat", {
    method: "POST",
  });
};
