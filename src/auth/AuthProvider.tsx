
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import * as authApi from "../api/auth";
import { ApiError, setUnauthorizedHandler } from "../api/users";
import type { User } from "../types";
import { AuthContext } from "./AuthContext";
import type { AuthStatus, AuthValue } from "./AuthContext";

const SESSION_ENDED = "Your session has ended. Please log in again.";
const SESSION_IDLE_TIMEOUT_MS = 2 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = 15 * 1000;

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

  const checkSession = useCallback(
    async (endedMessage = "") => {
      try {
        const me = await authApi.getCurrentUser();

        setUser(me);
        setErrorMessage("");
        setStatus("authenticated");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          signedOut(endedMessage);
        } else {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not check your session."
          );
          setStatus("error");
        }
      }
    },
    [signedOut]
  );

  // Check authentication when the page loads or refreshes.
  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  // Handle unauthorized requests.
  useEffect(() => {
    setUnauthorizedHandler(() => signedOut(SESSION_ENDED));

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [signedOut]);

  // Keep the session alive only while the user is actively using the app.
  // Two minutes without interaction signs the user out on this tab.
  useEffect(() => {
    if (status !== "authenticated") return;

    let active = true;
    let lastActivityAt = Date.now();
    let lastHeartbeatAt = 0;

    const markActivity = () => {
      lastActivityAt = Date.now();
    };

    const activityEvents = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, markActivity, { passive: true })
    );

    const checkSessionActivity = async () => {
      if (!active) return;

      if (Date.now() - lastActivityAt >= SESSION_IDLE_TIMEOUT_MS) {
        signedOut(SESSION_ENDED);
        return;
      }

      if (Date.now() - lastHeartbeatAt < HEARTBEAT_INTERVAL_MS) return;
      lastHeartbeatAt = Date.now();

      try {
        await authApi.heartbeat();
      } catch (error) {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          signedOut(SESSION_ENDED);
        } else {
          console.error("Heartbeat failed:", error);
        }
      }
    };

    void checkSessionActivity();
    const interval = window.setInterval(() => {
      void checkSessionActivity();
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
      activityEvents.forEach((eventName) =>
        window.removeEventListener(eventName, markActivity)
      );
    };
  }, [status, signedOut]);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      notice,
      errorMessage,

      login: async (email, password) => {
        const me = await authApi.login(email, password);

        setUser(me);
        setNotice("");
        setErrorMessage("");
        setStatus("authenticated");
      },

      register: async (input) => {
        const me = await authApi.register(input);

        setUser(me);
        setNotice("");
        setErrorMessage("");
        setStatus("authenticated");
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // Continue logging out locally if the server is unavailable.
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

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
