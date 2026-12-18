import { useCallback, useEffect, useMemo, useState } from "react";
import type { User, UserForm } from "./types";
import * as api from "./api/users";
import UserModal from "./components/UserModal";

type Toast = { kind: "ok" | "error"; text: string } | null;

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ user: User | null } | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setUsers(await api.listUsers());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.first_name, u.last_name, u.email, u.phone_number ?? ""].some((v) => v.toLowerCase().includes(q))
    );
  }, [users, search]);

  const save = async (form: UserForm) => {
    if (modal?.user) {
      await api.updateUser(String(modal.user.id), form);
      setToast({ kind: "ok", text: "User updated." });
    } else {
      await api.createUser(form);
      setToast({ kind: "ok", text: "User created." });
    }
    setModal(null);
    await load();
  };

  const remove = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteUser(String(confirmDelete.id));
      setToast({ kind: "ok", text: "User deleted." });
      await load();
    } catch (e) {
      setToast({ kind: "error", text: e instanceof Error ? e.message : "Delete failed." });
    }
    setConfirmDelete(null);
  };

  const initials = (u: User) => `${u.first_name[0] ?? ""}${u.last_name[0] ?? ""}`.toUpperCase();

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>User Manager</h1>
          <p className="sub">{loading ? "Loading…" : `${users.length} user${users.length === 1 ? "" : "s"}`}</p>
        </div>
        <button className="btn primary" onClick={() => setModal({ user: null })}>
          + Add user
        </button>
      </header>

      <div className="toolbar">
        <input
          className="search"
          placeholder="Search by name, email or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn ghost" onClick={load} disabled={loading}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert error">
          {error} <button className="link" onClick={load}>Retry</button>
        </div>
      )}

      {!error && !loading && filtered.length === 0 && (
        <div className="empty">{users.length === 0 ? "No users yet. Add your first one." : "No users match your search."}</div>
      )}

      {filtered.length > 0 && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th className="hide-sm">Phone</th>
                <th className="hide-sm">Date</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="name">
                      <span className="avatar">{initials(u)}</span>
                      {u.first_name} {u.last_name}
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td className="hide-sm">{u.phone_number || "—"}</td>
                  <td className="hide-sm">{u.date ? u.date.slice(0, 10) : "—"}</td>
                  <td className="cell-actions">
                    <button className="btn small ghost" onClick={() => setModal({ user: u })}>
                      Edit
                    </button>
                    <button className="btn small danger" onClick={() => setConfirmDelete(u)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && <UserModal user={modal.user} onClose={() => setModal(null)} onSubmit={save} />}

      {confirmDelete && (
        <div className="overlay" onMouseDown={() => setConfirmDelete(null)}>
          <div className="modal small" onMouseDown={(e) => e.stopPropagation()}>
            <h2>Delete user?</h2>
            <p>
              This will permanently remove <strong>{confirmDelete.first_name} {confirmDelete.last_name}</strong>.
            </p>
            <div className="actions">
              <button className="btn ghost" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button className="btn danger solid" onClick={remove}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.kind}`}>{toast.text}</div>}
    </div>
  );
}
