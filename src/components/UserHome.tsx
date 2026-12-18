import { useAuth } from "../auth/useAuth";
import UserBar from "./UserBar";

// What a normal (non-admin) user sees: their own account only.
export default function UserHome() {
  const { user } = useAuth();
  if (!user) return null;

  const rows: [string, string][] = [
    ["First name", user.first_name],
    ["Last name", user.last_name],
    ["Email", user.email],
    ["Phone", user.phone_number || "—"],
    ["Member since", user.date ? user.date.slice(0, 10) : "—"],
  ];

  return (
    <div className="page">
      <UserBar />

      <header className="top">
        <div>
          <span className="eyebrow">MY ACCOUNT</span>
          <h1>Welcome, {user.first_name}</h1>
          <p className="sub">You are signed in with standard access.</p>
        </div>
      </header>

      <section className="users-section">
        <div className="section-heading">
          <div>
            <h2>Your details</h2>
            <p>Only an administrator can add, edit or remove accounts.</p>
          </div>
        </div>

        <dl className="profile-grid">
          {rows.map(([label, value]) => (
            <div className="profile-item" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="profile-item">
            <dt>Role</dt>
            <dd>
              <span className={`role-badge ${user.role}`}>{user.role}</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
