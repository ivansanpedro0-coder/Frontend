import type { User } from "../types";
import { request } from "./users";

export const login = async (email: string, password: string): Promise<User> =>
  (
    await request<{ data: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })
  ).data;

export interface RegisterInput {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone_number?: string;
}

export const register = async (input: RegisterInput): Promise<User> =>
  (await request<{ data: User }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  })).data;

export const logout = async (): Promise<void> => {
  await request("/api/auth/logout", { method: "POST" });
};

export const getCurrentUser = async (): Promise<User> =>
  (await request<{ data: User }>("/api/auth/me")).data;
