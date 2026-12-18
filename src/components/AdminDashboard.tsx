
import { useCallback, useEffect, useMemo, useState } from "react";
import type { User, UserForm } from "../types";
import * as api from "../api/users";
import { useAuth } from "../auth/useAuth";
import UserModal from "./UserModal";

import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Headset,
  WalletCards,
  ArrowLeftRight,
  History,
  Activity,
  Bell,
  FileBarChart,
  Settings,
  UserCircle,
  LogOut,
  RefreshCw,
  Plus,
  Search,
  ArrowRight,
  Building2,
} from "lucide-react";

type Toast = { kind: "ok" | "error"; text: string } | null;

type NavItem = {
  label: string;
  url: string;
  icon: LucideIcon;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const groups: NavGroup[] = [
  {
    title: "MAIN",
    items: [
      { label: "Dashboard", url: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Member Management", url: "/admin/members", icon: Users },
      { label: "Messages", url: "/admin/messages", icon: MessageSquare },
      { label: "Support Management", url: "/admin/support", icon: Headset },
    ],
  },
  {
    title: "FINANCIAL MANAGEMENT",
    items: [
      { label: "Bill Payments", url: "/admin/payments", icon: WalletCards },
      { label: "Transfer Management", url: "/admin/transfers", icon: ArrowLeftRight },
      { label: "Transaction History", url: "/admin/transactions", icon: History },
    ],
  },
  {
    title: "SYSTEM MANAGEMENT",
    items: [
      { label: "Activity Logs", url: "/admin/logs", icon: Activity },
      { label: "Notifications", url: "/admin/notifications", icon: Bell },
      { label: "Reports", url: "/admin/reports", icon: FileBarChart },
      { label: "Settings", url: "/admin/settings", icon: Settings },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "Admin Profile", url: "/admin/profile", icon: UserCircle },
    ],
  },
];

const titles: Record<string, string> = Object.fromEntries(
  groups.flatMap((group) =>
    group.items.map((item) => [item.url, item.label])
  )
);

export default function AdminDashboard() {
  const { user: me, refresh: refreshMe, logout } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ user: User | null } | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  const [path, setPath] = useState(
    window.location.pathname.startsWith("/admin/")
      ? window.location.pathname
      : "/admin/dashboard"
  );

  const [logoutBusy, setLogoutBusy] = useState(false);

  const navigate = (next: string) => {
    window.history.pushState({}, "", next);
    setPath(next);
  };

  useEffect(() => {
    const pop = () => setPath(window.location.pathname);

    window.addEventListener("popstate", pop);

    return () => window.removeEventListener("popstate", pop);
  }, []);

  const load = useCallback(async (initial = false) => {
    if (initial) setLoading(true);

    setRefreshing(true);
    setError("");

    try {
      setUsers(await api.listUsers());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load members."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    if (!toast) return;

    const t = setTimeout(() => setToast(null), 3500);

    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return q
      ? users.filter((u) =>
          [
            u.first_name,
            u.last_name,
            u.email,
            u.phone_number ?? "",
          ].some((v) => v.toLowerCase().includes(q))
        )
      : users;
  }, [users, search]);

  const save = async (form: UserForm) => {
    try {
      if (modal?.user) {
        await api.updateUser(modal.user.id, form);
      } else {
        await api.createUser(form);
      }

      setToast({
        kind: "ok",
        text: modal?.user ? "Member updated." : "Member created.",
      });

      const self = modal?.user?.id === me?.id;

      setModal(null);

      await load();

      if (self) await refreshMe();
    } catch (e) {
      setToast({
        kind: "error",
        text: e instanceof Error ? e.message : "Save failed.",
      });

      throw e;
    }
  };

  const remove = async () => {
    if (!confirmDelete) return;

    try {
      await api.deleteUser(confirmDelete.id);

      setToast({ kind: "ok", text: "Member deleted." });

      setConfirmDelete(null);

      await load();
    } catch (e) {
      setToast({
        kind: "error",
        text: e instanceof Error ? e.message : "Delete failed.",
      });

      setConfirmDelete(null);
    }
  };

  const activeTitle = titles[path] ?? "Dashboard";

  const initials = (u: User) =>
    `${u.first_name[0] ?? ""}${u.last_name[0] ?? ""}`.toUpperCase();

  return (
    <div className="dash-shell admin-shell">
      <aside className="dash-sidebar">
        <div className="brand-mark">
          <span>SR</span>

          <div>
            <b>STO ROSARIO</b>
            <small>ADMIN CONSOLE</small>
          </div>
        </div>

        <div className="sidebar-navigation">
          {groups.map((group) => (
            <div className="nav-group" key={group.title}>
              <small>{group.title}</small>

              {group.items.map((item) => {
                const Icon = item.icon;
                const selected = path === item.url;

                return (
                  <button
                    key={item.url}
                    className={`nav-link ${selected ? "selected" : ""}`}
                    onClick={() => navigate(item.url)}
                    aria-current={selected ? "page" : undefined}
                  >
                    <Icon
                      className="nav-icon"
                      size={19}
                      strokeWidth={1.9}
                    />

                    <span className="nav-label">{item.label}</span>

                    {selected && (
                      <span className="nav-active-indicator" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <button
            className="nav-link logout-link"
            onClick={async () => {
              setLogoutBusy(true);
              await logout();
            }}
            disabled={logoutBusy}
          >
            <LogOut size={19} strokeWidth={1.9} />
            <span>{logoutBusy ? "Signing out…" : "Logout"}</span>
          </button>

          <div className="sidebar-footer-brand">
            <Building2 size={15} />
            <span>Sto Rosario Cooperative</span>
          </div>
        </div>
      </aside>

      <main className="dash-main">
        <header className="dash-topbar">
          <div>
            <span className="crumb">STO ROSARIO / ADMIN</span>
            <h1>{activeTitle}</h1>
          </div>

          <div className="top-user">
            <span className="top-avatar">
              {me?.first_name?.[0] ?? "A"}
            </span>

            <div>
              <b>
                {me?.first_name} {me?.last_name}
              </b>
              <small>Administrator</small>
            </div>
          </div>
        </header>

        {path === "/admin/dashboard" ? (
          <>
            <div className="welcome-panel">
              <div>
                <span className="eyebrow">OVERVIEW</span>
                <h2>Good day, {me?.first_name}.</h2>
                <p>
                  Here’s what’s happening across your member accounts.
                </p>
              </div>

              <button
                className="btn primary"
                onClick={() => navigate("/admin/members")}
              >
                Manage members <ArrowRight size={17} />
              </button>
            </div>

            <div className="dash-stats">
              <article>
                <span>Total registered members</span>
                <strong>{loading ? "—" : users.length}</strong>
                <small>All account records</small>
              </article>

              <article>
                <span>Administrator accounts</span>
                <strong>
                  {loading
                    ? "—"
                    : users.filter((u) => u.role === "admin").length}
                </strong>
                <small>Privileged accounts</small>
              </article>

              <article>
                <span>Member accounts</span>
                <strong>
                  {loading
                    ? "—"
                    : users.filter((u) => u.role === "user").length}
                </strong>
                <small>Standard accounts</small>
              </article>

              <article>
                <span>Searchable directory</span>
                <strong>{loading ? "—" : filtered.length}</strong>
                <small>Current directory results</small>
              </article>
            </div>

            <section className="dash-panel">
              <div className="panel-head">
                <div>
                  <h2>Recent members</h2>
                  <p>
                    Latest accounts in the registered member directory.
                  </p>
                </div>

                <button
                  className="btn ghost"
                  onClick={() => navigate("/admin/members")}
                >
                  View all members
                </button>
              </div>

              {loading ? (
                <p className="empty">Loading member records…</p>
              ) : users.length === 0 ? (
                <p className="empty">No member records found.</p>
              ) : (
                <div className="member-preview">
                  {users.slice(0, 5).map((u) => (
                    <div className="preview-row" key={u.id}>
                      <span className="avatar">{initials(u)}</span>

                      <div>
                        <b>
                          {u.first_name} {u.last_name}
                        </b>
                        <small>{u.email}</small>
                      </div>

                      <span className={`role-badge ${u.role}`}>
                        {u.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : path === "/admin/members" ? (
          <section className="dash-panel">
            <div className="panel-head">
              <div>
                <h2>Member management</h2>
                <p>
                  View, search, create, edit, and remove registered accounts.
                </p>
              </div>

              <div className="panel-actions">
                <button
                  className="btn ghost"
                  onClick={() => void load()}
                  disabled={refreshing}
                >
                  <RefreshCw
                    size={16}
                    className={refreshing ? "spin-icon" : ""}
                  />
                  {refreshing ? "Refreshing…" : "Refresh"}
                </button>

                <button
                  className="btn primary"
                  onClick={() => setModal({ user: null })}
                >
                  <Plus size={17} />
                  Add member
                </button>
              </div>
            </div>

            <div className="toolbar">
              <div className="search-wrap">
                <Search size={18} />
                <input
                  className="search"
                  placeholder="Search name, email or phone…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="alert error">
                {error}
                <button className="link" onClick={() => void load()}>
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <p className="empty">Loading members…</p>
            ) : filtered.length === 0 ? (
              <p className="empty">No matching member accounts.</p>
            ) : (
              <div className="card">
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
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
                            <span className="avatar">{initials(u)}</span>
                            {u.first_name} {u.last_name}
                          </div>
                        </td>

                        <td>{u.email}</td>

                        <td>
                          <span className={`role-badge ${u.role}`}>
                            {u.role}
                          </span>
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
                              disabled={u.id === me?.id}
                              onClick={() => setConfirmDelete(u)}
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
        ) : (
          <section className="dash-panel unavailable-panel">
            <div className="feature-icon">
              <Building2 size={27} />
            </div>

            <h2>{activeTitle}</h2>

            <p>
              This section is part of the dashboard navigation, but it is not
              connected to a backend feature yet.
            </p>

            <p className="muted-note">
              The current database schema supports account management only.
              Transactions, payments, transfers, support tickets, messages,
              activity logs, and notifications need their own tables and
              secured API endpoints before they can display real data or
              perform actions.
            </p>

            {path === "/admin/profile" && me && (
              <div className="profile-grid">
                <div className="profile-item">
                  <dt>Name</dt>
                  <dd>
                    {me.first_name} {me.last_name}
                  </dd>
                </div>

                <div className="profile-item">
                  <dt>Email</dt>
                  <dd>{me.email}</dd>
                </div>

                <div className="profile-item">
                  <dt>Phone</dt>
                  <dd>{me.phone_number || "—"}</dd>
                </div>

                <div className="profile-item">
                  <dt>Account role</dt>
                  <dd>Administrator</dd>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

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
            <h2>Delete member?</h2>

            <p>
              Remove{" "}
              <b>
                {confirmDelete.first_name} {confirmDelete.last_name}
              </b>
              ?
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
                onClick={() => void remove()}
              >
                Delete member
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
