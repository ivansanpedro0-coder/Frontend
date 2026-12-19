
import type { User, UserForm } from "../types";

const BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:3000";

export const TAB_SESSION_KEY = "sto_rosario_tab_session";
export const TAB_TOKEN_KEY = "sto_rosario_tab_token";

export class ApiError extends Error {
  status: number;
  details: string[];

  constructor(status: number, message: string, details: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

export async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let res: Response;

  const tabSessionId =
    typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem(TAB_SESSION_KEY)
      : null;
  const tabToken =
    typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem(TAB_TOKEN_KEY)
      : null;

  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(tabSessionId ? { "X-Tab-Session": tabSessionId } : {}),
        ...(tabToken ? { Authorization: `Bearer ${tabToken}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      0,
      `Cannot reach the server at ${BASE}. Is the backend running?`
    );
  }

  let body: any = null;

  try {
    body = await res.json();
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/api/auth/")) {
      onUnauthorized?.();
    }

    throw new ApiError(
      res.status,
      body?.message || `Request failed (${res.status})`,
      body?.errors || []
    );
  }

  return body as T;
}

const clean = (form: Partial<UserForm>) =>
  Object.fromEntries(
    Object.entries(form).filter(
      ([, value]) =>
        typeof value === "string" && value.trim() !== ""
    )
  );

export const listUsers = async (): Promise<User[]> =>
  (await request<{ data: User[] }>("/api/users")).data;

export const createUser = async (form: UserForm): Promise<User> =>
  (
    await request<{ data: User }>("/api/users", {
      method: "POST",
      body: JSON.stringify(clean(form)),
    })
  ).data;

export const updateUser = async (
  id: string,
  form: Partial<UserForm>
): Promise<User> =>
  (
    await request<{ data: User }>(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(clean(form)),
    })
  ).data;

export const deleteUser = async (id: string): Promise<void> => {
  await request(`/api/users/${id}`, { method: "DELETE" });
};

export const checkHealth = async (): Promise<boolean> => {
  try {
    await request("/health");
    return true;
  } catch {
    return false;
  }
};

