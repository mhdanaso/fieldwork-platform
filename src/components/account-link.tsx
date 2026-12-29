"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, UserRound, Wallet } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { communityWalletAddress } from "@/lib/community-identity";
import { shortAddress } from "@/lib/chain";
import type { User } from "@supabase/supabase-js";

export function AccountLink() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    let active = true;
    let revision = 0;
    const start = revision;
    void db.auth.getUser().then(({ data }) => { if (active && revision === start) setUser(data.user); });
    const { data } = db.auth.onAuthStateChange((event, session) => { if (event !== "INITIAL_SESSION") revision++; if (active) setUser(session?.user || null); });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  const address = communityWalletAddress(user);
  return <Link className={`button account-link ${user ? "button-outline" : "button-blue"}`} href={user ? "/live?section=community&view=profile" : "/live#wallet-access"} aria-label={user ? "Open your community profile" : "Sign in with wallet"} onClick={event => {
    if (!user || window.location.pathname !== "/live" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, "", "/live?section=community&view=profile");
    window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
  }}>
    {user ? <UserRound size={16} aria-hidden="true" /> : <Wallet size={16} aria-hidden="true" />}<span>{user ? address ? shortAddress(address) : "Your profile" : "Sign in"}</span><ArrowUpRight size={14} aria-hidden="true" />
  </Link>;
}
