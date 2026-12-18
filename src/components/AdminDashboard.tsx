
import { useCallback, useEffect, useMemo, useState } from "react";
import type { User, UserForm } from "../types";
import * as api from "../api/users";
import { useAuth } from "../auth/useAuth";
import UserBar from "./UserBar";
import UserModal from "./UserModal";

type Toast = { kind: "ok" | "error"; text: string } | null;

export default function AdminDashboard() {
  const { user: me, refresh: refreshMe } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ user: User | null } | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  const load = useCallback(async (initial = false) => {
    if (initial) {
      setLoading(true);
    }

    setRefreshing(true);
    setError("");

    try {
      const data = await api.listUsers();
      setUsers(data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load users."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(true);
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
      [u.first_name, u.last_name, u.email, u.phone_number ?? ""]
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [users, search]);

  const save = async (form: UserForm) => {
    try {
      if (modal?.user) {
        await api.updateUser(String(modal.user.id), form);
        setToast({
          kind: "ok",
          text: "User updated successfully."
        });
      } else {
        await api.createUser(form);
        setToast({
          kind: "ok",
          text: "User created successfully."
        });
      }

      const editedSelf = modal?.user?.id === me?.id;
      setModal(null);
      await load();
      // If you edited YOUR OWN account (role or password), re-check the session:
      // a demoted admin moves to the user view, a changed password logs you out.
      if (editedSelf) await refreshMe();
    } catch (e) {
      setToast({
        kind: "error",
        text: e instanceof Error ? e.message : "Save failed."
      });
      throw e;
    }
  };

  const remove = async () => {
    if (!confirmDelete) return;

    try {
      await api.deleteUser(String(confirmDelete.id));
      setToast({
        kind: "ok",
        text: "User deleted successfully."
      });

      setConfirmDelete(null);
      await load();
    } catch (e) {
      setToast({
        kind: "error",
        text: e instanceof Error ? e.message : "Delete failed."
      });
      setConfirmDelete(null);
    }
  };

  const initials = (u: User) =>
    `${u.first_name[0] ?? ""}${u.last_name[0] ?? ""}`.toUpperCase();

  return (
    <div className="page">
      <UserBar />

      <header className="top">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>User Manager</h1>
          <p className="sub">
            Manage and organize your users in one place.
          </p>
        </div>

        <button
          className="btn primary"
          onClick={() => setModal({ user: null })}
        >
          + Add user
        </button>
      </header>

      <section className="stats">
        <div className="stat-card">
          <span>Total users</span>
          <strong>{loading ? "..." : users.length}</strong>
          <small>Registered accounts</small>
        </div>

        <div className="stat-card">
          <span>Search results</span>
          <strong>{loading ? "..." : filtered.length}</strong>
          <small>Currently displayed</small>
        </div>
      </section>

      <section className="users-section">
        <div className="section-heading">
          <div>
            <h2>All users</h2>
            <p>View and manage registered users.</p>
          </div>

          <button
            className={`btn ghost refresh-btn ${refreshing ? "loading" : ""}`}
            onClick={() => load()}
            disabled={refreshing}
          >
            <span className="refresh-icon">↻</span>
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="toolbar">
          <div className="search-wrap">
            <span>⌕</span>
            <input
              className="search"
              placeholder="Search name, email or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="alert error">
            {error}
            <button
              className="link"
              onClick={() => load()}
              disabled={refreshing}
            >
              Retry
            </button>
          </div>
        )}

        {loading && (
          <div className="empty">Loading users...</div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="empty">
            <div className="empty-icon">♙</div>
            <h3>
              {users.length === 0
                ? "No users yet"
                : "No matching users"}
            </h3>
            <p>
              {users.length === 0
                ? "Add your first user to get started."
                : "Try another search term."}
            </p>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="card">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th className="hide-sm">Phone</th>
                  <th className="hide-sm">Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="name">
                        <span className="avatar">
                          {initials(u)}
                        </span>
                        <span>
                          {u.first_name} {u.last_name}
                        </span>
                      </div>
                    </td>

                    <td>{u.email}</td>

                    <td>
                      <span className={`role-badge ${u.role}`}>{u.role}</span>
                    </td>

                    <td className="hide-sm">
                      {u.phone_number || "—"}
                    </td>

                    <td className="hide-sm">
                      {u.date ? u.date.slice(0, 10) : "—"}
                    </td>

                    <td>
                      <div className="cell-actions">
                        <button
                          className="btn small ghost"
                          onClick={() => setModal({ user: u })}
                        >
                          Edit
                        </button>

                        <button
                          className="btn small danger"
                          onClick={() => setConfirmDelete(u)}
                          disabled={u.id === me?.id}
                          title={u.id === me?.id ? "You cannot delete your own account" : undefined}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <UserModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSubmit={save}
        />
      )}

      {confirmDelete && (
        <div
          className="overlay"
          onMouseDown={() => setConfirmDelete(null)}
        >
          <div
            className="modal small"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <h2>Delete user?</h2>

            <p>
              Permanently remove{" "}
              <strong>
                {confirmDelete.first_name} {confirmDelete.last_name}
              </strong>?
            </p>

            <div className="actions">
              <button
                className="btn ghost"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>

              <button
                className="btn danger solid"
                onClick={remove}
              >
                Delete user
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.kind}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}
