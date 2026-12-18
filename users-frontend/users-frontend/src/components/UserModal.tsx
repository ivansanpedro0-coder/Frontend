
import { FormEvent, useState } from "react";
import type { User, UserForm } from "../types";
import { ApiError } from "../api/users";

interface Props {
  user: User | null;
  onClose: () => void;
  onSubmit: (form: UserForm) => Promise<void>;
}

export default function UserModal({ user, onClose, onSubmit }: Props) {
  const editing = user !== null;

  const [form, setForm] = useState<UserForm>({
    first_name: user?.first_name ?? "",
    last_name: user?.last_name ?? "",
    email: user?.email ?? "",
    phone_number: user?.phone_number ?? "",
    password: "",
    date: user?.date ? user.date.slice(0, 10) : "",
    role: user?.role ?? "user",
  });

  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof UserForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((f) => ({ ...f, [k]: e.target.value }));
    };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSaving(true);

    try {
      await onSubmit(form);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.details.length ? err.details : [err.message]);
      } else {
        setErrors([
          err instanceof Error ? err.message : "Something went wrong.",
        ]);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={onClose}>
      <form
        className="modal"
        onSubmit={submit}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2>{editing ? "Edit user" : "Add user"}</h2>
        <p style={{ color: "red", fontSize: "18px" }}>
  ROLE TEST - USER / ADMIN
</p>
        {errors.length > 0 && (
          <ul className="alert error">
            {errors.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        )}

        <div className="row">
          <label>
            First name
            <input
              value={form.first_name}
              onChange={set("first_name")}
              maxLength={50}
              required
            />
          </label>

          <label>
            Last name
            <input
              value={form.last_name}
              onChange={set("last_name")}
              maxLength={50}
              required
            />
          </label>
        </div>

        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={set("email")}
            maxLength={100}
            required
          />
        </label>

        <div className="row">
          <label>
            Phone <span className="hint">(optional)</span>
            <input
              value={form.phone_number}
              onChange={set("phone_number")}
              maxLength={50}
            />
          </label>

          <label>
            Date <span className="hint">(optional)</span>
            <input
              type="date"
              value={form.date}
              onChange={set("date")}
            />
          </label>
        </div>

        {/* ROLE SELECTION */}
        <label>
          Account role
          <select value={form.role} onChange={set("role")}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        <label>
          Password
          {editing && (
            <span className="hint">(leave blank to keep current)</span>
          )}
          <input
            type="password"
            value={form.password}
            onChange={set("password")}
            minLength={8}
            maxLength={72}
            required={!editing}
            autoComplete="new-password"
          />
        </label>

        <div className="actions">
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="btn primary"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : editing
                ? "Save changes"
                : "Create user"}
          </button>
        </div>
      </form>
    </div>
  );
}
