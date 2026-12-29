"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowUpRight, MessageCircle, RefreshCw, Send, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

export type ChatTarget = { briefId: string; memberId: string; request: number };
type Thread = { briefId: string; memberId: string; title: string; name: string };
type Message = { id: string; sender_id: string; body: string; created_at: string };
const threadKey = (thread: { briefId: string; memberId: string }) => `${thread.briefId}:${thread.memberId}`;

export function CommunityChat({ user, target }: { user: User | null; target: ChatTarget | null }) {
  const [open, setOpen] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [readingMessages, setReadingMessages] = useState(false);
  const [messagesReady, setMessagesReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const requested = useRef<ChatTarget | null>(null);
  const messageRevision = useRef(0);
  const activeKey = useRef("");
  activeKey.current = active ? threadKey(active) : "";
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (target) { requested.current = target; setOpen(true); setRefresh(value => value + 1); } }, [target]);

  useEffect(() => {
    if (!open || !user) return;
    const db = getSupabase();
    if (!db) return;
    let cancelled = false;
    setLoading(true); setError("");
    void (async () => {
      try {
        const requests = await db.from("work_requests").select("brief_id,member_id").order("created_at", { ascending: false }).limit(100);
        if (requests.error) throw requests.error;
        const source = requests.data || [];
        if (!source.length) { if (!cancelled) { setThreads([]); setActive(null); } return; }
        const briefs = await db.from("briefs").select("id,owner_id,title").in("id", [...new Set(source.map(row => row.brief_id))]);
        if (briefs.error) throw briefs.error;
        const peerIds = [...new Set(source.map(row => { const brief = briefs.data.find(b => b.id === row.brief_id); return user.id === row.member_id ? brief?.owner_id : row.member_id; }).filter(Boolean))];
        const profiles = await db.from("profiles").select("id,display_name").in("id", peerIds);
        if (profiles.error) throw profiles.error;
        const next = source.flatMap(row => {
          const brief = briefs.data.find(b => b.id === row.brief_id);
          if (!brief || (brief.owner_id !== user.id && row.member_id !== user.id)) return [];
          const peer = user.id === row.member_id ? brief.owner_id : row.member_id;
          return [{ briefId: row.brief_id, memberId: row.member_id, title: brief.title, name: profiles.data.find(p => p.id === peer)?.display_name || (user.id === row.member_id ? "Project client" : "Professional") }];
        });
        if (!cancelled) {
          setThreads(next);
          const wanted = requested.current;
          requested.current = null;
          setActive(previous => (wanted && next.find(thread => threadKey(thread) === threadKey(wanted))) || (previous && next.find(thread => threadKey(thread) === threadKey(previous))) || null);
        }
      } catch { if (!cancelled) setError("Conversations could not be loaded. Refresh to try again."); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [open, user, target, refresh]);

  useEffect(() => {
    setMessages([]); setError(""); setNotice(""); setMessagesReady(false); setReadingMessages(false);
    if (!open || !active || !user) return;
    const db = getSupabase();
    if (!db) return;
    let cancelled = false;
    let reading = false;
    setReadingMessages(true);
    const read = async () => {
      if (reading || document.hidden) return;
      reading = true;
      const revision = messageRevision.current;
      try {
        const result = await db.from("brief_messages").select("id,sender_id,body,created_at").eq("brief_id", active.briefId).eq("member_id", active.memberId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(50);
        if (cancelled) return;
        if (result.error) {
          if (["PGRST205", "42P01"].includes(result.error.code)) throw new Error("Messaging is not enabled for this community yet.");
          throw new Error("Messages could not be refreshed. Your unsent text is preserved.");
        }
        if (revision === messageRevision.current) setMessages(result.data.reverse());
        setError(""); setMessagesReady(true);
      } catch (failure) { if (!cancelled) { setMessagesReady(false); setError(failure instanceof Error ? failure.message : "Messages could not be loaded."); } }
      finally { reading = false; if (!cancelled) setReadingMessages(false); }
    };
    void read();
    const timer = setInterval(() => { void read(); }, 10000);
    const visible = () => { if (!document.hidden) void read(); };
    document.addEventListener("visibilitychange", visible);
    return () => { cancelled = true; clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
  }, [open, active, user, refresh]);

  const signature = messages.map(message => message.id).join(",");
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "instant" }); }, [signature]);
  const key = active ? threadKey(active) : "";
  const text = drafts[key] || "";
  async function send() {
    const db = getSupabase();
    const body = text.trim();
    if (!db || !user || !active || !body || !messagesReady || inFlight.current) return;
    inFlight.current = true; setSending(true); setError(""); setNotice("");
    try {
      const auth = await db.auth.getUser();
      if (auth.error || auth.data.user?.id !== user.id) throw new Error("Your account changed. Sign in again before sending.");
      const result = await db.from("brief_messages").insert({ brief_id: active.briefId, member_id: active.memberId, sender_id: user.id, body }).select("id,sender_id,body,created_at").single();
      if (result.error) throw new Error(["PGRST205", "42P01"].includes(result.error.code) ? "Messaging is not enabled for this community yet." : "Your message was not confirmed. Your text is preserved; refresh before retrying.");
      if (!mounted.current) return;
      messageRevision.current++;
      if (activeKey.current === key) setMessages(previous => previous.some(message => message.id === result.data.id) ? previous : [...previous, result.data].slice(-50));
      setDrafts(previous => previous[key] === text ? { ...previous, [key]: "" } : previous);
      if (activeKey.current === key) setNotice("Message sent.");
    } catch (failure) { if (mounted.current && activeKey.current === key) setError(failure instanceof Error ? failure.message : "Your message was not sent."); }
    finally { inFlight.current = false; if (mounted.current) setSending(false); }
  }
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild><button type="button" className="chat-launcher" aria-label="Open private messages"><MessageCircle size={20} aria-hidden="true" /><span>Messages</span></button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="chat-scrim" /><Dialog.Content className="chat-panel" aria-describedby="chat-description">
      <div className="chat-header"><div><Dialog.Title>Project conversations</Dialog.Title><Dialog.Description id="chat-description">A little clarity before the next step.</Dialog.Description></div><Dialog.Close asChild><button type="button" className="icon-button" aria-label="Close messages"><X size={19} aria-hidden="true" /></button></Dialog.Close></div>
      {!user ? <div className="chat-empty"><MessageCircle size={30} aria-hidden="true" /><h3>Start with a hello.</h3><p>Sign in with your wallet to message the client or professional on a work application.</p><Dialog.Close asChild><a className="button button-blue" href="#wallet-access">Go to sign in <ArrowUpRight size={15} aria-hidden="true" /></a></Dialog.Close></div> : <>
        <div className="chat-toolbar">{active ? <button type="button" className="chat-back" disabled={sending} onClick={() => setActive(null)}><ArrowLeft size={15} aria-hidden="true" />All conversations</button> : <span>Your applications &amp; incoming requests</span>}<button type="button" className="icon-button" aria-label="Refresh conversations and messages" disabled={loading || sending} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={16} aria-hidden="true" /></button></div>
        {active ? <><div className="chat-peer"><strong>{active.name}</strong><span>{active.title}</span></div><div className="chat-messages" role="log" aria-label="Conversation messages" aria-live="polite">{!messages.length && !error && !readingMessages && <p className="chat-start">Ask a question, confirm the scope, or share a progress update.</p>}{readingMessages && !messages.length && <p className="chat-start">Loading messages…</p>}{messages.map(message => <article key={message.id} className={`chat-bubble ${message.sender_id === user.id ? "from-you" : "from-peer"}`}><span>{message.sender_id === user.id ? "You" : active.name}</span><p>{message.body}</p><time dateTime={message.created_at}>{new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></article>)}<div ref={end} /></div><form className="chat-composer" onSubmit={event => { event.preventDefault(); void send(); }}><label htmlFor="chat-message">Message {active.name}</label><textarea id="chat-message" name="message" required maxLength={2000} rows={2} value={text} onChange={event => setDrafts(previous => ({ ...previous, [key]: event.target.value }))} placeholder="Write a message…" /><div><span>{text.length}/2,000</span><button type="submit" className="button button-blue button-small" disabled={sending || !messagesReady || !text.trim()}>{sending ? "Sending…" : "Send message"}<Send size={14} aria-hidden="true" /></button></div></form></> : <div className="chat-thread-list">{loading ? <p>Loading conversations…</p> : threads.length ? threads.map(thread => <button type="button" key={threadKey(thread)} className="chat-thread" onClick={() => setActive(thread)}><span className="chat-avatar">{thread.name.slice(0, 1)}</span><span><strong>{thread.name}</strong><small>{thread.title}</small></span><ArrowUpRight size={16} aria-hidden="true" /></button>) : <div className="chat-empty"><MessageCircle size={28} aria-hidden="true" /><h3>No conversations yet.</h3><p>Apply to a project or receive a work request to start a conversation.</p></div>}</div>}
        {error && <p className="chat-error" role="alert">{error}</p>}<p className="chat-notice" role="status">{notice}</p><details className="chat-privacy"><summary>Private project messages <span>Privacy &amp; updates</span></summary><p>Only the client and applicant can read this conversation. Stored in the community database; not end-to-end encrypted. Latest 50 messages, refreshed every 10 seconds while open and visible.</p></details>
      </>}
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
