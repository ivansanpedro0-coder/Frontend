import "./App.css";
import { AuthProvider } from "./auth/AuthProvider";
import { useAuth } from "./auth/useAuth";
import AdminDashboard from "./components/AdminDashboard";
import LoginPage from "./components/LoginPage";
import UserHome from "./components/UserHome";

// The "gatekeeper": decides what to show based on the login state.
function Gate() {
  const { status, user, errorMessage, retry } = useAuth();

  if (status === "loading") {
    return (
      <div className="screen-center">
        <div className="spinner" aria-label="Loading" />
        <p className="sub">Checking your session...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="screen-center">
        <div className="modal login-card">
          <h2>Cannot reach the server</h2>
          <div className="alert error">{errorMessage}</div>
          <button className="btn primary login-submit" onClick={() => void retry()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  // Not logged in -> login page (this is also what runs first on every visit).
  if (status === "unauthenticated" || !user) return <LoginPage />;

  // Logged in -> the screen depends on the role.
  return user.role === "admin" ? <AdminDashboard /> : <UserHome />;
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
