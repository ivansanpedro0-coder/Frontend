import { useEffect } from "react";
import "./App.css";
import { AuthProvider } from "./auth/AuthProvider";
import { useAuth } from "./auth/useAuth";
import AdminDashboard from "./components/AdminDashboard";
import LoginPage from "./components/LoginPage";
import UserHome from "./components/UserHome";

function Gate() {
  const { status, user, errorMessage, retry } = useAuth();

  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    const expected = user.role === "admin" ? "/admin/" : "/member/";
    if (!window.location.pathname.startsWith(expected)) {
      window.history.replaceState({}, "", user.role === "admin" ? "/admin/dashboard" : "/member/dashboard");
    }
  }, [status, user]);

  if (status === "loading") return <div className="screen-center"><div className="spinner" aria-label="Loading" /><p className="sub">Checking your session...</p></div>;
  if (status === "error") return <div className="screen-center"><div className="modal login-card"><h2>Cannot reach the server</h2><div className="alert error">{errorMessage}</div><button className="btn primary login-submit" onClick={() => void retry()}>Try again</button></div></div>;
  if (status === "unauthenticated" || !user) return <LoginPage />;
  return user.role === "admin" ? <AdminDashboard /> : <UserHome />;
}

export default function App() {
  return <AuthProvider><Gate /></AuthProvider>;
}
