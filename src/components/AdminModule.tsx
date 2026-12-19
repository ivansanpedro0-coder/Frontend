import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Download, RefreshCw, Trash2, CheckCircle2,
  MessageSquare, Headset, WalletCards, ArrowLeftRight, History,
  Activity, Bell, FileBarChart, Settings, UserCircle, Pencil,
  Mail, Send, Check, X, Clock, Archive, Receipt, UserRound
} from "lucide-react";
import type { User } from "../types";
import Messenger from "./Messenger";

type ModuleRecord = {
  id: string; title: string; detail: string; amount?: number;
  status: string; date: string;
};
type Props = { path: string; me: User | null };

const configs: Record<string, { title: string; description: string; icon: typeof MessageSquare; statuses: string[]; seed: ModuleRecord[] }> = {
  "/admin/messages": { title: "Messages", description: "Member inbox, inquiries and administrator replies.", icon: MessageSquare, statuses: ["Unread", "Read", "Replied", "Archived"], seed: [
    { id: "MSG-1001", title: "Account verification", detail: "Maria Santos — Please help verify my account.", status: "Unread", date: "2026-12-18" },
    { id: "MSG-1002", title: "Membership inquiry", detail: "John Reyes — I would like to know the membership requirements.", status: "Read", date: "2026-12-17" },
  ]},
  "/admin/support": { title: "Support Management", description: "Review member tickets, assign progress and resolve concerns.", icon: Headset, statuses: ["Open", "In Progress", "Resolved", "Closed"], seed: [
    { id: "SUP-2001", title: "Maria Santos — Login issue", detail: "Member cannot access the account after password reset.", status: "Open", date: "2026-12-18" },
    { id: "SUP-2002", title: "Pedro Cruz — Update contact details", detail: "Request to update registered phone number.", status: "In Progress", date: "2026-12-17" },
  ]},
  "/admin/payments": { title: "Bill Payments", description: "Review submitted bill-payment records. This is a demonstration only.", icon: WalletCards, statuses: ["Pending", "Approved", "Rejected"], seed: [
    { id: "PAY-3001", title: "Maria Santos — Monthly dues", detail: "December 2026 membership contribution", amount: 500, status: "Pending", date: "2026-12-18" },
    { id: "PAY-3002", title: "John Reyes — Electricity", detail: "Sample utility bill record", amount: 1250, status: "Approved", date: "2026-12-16" },
  ]},
  "/admin/transfers": { title: "Transfer Management", description: "Review simulated transfer requests and their approval status.", icon: ArrowLeftRight, statuses: ["Pending", "Approved", "Rejected"], seed: [
    { id: "TRF-4001", title: "Maria Santos → Savings", detail: "Member-requested internal sample transfer", amount: 1500, status: "Pending", date: "2026-12-18" },
    { id: "TRF-4002", title: "Pedro Cruz → Share Capital", detail: "Sample allocation record", amount: 2000, status: "Approved", date: "2026-12-15" },
  ]},
  "/admin/transactions": { title: "Transaction History", description: "A chronological ledger of recorded demonstration transactions.", icon: History, statuses: ["Completed", "Pending", "Cancelled"], seed: [
    { id: "TXN-5001", title: "Member contribution", detail: "Maria Santos — Sample record", amount: 500, status: "Completed", date: "2026-12-18" },
    { id: "TXN-5002", title: "Internal transfer", detail: "Pedro Cruz — Sample record", amount: 2000, status: "Pending", date: "2026-12-17" },
    { id: "TXN-5003", title: "Bill payment", detail: "John Reyes — Sample record", amount: 1250, status: "Completed", date: "2026-12-16" },
  ]},
  "/admin/logs": { title: "Activity Logs", description: "Audit-style timeline of administrator and system activity in this demo.", icon: Activity, statuses: ["Recorded"], seed: [
    { id: "LOG-6001", title: "Admin dashboard opened", detail: "Administrator signed in and opened the dashboard.", status: "Recorded", date: "2026-12-19" },
    { id: "LOG-6002", title: "Member directory viewed", detail: "Administrator viewed the member directory.", status: "Recorded", date: "2026-12-18" },
  ]},
  "/admin/notifications": { title: "Notifications", description: "Prepare announcements and control whether they are published to members.", icon: Bell, statuses: ["Draft", "Published", "Archived"], seed: [
    { id: "NOT-7001", title: "Office schedule update", detail: "All members — Office will close early on Friday.", status: "Published", date: "2026-12-18" },
    { id: "NOT-7002", title: "Year-end reminder", detail: "All members — Please check your account records.", status: "Draft", date: "2026-12-17" },
  ]},
};
const storageKey = (path: string) => `sto-rosario-demo-${path.replaceAll("/", "-")}`;
const today = () => new Date().toISOString().slice(0, 10);
const money = (n?: number) => n == null ? "—" : `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

export default function AdminModule({ path, me }: Props) {
  const config = configs[path];
  const [records, setRecords] = useState<ModuleRecord[]>(() => {
    if (!config) return [];
    try { const saved = localStorage.getItem(storageKey(path)); return saved ? JSON.parse(saved) as ModuleRecord[] : config.seed; }
    catch { return config.seed; }
  });
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  useEffect(() => { if (config) localStorage.setItem(storageKey(path), JSON.stringify(records)); }, [records, path, config]);
  const filtered = useMemo(() => { const q = search.toLowerCase().trim(); return q ? records.filter(r => `${r.id} ${r.title} ${r.detail} ${r.status}`.toLowerCase().includes(q)) : records; }, [records, search]);
  const updateStatus = (id: string, status: string) => { setRecords(old => old.map(r => r.id === id ? { ...r, status } : r)); setNotice(`Status changed to ${status}.`); };
  const addRecord = () => {
    const title = window.prompt(`Enter ${config.title.toLowerCase()} title:`); if (!title?.trim()) return;
    const detail = window.prompt("Enter details:", "Sample record created by administrator.") ?? "";
    const hasAmount = ["/admin/payments", "/admin/transfers", "/admin/transactions"].includes(path);
    const amount = hasAmount ? Number(window.prompt("Enter amount in PHP:", "500") ?? "0") : undefined;
    const prefix = path.split("/").pop()?.slice(0, 3).toUpperCase() ?? "REC";
    setRecords(old => [{ id: `${prefix}-${Date.now().toString().slice(-6)}`, title: title.trim(), detail, amount: Number.isFinite(amount ?? 0) ? amount : 0, status: config.statuses[0], date: today() }, ...old]);
    setNotice("New record added.");
  };
  const remove = (id: string) => { if (window.confirm("Delete this demo record?")) { setRecords(old => old.filter(r => r.id !== id)); setNotice("Record deleted."); } };
  const edit = (r: ModuleRecord) => { const title = window.prompt("Edit title:", r.title); if (title === null || !title.trim()) return; const detail = window.prompt("Edit details:", r.detail); if (detail === null) return; setRecords(old => old.map(x => x.id === r.id ? { ...x, title: title.trim(), detail } : x)); setNotice("Record updated."); };
  const exportCsv = () => { const rows = [["ID", "Title", "Details", "Amount", "Status", "Date"], ...filtered.map(r => [r.id, r.title, r.detail, String(r.amount ?? ""), r.status, r.date])]; const csv = rows.map(row => row.map(v => `"${v.replaceAll('"', '""')}"`).join(",")).join("\n"); const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); const a = document.createElement("a"); a.href = url; a.download = `${config.title.toLowerCase().replaceAll(" ", "-")}.csv`; a.click(); URL.revokeObjectURL(url); setNotice("CSV export downloaded."); };
  const act = (r: ModuleRecord, status: string) => updateStatus(r.id, status);
  if (path === "/admin/messages" && me) return <Messenger me={me} mode="admin" />;
  if (path === "/admin/reports") return <ReportsPanel me={me} />;
  if (path === "/admin/settings") return <SettingsPanel />;
  if (path === "/admin/profile") return <ProfilePanel me={me} />;
  if (!config) return null;
  const Icon = config.icon;
  const pending = records.filter(r => ["Pending", "Unread", "Open", "Draft"].includes(r.status)).length;
  const totalAmount = filtered.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const isMoney = ["/admin/payments", "/admin/transfers", "/admin/transactions"].includes(path);
  const isMessages = path === "/admin/messages";
  const isSupport = path === "/admin/support";
  const isLogs = path === "/admin/logs";
  const isNotifications = path === "/admin/notifications";
  return <section className="dash-panel module-panel">
    <div className="panel-head"><div><h2>{config.title}</h2><p>{config.description}</p></div><div className="panel-actions">{!isLogs && !isMessages && !isSupport && <button className="btn ghost" onClick={exportCsv}><Download size={15}/> Export CSV</button>}{!isLogs && <button className="btn ghost" onClick={() => { setRecords(config.seed); setNotice("Demo data reset."); }}><RefreshCw size={15}/> Reset demo</button>}{!isLogs && <button className="btn primary" onClick={addRecord}><Plus size={16}/>{isNotifications ? "New announcement" : isMessages ? "Compose message" : isSupport ? "Create ticket" : "Add record"}</button>}</div></div>
    <div className="module-summary"><article><span>{isMessages ? "Inbox messages" : isSupport ? "Support tickets" : isNotifications ? "Announcements" : isLogs ? "Events recorded" : isMoney ? "Transactions" : "Total records"}</span><strong>{records.length}</strong><small>All records</small></article><article><span>{isMessages ? "Unread messages" : isSupport ? "Needs attention" : isNotifications ? "Draft announcements" : isLogs ? "Latest event" : "Pending review"}</span><strong>{isLogs ? "—" : pending}</strong><small>{isLogs ? "Audit timeline" : "Requires attention"}</small></article>{isMoney && <article><span>Listed amount</span><strong>{money(totalAmount)}</strong><small>Demonstration records</small></article>}</div>
    {notice && <div className="module-notice" role="status"><CheckCircle2 size={16}/>{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
    <div className="toolbar module-toolbar"><div className="search-wrap"><Search size={17}/><input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${config.title.toLowerCase()}...`}/></div></div>

    {isMessages ? <div className="card admin-inbox"><div className="admin-inbox-list">{filtered.map(r => <button key={r.id} className={`admin-inbox-item ${selected === r.id ? "active" : ""}`} onClick={() => { setSelected(r.id); if (r.status === "Unread") act(r, "Read"); }}><span className="inbox-avatar"><UserRound size={18}/></span><span className="inbox-copy"><b>{r.title}</b><small>{r.detail}</small><small>{r.date} · {r.id}</small></span><span className={`status-pill ${r.status.toLowerCase()}`}>{r.status}</span></button>)}</div><div className="admin-message-detail">{(() => { const r = records.find(x => x.id === selected) ?? filtered[0]; return r ? <><div className="message-detail-head"><div><h3>{r.title}</h3><small>{r.id} · {r.date}</small></div><select className="module-status" value={r.status} onChange={e => act(r, e.target.value)}>{config.statuses.map(s => <option key={s}>{s}</option>)}</select></div><p>{r.detail}</p><label className="message-reply-label">Administrator reply</label><textarea value={reply} onChange={e => setReply(e.target.value)} placeholder="Write a reply to this member..." rows={5}/><div className="panel-actions"><button className="btn primary" disabled={!reply.trim()} onClick={() => { setRecords(old => old.map(x => x.id === r.id ? { ...x, status: "Replied", detail: `${x.detail}\n\nAdmin reply: ${reply.trim()}` } : x)); setReply(""); setNotice("Reply saved in this browser demo."); }}><Send size={15}/> Save reply</button><button className="btn ghost" onClick={() => remove(r.id)}><Trash2 size={15}/> Delete</button></div></> : <div className="module-empty"><Mail size={28}/><b>No messages found</b><span>Try another search or compose a message.</span></div>; })()}</div></div>
    : isSupport ? <div className="support-ticket-grid">{filtered.map(r => <article className="support-ticket" key={r.id}><div className="ticket-top"><span className="ticket-ref">{r.id}</span><span className={`status-pill ${r.status.toLowerCase().replaceAll(" ", "-")}`}>{r.status}</span></div><h3>{r.title}</h3><p>{r.detail}</p><div className="ticket-footer"><small><Clock size={13}/> {r.date}</small><select className="module-status" value={r.status} onChange={e => act(r, e.target.value)}>{config.statuses.map(s => <option key={s}>{s}</option>)}</select><button className="btn small ghost" onClick={() => edit(r)}><Pencil size={14}/> Edit</button></div></article>)}{filtered.length === 0 && <div className="module-empty">No support tickets found.</div>}</div>
    : isNotifications ? <div className="notification-admin-list">{filtered.map(r => <article className="notification-admin-item" key={r.id}><span className="notification-symbol"><Bell size={19}/></span><div className="notification-content"><div className="notification-title-line"><h3>{r.title}</h3><span className={`status-pill ${r.status.toLowerCase()}`}>{r.status}</span></div><p>{r.detail}</p><small>{r.id} · Created {r.date}</small></div><div className="notification-actions"><button className="btn small primary" onClick={() => act(r, r.status === "Published" ? "Archived" : "Published")}>{r.status === "Published" ? <Archive size={14}/> : <Send size={14}/>} {r.status === "Published" ? "Archive" : "Publish"}</button><button className="btn small ghost" onClick={() => edit(r)}><Pencil size={14}/></button><button className="btn small danger" onClick={() => remove(r.id)}><Trash2 size={14}/></button></div></article>)}{filtered.length === 0 && <div className="module-empty">No announcements found.</div>}</div>
    : isLogs ? <div className="activity-timeline">{filtered.map(r => <article className="activity-event" key={r.id}><span className="activity-event-icon"><Activity size={17}/></span><div><b>{r.title}</b><p>{r.detail}</p><small>{r.date} · {r.id}</small></div><span className="status-pill recorded">Recorded</span></article>)}{filtered.length === 0 && <div className="module-empty">No activity found.</div>}</div>
    : <div className="card"><table><thead><tr><th>Reference</th><th>{path === "/admin/payments" ? "Member / Bill" : path === "/admin/transfers" ? "Transfer" : "Transaction"}</th><th>Details</th><th>Amount</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(r => <tr key={r.id}><td><b>{r.id}</b></td><td>{r.title}</td><td>{r.detail}</td><td>{money(r.amount)}</td><td>{r.date}</td><td><span className={`status-pill ${r.status.toLowerCase()}`}>{r.status}</span></td><td><div className="cell-actions">{path !== "/admin/transactions" && r.status === "Pending" && <><button className="btn small primary" onClick={() => act(r, path === "/admin/payments" ? "Approved" : "Approved")}><Check size={14}/> Approve</button><button className="btn small danger" onClick={() => act(r, "Rejected")}><X size={14}/> Reject</button></>}<button className="btn small ghost" onClick={() => edit(r)} aria-label="Edit record"><Pencil size={14}/></button>{path !== "/admin/transactions" && <button className="btn small danger" onClick={() => remove(r.id)} aria-label="Delete record"><Trash2 size={14}/></button>}</div></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="module-empty"><Receipt size={26}/>No transaction records found.</div>}</div>}
    <p className="module-footnote">Demonstration mode: module records and changes are stored in this browser only. No real payment, transfer, email or member notification is sent.</p>
  </section>;
}


function ReportsPanel({ me }: { me: User | null }) {
  const [range, setRange] = useState("This month");
  const [notice, setNotice] = useState("");
  const [format, setFormat] = useState("CSV");
  const reportRows = [
    ["Registered members", "Live account directory"],
    ["Sample bill payments", "Demo records"],
    ["Sample transfers", "Demo records"],
    ["Transaction activity", "Demo records"],
    ["Support requests", "Demo records"],
  ];
  const download = () => {
    const csv = [["Report", "Source", "Period", "Prepared by"], ...reportRows.map(r => [...r, range, `${me?.first_name ?? "Admin"} ${me?.last_name ?? ""}`])].map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "sto-rosario-summary-report.csv"; a.click(); URL.revokeObjectURL(url);
    setNotice("Summary report exported as CSV.");
  };
  return <section className="dash-panel module-panel"><div className="panel-head"><div><h2>Reports</h2><p>Prepare a summary of the cooperative's demo modules.</p></div><FileBarChart size={27} className="module-heading-icon"/></div>
    <div className="report-controls"><label>Reporting period<select value={range} onChange={e => setRange(e.target.value)}><option>This month</option><option>Last month</option><option>This quarter</option><option>This year</option><option>All time</option></select></label><label>Export format<select value={format} onChange={e => setFormat(e.target.value)}><option>CSV</option></select></label><button className="btn primary" onClick={download}><Download size={16}/> Generate report</button></div>
    <div className="module-summary"><article><span>Report sections</span><strong>05</strong><small>Included in summary</small></article><article><span>Period</span><strong className="report-period">{range}</strong><small>Selected reporting period</small></article><article><span>Report status</span><strong className="report-period">Ready</strong><small>Can be exported</small></article></div>
    <div className="card"><table><thead><tr><th>Report section</th><th>Data source</th><th>Included</th></tr></thead><tbody>{reportRows.map(row => <tr key={row[0]}><td>{row[0]}</td><td>{row[1]}</td><td><span className="role-badge user">Included</span></td></tr>)}</tbody></table></div>
    {notice && <div className="module-notice">{notice}</div>}<p className="module-footnote">Reports summarize demonstration data and current member accounts. Financial totals are illustrative only.</p>
  </section>;
}

function SettingsPanel() {
  const [settings, setSettings] = useState(() => {
    try { return JSON.parse(localStorage.getItem("sto-rosario-demo-settings") ?? '{"emailAlerts":true,"maintenance":false,"compact":false,"publicRegistration":true}') as Record<string, boolean>; }
    catch { return { emailAlerts: true, maintenance: false, compact: false, publicRegistration: true }; }
  });
  const [saved, setSaved] = useState(false);
  const toggle = (key: string) => setSettings(old => ({ ...old, [key]: !old[key] }));
  const save = () => { localStorage.setItem("sto-rosario-demo-settings", JSON.stringify(settings)); setSaved(true); };
  const items = [{ key: "emailAlerts", label: "Email alert preferences", desc: "Enable notifications for important account activity." }, { key: "maintenance", label: "Maintenance mode", desc: "Display a maintenance state in the demo configuration." }, { key: "compact", label: "Compact table layout", desc: "Use a denser layout for management tables." }, { key: "publicRegistration", label: "Allow member registration", desc: "Show that member registration is enabled in the demo." }];
  return <section className="dash-panel module-panel"><div className="panel-head"><div><h2>System Settings</h2><p>Manage demonstration preferences for the admin dashboard.</p></div><Settings size={27} className="module-heading-icon"/></div>
    <div className="settings-list">{items.map(item => <label className="setting-row" key={item.key}><span><b>{item.label}</b><small>{item.desc}</small></span><input type="checkbox" checked={!!settings[item.key]} onChange={() => toggle(item.key)}/></label>)}</div>
    <div className="panel-actions"><button className="btn primary" onClick={save}>Save settings</button>{saved && <span className="module-saved">Settings saved in this browser.</span>}</div>
    <p className="module-footnote">These preferences are local demo settings. They do not change server security, authentication, or actual email delivery.</p>
  </section>;
}

function ProfilePanel({ me }: { me: User | null }) {
  return <section className="dash-panel module-panel"><div className="panel-head"><div><h2>Administrator Profile</h2><p>View the currently signed-in administrator account.</p></div><UserCircle size={27} className="module-heading-icon"/></div>
    <div className="admin-profile-card"><div className="admin-profile-avatar">{me?.first_name?.[0] ?? "A"}</div><div><h3>{me?.first_name} {me?.last_name}</h3><span>Administrator</span></div></div>
    <dl className="profile-grid"><div className="profile-item"><dt>First name</dt><dd>{me?.first_name ?? "—"}</dd></div><div className="profile-item"><dt>Last name</dt><dd>{me?.last_name ?? "—"}</dd></div><div className="profile-item"><dt>Email address</dt><dd>{me?.email ?? "—"}</dd></div><div className="profile-item"><dt>Phone number</dt><dd>{me?.phone_number || "Not provided"}</dd></div><div className="profile-item"><dt>Account role</dt><dd>Administrator</dd></div><div className="profile-item"><dt>Account status</dt><dd>Authenticated</dd></div></dl>
    <p className="module-footnote">Your account details are managed through the existing authentication and member management system.</p>
  </section>;
}
