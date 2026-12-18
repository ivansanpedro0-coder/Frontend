import { useState } from "react";
import { useAuth } from "../auth/useAuth";

// The strip at the top of every logged-in page: who you are + Log out.
export default function UserBar() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const initials = `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase();

  const onLogout = async () => {
    setBusy(true);
    await logout();
  };

  return (
    <div className="userbar">
      <span className="avatar">{initials}</span>
      <div className="who">
        <strong>
          {user.first_name} {user.last_name}
        </strong>
        <small>{user.email}</small>
      </div>
      <span className={`role-badge ${user.role}`}>{user.role}</span>
      <button className="btn ghost small" onClick={onLogout} disabled={busy}>
        {busy ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}
