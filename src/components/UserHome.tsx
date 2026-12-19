import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import Messenger, { appendMemberMessage } from "./Messenger";
import { getMessages } from "../api/messages";

type DemoTransaction = { id: number; kind: string; detail: string; amount: string; date: string; status: string };
const links = [
  { title: "MAIN", items: [["Dashboard", "/member/dashboard"], ["Profile", "/member/profile"], ["Messages", "/member/messages"], ["Support", "/member/support"]] },
  { title: "TRANSACTIONS", items: [["Pay Bills", "/member/pay-bills"], ["Transfer", "/member/transfer"], ["Transaction History", "/member/transactions"]] },
  { title: "ACCOUNT", items: [["Activity Logs", "/member/logs"], ["Settings", "/member/settings"]] },
] as const;
const titles: Record<string, string> = Object.fromEntries(links.flatMap(g => g.items.map(([n, p]) => [p, n])));
const today = () => new Date().toLocaleString();

export default function UserHome() {
  const { user, logout } = useAuth();
  const [path, setPath] = useState(window.location.pathname.startsWith("/member/") ? window.location.pathname : "/member/dashboard");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [unread, setUnread] = useState(0);
  const [logs, setLogs] = useState<string[]>(["You signed in to your member account."]);
  const [demoTransactions, setDemoTransactions] = useState<DemoTransaction[]>([]);
  const [billType, setBillType] = useState("Water bill");
  const [billRef, setBillRef] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [supportSubject, setSupportSubject] = useState("Account inquiry");
  const [supportBody, setSupportBody] = useState("");
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [compactView, setCompactView] = useState(false);

  useEffect(() => {
    const pop = () => { setPath(window.location.pathname); setNotice(""); };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => { let active = true; if (user) void getMessages().then(messages => { if (active) setUnread(messages.filter(m => m.senderId !== user.id && !m.readBy.includes(user.id)).length); }).catch(() => undefined); return () => { active = false; }; }, [user?.id]);
  useEffect(() => { document.body.dataset.memberCompact = compactView ? "true" : "false"; return () => { delete document.body.dataset.memberCompact; }; }, [compactView]);
  const navigate = (p: string) => { window.history.pushState({}, "", p); setPath(p); setNotice(""); setLogs(old => [`Opened ${titles[p] ?? "Dashboard"} · ${today()}`, ...old]); };
  const addDemo = (kind: string, detail: string, amount: string) => {
    setDemoTransactions(old => [{ id: Date.now(), kind, detail, amount, date: today(), status: "Demo request created" }, ...old]);
    setNotice(`${kind} demo request created. No money was moved and no payment was made.`);
    setLogs(old => [`Created ${kind.toLowerCase()} demo request · ${today()}`, ...old]);
  };
  if (!user) return null;
  const title = titles[path] ?? "Dashboard";
  const initials = `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase();
  const profile = [["First name", user.first_name], ["Last name", user.last_name], ["Email", user.email], ["Phone number", user.phone_number || "—"], ["Date registered", user.date ? user.date.slice(0, 10) : "—"]];

  const activity = [...logs, ...demoTransactions.map(t => `${t.kind}: ${t.detail} · ${t.date}`)];
  const inputClass = "member-input";
  const submitSupport = async (e: FormEvent) => { e.preventDefault(); if (!supportBody.trim() || !user) return; try { await appendMemberMessage(user, `Support request · ${supportSubject}\n\n${supportBody.trim()}`); setSupportBody(""); setNotice("Your support request was sent to the administrator inbox."); setLogs(old => [`Submitted a support request · ${today()}`, ...old]); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not send support request."); } };

  return <div className="dash-shell member-shell">
    <aside className="dash-sidebar"><div className="brand-mark"><span>SR</span><div><b>STO ROSARIO</b><small>MEMBER PORTAL</small></div></div>
      {links.map(g => <div className="nav-group" key={g.title}><small>{g.title}</small>{g.items.map(([label, url]) => <button key={url} className={`nav-link ${path === url ? "selected" : ""}`} onClick={() => navigate(url)}><span className="nav-dot" />{label}{label === "Messages" && unread > 0 ? <em className="member-count">{unread}</em> : null}</button>)}</div>)}
      <button className="nav-link logout-link" disabled={busy} onClick={async () => { setBusy(true); await logout(); }}>↪ {busy ? "Signing out…" : "Logout"}</button>
    </aside>
    <main className="dash-main"><header className="dash-topbar"><div><span className="crumb">STO ROSARIO / MEMBER</span><h1>{title}</h1></div><div className="top-user"><span className="top-avatar">{initials}</span><div><b>{user.first_name} {user.last_name}</b><small>Member account</small></div></div></header>
      {notice && <div className="member-notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss">×</button></div>}
      {path === "/member/dashboard" && <>
        <div className="welcome-panel member-welcome"><div><span className="eyebrow">MEMBER PORTAL</span><h2>Welcome back, {user.first_name}!</h2><p>Manage your account, send a message, and explore your member services.</p></div><button className="btn primary" onClick={() => navigate("/member/profile")}>View my profile →</button></div>
        <div className="dash-stats member-stats"><article><span>Account status</span><strong className="status-active">Active</strong><small>You are signed in securely</small></article><article><span>Account type</span><strong>Member</strong><small>Personal account access</small></article><article><span>Unread messages</span><strong>{unread}</strong><small>Messages in your inbox</small></article></div>
        <div className="member-columns"><section className="dash-panel"><div className="panel-head"><div><h2>Quick actions</h2><p>Open a member service.</p></div></div><div className="quick-actions"><button onClick={() => navigate("/member/profile")}><span>◎</span><b>My profile</b><small>View account details</small></button><button onClick={() => navigate("/member/messages")}><span>✉</span><b>Messages</b><small>Write or read messages</small></button><button onClick={() => navigate("/member/support")}><span>?</span><b>Get support</b><small>Send a support request</small></button><button onClick={() => navigate("/member/pay-bills")}><span>▤</span><b>Bill payment demo</b><small>Try a sample request</small></button><button onClick={() => navigate("/member/transfer")}><span>⇄</span><b>Transfer demo</b><small>Try a sample request</small></button><button onClick={() => navigate("/member/transactions")}><span>◷</span><b>Activity</b><small>View demo requests</small></button></div></section>
          <section className="dash-panel"><div className="panel-head"><div><h2>Account details</h2><p>Your registered information.</p></div><button className="text-action" onClick={() => navigate("/member/profile")}>View profile</button></div><div className="member-preview">{profile.slice(0, 3).map(([k, v]) => <div className="detail-row" key={k}><small>{k}</small><b>{v}</b></div>)}</div></section></div>
      </>}
      {path === "/member/profile" && <section className="dash-panel"><div className="panel-head"><div><h2>My profile</h2><p>Your personal account information.</p></div></div><div className="profile-grid">{profile.map(([k, v]) => <div className="profile-item" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</div><p className="muted-note">Profile details are managed by the administrator. Contact support if any information needs to be corrected.</p><button className="btn primary" onClick={() => navigate("/member/support")}>Request a profile update</button></section>}
      {path === "/member/messages" && <Messenger me={user} mode="member" />}
      {path === "/member/support" && <section className="dash-panel"><div className="panel-head"><div><h2>Support center</h2><p>Submit a question or request for the administrator.</p></div></div><form className="member-form" onSubmit={submitSupport}><label>Request type<select className={inputClass} value={supportSubject} onChange={e => setSupportSubject(e.target.value)}><option>Account inquiry</option><option>Profile correction</option><option>Login assistance</option><option>Other concern</option></select></label><label>Describe your concern<textarea className={inputClass} rows={5} value={supportBody} onChange={e => setSupportBody(e.target.value)} placeholder="Tell us how we can help..." required /></label><button className="btn primary" type="submit">Submit support request</button></form><p className="muted-note">Support requests are sent as messages to the administrator and stored in the application database.</p></section>}
      {path === "/member/pay-bills" && <section className="dash-panel"><div className="panel-head"><div><h2>Bill payment demonstration</h2><p>Try filling out a sample bill request.</p></div><span className="member-pill">Demo only</span></div><div className="demo-warning">This is a user-interface demonstration. No payment will be processed and no money will be collected.</div><form className="member-form" onSubmit={e => { e.preventDefault(); if (Number(billAmount) <= 0) return; addDemo("Bill payment", `${billType} · Reference ${billRef || "not provided"}`, `₱${Number(billAmount).toFixed(2)}`); setBillAmount(""); setBillRef(""); }}><label>Bill type<select className={inputClass} value={billType} onChange={e => setBillType(e.target.value)}><option>Water bill</option><option>Electricity bill</option><option>Internet bill</option><option>Other bill</option></select></label><label>Account / reference number<input className={inputClass} value={billRef} onChange={e => setBillRef(e.target.value)} placeholder="Sample reference number" /></label><label>Amount (₱)<input className={inputClass} type="number" min="1" step="0.01" value={billAmount} onChange={e => setBillAmount(e.target.value)} placeholder="0.00" required /></label><button className="btn primary" type="submit">Create demo request</button></form></section>}
      {path === "/member/transfer" && <section className="dash-panel"><div className="panel-head"><div><h2>Transfer demonstration</h2><p>Preview a sample transfer request form.</p></div><span className="member-pill">Demo only</span></div><div className="demo-warning">No real bank connection exists. This form does not send funds or contact a financial institution.</div><form className="member-form" onSubmit={e => { e.preventDefault(); if (Number(transferAmount) <= 0) return; addDemo("Transfer", `Sample recipient: ${recipient}`, `₱${Number(transferAmount).toFixed(2)}`); setRecipient(""); setTransferAmount(""); }}><label>Recipient name<input className={inputClass} value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="Enter sample recipient" required /></label><label>Amount (₱)<input className={inputClass} type="number" min="1" step="0.01" value={transferAmount} onChange={e => setTransferAmount(e.target.value)} placeholder="0.00" required /></label><button className="btn primary" type="submit">Create demo transfer</button></form></section>}
      {path === "/member/transactions" && <section className="dash-panel"><div className="panel-head"><div><h2>Transaction history</h2><p>Sample requests created during this browser session.</p></div><span className="member-pill">{demoTransactions.length} records</span></div><div className="demo-warning">These are demonstration records, not actual bank transactions or payment receipts.</div>{demoTransactions.length ? <div className="member-table-wrap"><table className="member-table"><thead><tr><th>Type</th><th>Details</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead><tbody>{demoTransactions.map(t => <tr key={t.id}><td>{t.kind}</td><td>{t.detail}</td><td>{t.amount}</td><td>{t.date}</td><td><span className="member-pill">{t.status}</span></td></tr>)}</tbody></table></div> : <p className="member-empty">No demo requests yet. Try the Bill Payment or Transfer demonstration.</p>}</section>}
      {path === "/member/logs" && <section className="dash-panel"><div className="panel-head"><div><h2>Activity logs</h2><p>Recent actions in this member portal session.</p></div><button className="text-action" onClick={() => setLogs([])}>Clear logs</button></div><div className="member-list">{activity.length ? activity.map((item, i) => <article className="member-list-item" key={`${item}-${i}`}><span className="activity-dot"/><div><b>{item}</b><small>Local demonstration activity</small></div></article>) : <p className="member-empty">No activity recorded.</p>}</div></section>}
      {path === "/member/settings" && <section className="dash-panel"><div className="panel-head"><div><h2>Settings</h2><p>Adjust your member portal preferences.</p></div></div><div className="member-setting"><div><b>Email update preference</b><small>Show that you prefer to receive account updates by email.</small></div><input type="checkbox" checked={emailUpdates} onChange={e => setEmailUpdates(e.target.checked)} aria-label="Email update preference" /></div><div className="member-setting"><div><b>Compact dashboard</b><small>Use a more compact layout for member pages.</small></div><input type="checkbox" checked={compactView} onChange={e => setCompactView(e.target.checked)} aria-label="Compact dashboard" /></div><p className="muted-note">These preferences are temporary and apply only during this browser session.</p><button className="btn primary" onClick={() => setNotice("Your preferences have been applied for this session.")}>Apply preferences</button></section>}
      {!titles[path] && <section className="dash-panel"><h2>Page not found</h2><button className="btn primary" onClick={() => navigate("/member/dashboard")}>Back to dashboard</button></section>}
    </main>
  </div>;
}
