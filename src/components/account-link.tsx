"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { ArrowUpRight, ChevronDown, LogOut, UserRound, Wallet } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { communityWalletAddress } from "@/lib/community-identity";
import { shortAddress } from "@/lib/chain";
import type { User } from "@supabase/supabase-js";

export function AccountLink() {
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);
  const signIn = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    let active = true;
    let revision = 0;
    const start = revision;
    void db.auth.getUser().then(({ data }) => { if (active && revision === start) setUser(data.user); });
    const { data } = db.auth.onAuthStateChange((event, session) => { if (event !== "INITIAL_SESSION") revision++; if (active) { setUser(session?.user || null); if (!session?.user) setOpen(false); } });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const frame = requestAnimationFrame(() => signIn.current?.focus({ preventScroll: true }));
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [notice]);
  function openProfile(event: MouseEvent<HTMLAnchorElement>) {
    if (window.location.pathname === "/live" && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      window.history.pushState(null, "", "/live?section=community&view=profile");
      window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
    }
    setOpen(false);
  }
  async function signOut() {
    const db = getSupabase();
    if (!db || inFlight.current) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      const result = await db.auth.signOut({ scope: "local" });
      if (result.error) throw result.error;
      setUser(null); setOpen(false); setNotice("Signed out of Fieldwork.");
    } catch {
      // Local sign-out can succeed even if the server cannot confirm token revocation.
      const session = await db.auth.getSession().catch(() => null);
      if (session && !session.error && !session.data.session) {
        setUser(null); setOpen(false); setNotice("Signed out on this browser. Server confirmation unavailable.");
      } else setError("Could not sign out. Check your connection and try again.");
    }
    finally { inFlight.current = false; setBusy(false); }
  }
  const address = communityWalletAddress(user);
  return <>
    {user ? <Dropdown.Root open={open} onOpenChange={next => { setOpen(next); if (next) setError(""); }}>
      <Dropdown.Trigger asChild><button type="button" className="button account-link button-outline" aria-label="Open account menu" disabled={busy}><UserRound size={16} aria-hidden="true" /><span>{address ? shortAddress(address) : "Your account"}</span><ChevronDown size={13} className="account-chevron" aria-hidden="true" /></button></Dropdown.Trigger>
      <Dropdown.Portal><Dropdown.Content className="account-menu" sideOffset={12} align="end" collisionPadding={12} aria-label="Your account">
        <Dropdown.Label className="account-menu-label">Signed in to Fieldwork<code>{address || "Community account"}</code></Dropdown.Label>
        <Dropdown.Separator className="account-menu-separator" />
        <Dropdown.Item asChild disabled={busy}><Link className="account-menu-item" href="/live?section=community&view=profile" onClick={openProfile}><UserRound size={16} aria-hidden="true" />Your profile<ArrowUpRight size={13} aria-hidden="true" /></Link></Dropdown.Item>
        <Dropdown.Item className="account-menu-item account-sign-out" disabled={busy} onSelect={event => { event.preventDefault(); void signOut(); }}><LogOut size={16} aria-hidden="true" />{busy ? "Signing out…" : "Sign out"}</Dropdown.Item>
        {error && <p className="account-menu-error" role="alert">{error}</p>}
      </Dropdown.Content></Dropdown.Portal>
    </Dropdown.Root> : <Link ref={signIn} className="button account-link button-blue" href="/live#wallet-access" aria-label="Sign in with wallet"><Wallet size={16} aria-hidden="true" /><span>Sign in</span><ArrowUpRight size={14} aria-hidden="true" /></Link>}
    {notice && <div className="account-notice" role="status">{notice}</div>}
  </>;
}
