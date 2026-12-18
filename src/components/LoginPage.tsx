import { useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../api/users";
import { useAuth } from "../auth/useAuth";
import { Eye, EyeOff } from "lucide-react";


export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login, register, notice } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setError("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          password,
          ...(phoneNumber.trim() ? { phone_number: phoneNumber.trim() } : {}),
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.details.length ? err.details.join(" ") : err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="screen-center">
      <form className="modal login-card" onSubmit={submit} noValidate>
        <span className="eyebrow">STO ROSARIO</span>
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={mode === "login"} className={`auth-tab ${mode === "login" ? "active" : ""}`} onClick={() => switchMode("login")}>Log In</button>
          <button type="button" role="tab" aria-selected={mode === "register"} className={`auth-tab ${mode === "register" ? "active" : ""}`} onClick={() => switchMode("register")}>Register</button>
        </div>
        <h2>{mode === "login" ? "Welcome back" : "Create an account"}</h2>
        <p className="sub login-sub">
          {mode === "login" ? "Log in with your email and password to continue." : "Register to create your Sto Rosario user account."}
        </p>

        {notice && !error && mode === "login" && <div className="alert info">{notice}</div>}
        {error && <div className="alert error" role="alert">{error}</div>}

        {mode === "register" && (
          <>
            <div className="auth-name-row">
              <label>
                First name
                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" maxLength={50} required />
              </label>
              <label>
                Last name
                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" maxLength={50} required />
              </label>
            </div>
            <label>
              Phone number <span className="hint">(optional)</span>
              <input type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} autoComplete="tel" maxLength={50} />
            </label>
          </>
        )}

        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={100} autoFocus required />
        </label>

        <label>
        Password {mode === "register" && (
          <span className="hint">(at least 8 characters)</span>
        )}

        <div className="password-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            maxLength={72}
            required
          />

          <button
            type="button"
            className="show-password-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </label>

        <button type="submit" className="btn primary login-submit" disabled={
          submitting || !email.trim() || !password || (mode === "register" && (!firstName.trim() || !lastName.trim() || password.length < 8))
        }>
          {submitting ? (mode === "login" ? "Signing in..." : "Creating account...") : (mode === "login" ? "Log In" : "Create Account")}
        </button>
        {mode === "register" && <p className="auth-security-note">New registrations receive a standard User account. Admin access can only be assigned by an existing administrator.</p>}
      </form>
    </div>
  );
}
