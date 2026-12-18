import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import * as authApi from "../api/auth";
import { ApiError, setUnauthorizedHandler } from "../api/users";
import type { User } from "../types";
import { AuthContext } from "./AuthContext";
import type { AuthStatus, AuthValue } from "./AuthContext";

const SESSION_ENDED = "Your session has ended. Please log in again.";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const signedOut = useCallback((message = "") => {
    setUser(null);
    setNotice(message);
    setStatus("unauthenticated");
  }, []);

  // Asks the server "who am I?". Used when the page loads/refreshes.
  const checkSession = useCallback(
    async (endedMessage = "") => {
      try {
        const me = await authApi.getCurrentUser();
        setUser(me);
        setErrorMessage("");
        setStatus("authenticated");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          signedOut(endedMessage);
        } else {
          setErrorMessage(e instanceof Error ? e.message : "Could not check your session.");
          setStatus("error");
        }
      }
    },
    [signedOut]
  );

  // Page load / refresh: is the cookie still valid?
  useEffect(() => {
    // Fetch-on-load: the state updates happen after the server answers.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void checkSession();
  }, [checkSession]);

  // Any protected request that returns 401 sends the user back to login.
  useEffect(() => {
    setUnauthorizedHandler(() => signedOut(SESSION_ENDED));
    return () => setUnauthorizedHandler(null);
  }, [signedOut]);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      notice,
      errorMessage,
      login: async (email, password) => {
        const me = await authApi.login(email, password); // throws ApiError on bad credentials
        setUser(me);
        setNotice("");
        setStatus("authenticated");
      },
      register: async (input) => {
        const me = await authApi.register(input);
        setUser(me);
        setNotice("");
        setStatus("authenticated");
      },
      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // Even if the server can't be reached, leave the app in a logged-out state.
        }
        signedOut();
      },
      refresh: () => checkSession(SESSION_ENDED),
      retry: async () => {
        setStatus("loading");
        await checkSession();
      },
    }),
    [status, user, notice, errorMessage, signedOut, checkSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
