import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Search, Send, MessageCircle, ArrowLeft, Circle } from "lucide-react";
import type { User } from "../types";
import { getMessages, markConversationRead, sendMessage, type ChatMessage } from "../api/messages";

const OPEN_MEMBER_KEY = "sto-rosario-open-member-v1";
export const openMemberConversation = (user: User) => {
  localStorage.setItem(OPEN_MEMBER_KEY, JSON.stringify({ id: user.id, name: `${user.first_name} ${user.last_name}`.trim() }));
};
export const appendMemberMessage = async (_user: User, text: string) => { await sendMessage(text); };
const stamp = (value: string) => new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function Messenger({ me, mode }: { me: User; mode: "admin" | "member" }) {
  const [all, setAll] = useState<ChatMessage[]>([]);
  const [activeUserId, setActiveUserId] = useState<string | null>(() => {
    if (mode !== "admin") return null;
    try { return JSON.parse(localStorage.getItem(OPEN_MEMBER_KEY) || "null")?.id ?? null; } catch { return null; }
  });
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [mobileChat, setMobileChat] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const isAdmin = mode === "admin";
  const myName = `${me.first_name} ${me.last_name}`.trim();

  useEffect(() => {
    let active = true;
    let lastActivityAt = Date.now();
    const markActivity = () => { lastActivityAt = Date.now(); };
    const events = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    events.forEach(name => window.addEventListener(name, markActivity, { passive: true }));
    const refresh = async () => {
      if (!active || Date.now() - lastActivityAt >= 2 * 60 * 1000 || document.visibilityState === "hidden") return;
      try { const data = await getMessages(); if (active) { setAll(data); setError(""); } }
      catch (e) { if (active) setError(e instanceof Error ? e.message : "Unable to load messages."); }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 2500);
    return () => { active = false; window.clearInterval(timer); events.forEach(name => window.removeEventListener(name, markActivity)); };
  }, []);

  const conversations = useMemo(() => {
    const pending = (() => { try { return JSON.parse(localStorage.getItem(OPEN_MEMBER_KEY) || "null") as { id?: string; name?: string } | null; } catch { return null; } })();
    const ids = isAdmin ? [...new Set([...all.map(m => m.userId), ...(pending?.id ? [pending.id] : [])])] : [me.id];
    return ids.map(id => {
      const items = all.filter(m => m.userId === id).sort((a,b) => a.sentAt.localeCompare(b.sentAt));
      const last = items[items.length - 1];
      const unread = items.filter(m => m.senderId !== me.id && !m.readBy.includes(me.id)).length;
      return { id, name: items[0]?.userName ?? (pending?.id === id ? pending.name : undefined) ?? "Member", last, unread, items };
    }).sort((a,b) => (b.last?.sentAt ?? "").localeCompare(a.last?.sentAt ?? ""));
  }, [all, isAdmin, me.id]);
  const visible = conversations.filter(c => `${c.name} ${c.last?.text ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const selectedId = activeUserId ?? (isAdmin ? visible[0]?.id : me.id);
  const active = conversations.find(c => c.id === selectedId) ?? (!isAdmin ? { id: me.id, name: "Administrator", last: undefined, unread: 0, items: [] as ChatMessage[] } : undefined);

  useEffect(() => {
    if (!selectedId || !active?.unread) return;
    void markConversationRead(selectedId).then(() => getMessages()).then(setAll).catch(e => setError(e instanceof Error ? e.message : "Unable to mark messages as read."));
  }, [selectedId, active?.unread]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    const targetId = isAdmin ? selectedId : me.id;
    if (!targetId) return;
    setSending(true); setError("");
    try {
      await sendMessage(draft.trim(), isAdmin ? targetId : undefined);
      setDraft("");
      setAll(await getMessages());
    } catch (e) { setError(e instanceof Error ? e.message : "Message could not be sent."); }
    finally { setSending(false); }
  };

  return <section className={`dash-panel messenger-panel ${mobileChat ? "messenger-mobile-chat" : ""}`}>
    <div className="messenger-heading"><div><h2>{isAdmin ? "Member conversations" : "Messages"}</h2><p>{isAdmin ? "Chat directly with members from one inbox." : "Chat directly with the Sto. Rosario administrator."}</p></div><span className="messenger-online"><Circle size={9} fill="currentColor"/> Live messages</span></div>
    {error && <p className="alert error" role="alert">{error}</p>}
    <div className="messenger-layout">
      <aside className="messenger-sidebar"><div className="messenger-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search conversations" /></div>
        {visible.length ? visible.map(c => <button key={c.id} className={`messenger-conversation ${selectedId === c.id ? "active" : ""}`} onClick={() => { setActiveUserId(c.id); setMobileChat(true); }}><span className="messenger-avatar">{c.name.split(" ").map(x => x[0]).slice(0,2).join("").toUpperCase()}</span><span className="messenger-conversation-copy"><b>{c.name}</b><small>{c.last?.senderId === me.id ? "You: " : ""}{c.last?.text ?? "Start a conversation"}</small></span><span className="messenger-conversation-meta"><small>{c.last ? stamp(c.last.sentAt) : ""}</small>{c.unread > 0 && <em>{c.unread}</em>}</span></button>) : <div className="messenger-empty"><MessageCircle size={25}/><b>{isAdmin ? "No member conversations" : "No messages yet"}</b><small>{isAdmin ? "Select Message beside a member to start a conversation." : "Send a message to start a conversation with the administrator."}</small></div>}
      </aside>
      <div className="messenger-chat">
        {active ? <><header className="messenger-chat-head"><button className="messenger-back" onClick={() => setMobileChat(false)} aria-label="Back to conversations"><ArrowLeft size={18}/></button><span className="messenger-avatar">{(isAdmin ? active.name : "SR").split(" ").map(x => x[0]).slice(0,2).join("").toUpperCase()}</span><div><b>{isAdmin ? active.name : "Sto. Rosario Administration"}</b><small>{isAdmin ? "Member conversation" : "Administrator support"}</small></div></header>
          <div className="messenger-thread">{active.items.map(m => <div key={m.id} className={`messenger-message ${m.senderId === me.id ? "mine" : "theirs"}`}><small>{m.senderId === me.id ? "You" : m.senderName} · {stamp(m.sentAt)}</small><p>{m.text}</p></div>)}</div>
          <form className="messenger-compose" onSubmit={send}><textarea value={draft} onChange={e => setDraft(e.target.value)} rows={2} placeholder="Write a message…" aria-label="Message"/><button className="btn primary" type="submit" disabled={!draft.trim() || sending}><Send size={16}/> {sending ? "Sending…" : "Send"}</button></form>
        </> : <div className="messenger-empty messenger-no-selection"><MessageCircle size={38}/><b>Select a conversation</b><small>Choose a member from the list to view and reply to messages.</small></div>}
      </div>
    </div>
    <p className="module-footnote">Messages are stored in the Sto. Rosario database and sync across signed-in devices. No banking or payment services are connected.</p>
  </section>;
}
