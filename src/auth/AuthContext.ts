import { createContext } from "react";
import type { User } from "../types";
import type { RegisterInput } from "../api/auth";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

export interface AuthValue {
  status: AuthStatus;
  user: User | null;
  /** A friendly message for the login page (e.g. "Your session has ended"). */
  notice: string;
  /** Set when the server could not be reached while checking the session. */
  errorMessage: string;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-load the current user from the server (e.g. after editing your own account). */
  refresh: () => Promise<void>;
  /** Try the session check again after a connection error. */
  retry: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);
