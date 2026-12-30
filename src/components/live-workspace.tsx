"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createWalletClient, custom, encodeFunctionData, formatEther, isAddress, keccak256, parseEther, parseEventLogs, toHex, type Address, type Hex } from "viem";
import { baseSepolia } from "viem/chains";
import { createSiweMessage, generateSiweNonce } from "viem/siwe";
import { ArrowUpRight, Check, Circle, Copy, ExternalLink, LoaderCircle, RefreshCw, Wallet } from "lucide-react";
import { PageShell } from "./ui";
import { publicClient, escrowAddress, tokenAddress, escrowAbi, tokenAbi, chainStates, shortAddress, errorText, explorer, type Agreement } from "@/lib/chain";
import { databaseConfigured, getSupabase } from "@/lib/supabase";
import { LiveCommunity } from "./live-community";
import { CommunityChat, type ChatTarget } from "./community-chat";
import { AgreementForm } from "./agreement-form";
import { RecentAgreements } from "./recent-agreements";
import { useRecentAgreements } from "./use-recent-agreements";
import { prepareSelectedAgreement, type PreparedAgreement } from "@/lib/agreement-preparation";
import { normalizeAgreementId } from "@/lib/recent-agreements";
import { communityWalletAddress } from "@/lib/community-identity";
import type { User } from "@supabase/supabase-js";

import type { BrowserProvider, DiscoveredWallet } from "@/lib/browser-wallet";

type Action = "accept" | "fund" | "submit" | "approve" | "dispute" | "claimAfterReview" | "refundUndelivered" | "resolveExpiredDispute" | "cancelUnfunded" | "pay" | "refund" | "proposeCancellation" | "acceptCancellation";
function validSnapshot(value: string, a: Agreement | null) {
  if (!a) return false;
  try {
    const s = JSON.parse(value);
    return keccak256(toHex(value.trim())) === a.termsHash && s.client?.toLowerCase() === a.client.toLowerCase() && s.professional?.toLowerCase() === a.professional.toLowerCase() && s.reviewer?.toLowerCase() === a.reviewer.toLowerCase() && s.amount === a.amount.toString() && s.dueAt === a.dueAt.toString() && s.reviewWindow === a.reviewWindow.toString() && s.disputeWindow === a.disputeWindow.toString() && s.policy === "fieldwork-v1" && typeof s.terms === "string";
  } catch { return false; }
}
export function LiveWorkspace() {
  const [chatTarget, setChatTarget] = useState<ChatTarget | null>(null);
  useEffect(() => {
    const update = () => { const query = new URLSearchParams(window.location.search); const section = query.get("section"); if (section && ["overview", "create", "manage", "community"].includes(section)) setTab(section); };
    update(); window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]); const [selected, setSelected] = useState("");
  const [address, setAddress] = useState<Address>(); const [provider, setProvider] = useState<BrowserProvider>();
  const [user, setUser] = useState<User | null>(null); const [tab, setTab] = useState("community");
  const userRef = useRef<User | null>(null);
  const authRevision = useRef(0);
  const walletRevision = useRef(0);
  const connection = useRef<{ address: Address; provider: BrowserProvider } | null>(null);
  const signedWallet = useRef<{ userId: string; address: Address } | null>(null);
  const [communityInvalidated, setCommunityInvalidated] = useState(false);
  const sessionWallet = communityWalletAddress(user) || (signedWallet.current?.userId === user?.id ? signedWallet.current?.address : undefined);
  const communityUser = !communityInvalidated && (!address || !sessionWallet || sessionWallet.toLowerCase() === address.toLowerCase()) ? user : null;
  function applyUser(next: User | null) { if (userRef.current?.id !== next?.id) { setChatTarget(null); setPreparedDraft(null); } userRef.current = next; setUser(next); }
  async function clearCommunity() {
    authRevision.current++;
    setCommunityInvalidated(true);
    signedWallet.current = null;
    setPreparedDraft(null);
    applyUser(null);
    const db = getSupabase();
    if (db) {
      const { error } = await db.auth.signOut({ scope: "local" });
      if (error) throw error;
    }
  }

  const [busy, setBusy] = useState(false); const [status, setStatus] = useState(""); const [error, setError] = useState("");
  const [tx, setTx] = useState<Hex>(); const [balance, setBalance] = useState("—"); const [id, setId] = useState("");
  const [agreement, setAgreement] = useState<Agreement | null>(null); const [snapshot, setSnapshot] = useState("");
  const [evidence, setEvidence] = useState(""); const [termsRead, setTermsRead] = useState(false);
  const [cancelAmount, setCancelAmount] = useState("0"); const [cancellation, setCancellation] = useState<readonly [Address, bigint] | null>(null);
  const [lastRead, setLastRead] = useState("");
  const recent = useRecentAgreements(escrowAddress);
  const [preparedDraft, setPreparedDraft] = useState<PreparedAgreement | null>(null);
  const [draftVersion, setDraftVersion] = useState(0);
  const [revealRecent, setRevealRecent] = useState(false);
  const createPanel = useRef<HTMLDivElement>(null);
  const managePanel = useRef<HTMLDivElement>(null);
  const actionInFlight = useRef(false);
  useEffect(() => {
    if (tab === "create" && preparedDraft) {
      createPanel.current?.scrollIntoView({ block: "start" });
      createPanel.current?.focus({ preventScroll: true });
    }
    if (tab === "manage" && revealRecent && agreement) {
      managePanel.current?.scrollIntoView({ block: "start" });
      managePanel.current?.focus({ preventScroll: true });
      setRevealRecent(false);
    }
  }, [tab, preparedDraft, revealRecent, agreement]);

  useEffect(() => {
    const announce = (event: Event) => { const detail = (event as CustomEvent<DiscoveredWallet>).detail; if (detail?.provider && detail.info?.uuid) setWallets(old => old.some(w => w.info.uuid === detail.info.uuid) ? old : [...old, detail]); };
    window.addEventListener("eip6963:announceProvider", announce); window.dispatchEvent(new Event("eip6963:requestProvider"));
    const fallback = setTimeout(() => { if (window.ethereum) setWallets(old => old.length ? old : [{ info: { uuid: "browser", name: "Browser wallet" }, provider: window.ethereum! }]); }, 350);
    let active = true;
    const revision = authRevision.current;
    const db = getSupabase();
    db?.auth.getUser().then(({ data }) => { if (active && authRevision.current === revision) applyUser(data.user); });
    const subscription = db?.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION") authRevision.current++;
      if (active) {
        if (event === "SIGNED_OUT") {
          walletRevision.current++; connection.current = null; signedWallet.current = null;
          setAddress(undefined); setProvider(undefined); setBalance("—"); setTermsRead(false); setCommunityInvalidated(true);
          setStatus("Signed out of Fieldwork. Connect your wallet and sign in to continue.");
        }
        applyUser(session?.user || null);
      }
    });
    return () => { active = false; clearTimeout(fallback); window.removeEventListener("eip6963:announceProvider", announce); subscription?.data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!provider) return;
    const changed = () => {
      walletRevision.current++;
      connection.current = null;
      setAddress(undefined); setProvider(undefined); setBalance("—"); setTermsRead(false);
      void clearCommunity().catch(failure => setError(errorText(failure)));
      setStatus("Wallet changed. Reconnect and sign in to the community with the selected account.");
    };
    provider.on?.("accountsChanged", changed); provider.on?.("chainChanged", changed);
    return () => { provider.removeListener?.("accountsChanged", changed); provider.removeListener?.("chainChanged", changed); };
  }, [provider]);
  async function connect() {
    setError(""); setBusy(true);
    try {
      const chosen = wallets.find(w => w.info.uuid === selected) || wallets[0];
      if (!chosen) throw new Error("No compatible wallet found. Install an Ethereum browser wallet, or explore the example without one.");
      await chosen.provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x14a34" }] }).catch(async (err: unknown) => {
        if ((err as { code?: number }).code === 4902) await chosen.provider.request({ method: "wallet_addEthereumChain", params: [{ chainId: "0x14a34", chainName: "Base Sepolia", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: ["https://sepolia.base.org"], blockExplorerUrls: [explorer] }] }); else throw err;
      });
      const client = createWalletClient({ chain: baseSepolia, transport: custom(chosen.provider) });
      const accounts = await client.requestAddresses();
      if (!accounts[0]) throw new Error("The wallet did not return a connected address.");
      const previous = userRef.current;
      const previousWallet = communityWalletAddress(previous) || (signedWallet.current?.userId === previous?.id ? signedWallet.current?.address : undefined);
      const changedCommunity = Boolean(previous && previousWallet?.toLowerCase() !== accounts[0].toLowerCase());
      if (changedCommunity) await clearCommunity();
      walletRevision.current++;
      connection.current = { address: accounts[0], provider: chosen.provider };
      setAddress(accounts[0]); setProvider(chosen.provider);
      setStatus(changedCommunity ? "Connected wallet changed. The previous community session was cleared. Sign in to community with this wallet to continue." : "Wallet connected to Base Sepolia. No payment or sign-in has been requested.");
      if (tokenAddress) { const value = await publicClient.readContract({ address: tokenAddress, abi: tokenAbi, functionName: "balanceOf", args: [accounts[0]] }); setBalance(formatEther(value)); }
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  async function run(operation: () => Promise<void>) { if (actionInFlight.current) return; actionInFlight.current = true; setBusy(true); setError(""); setTx(undefined); try { await operation(); } catch (err) { setError(errorText(err)); setStatus("The action did not complete. Your inputs are preserved."); } finally { actionInFlight.current = false; setBusy(false); } }
  async function send(to: Address, data: Hex) {
    if (!provider || !address || connection.current?.provider !== provider || connection.current.address !== address) throw new Error("Connect your wallet first.");
    const revision = walletRevision.current;
    const client = createWalletClient({ account: address, chain: baseSepolia, transport: custom(provider) });
    const actual = await client.getAddresses(); if (actual[0]?.toLowerCase() !== address.toLowerCase()) throw new Error("Wallet account changed. Reconnect before signing.");
    if (await client.getChainId() !== baseSepolia.id) throw new Error("Switch your wallet to Base Sepolia and reconnect.");
    await publicClient.call({ account: address, to, data });
    if (revision !== walletRevision.current || connection.current?.provider !== provider || connection.current.address !== address) throw new Error("Your account changed. Reconnect before signing.");
    setStatus("Review the action in your wallet. Nothing has been confirmed yet.");
    const hash = await client.sendTransaction({ to, data }); setTx(hash); setStatus("Transaction submitted. Waiting for confirmation…");
    const receipt = await publicClient.waitForTransactionReceipt({ hash, confirmations: 1, timeout: 120000 });
    if (receipt.status !== "success") throw new Error("The transaction reverted. No successful action was recorded.");
    setStatus("Transaction confirmed on Base Sepolia.");
    if (tokenAddress && connection.current?.address === address) { const value = await publicClient.readContract({ address: tokenAddress, abi: tokenAbi, functionName: "balanceOf", args: [address] }); if (connection.current?.address === address) setBalance(formatEther(value)); }
    return receipt;
  }
  async function communitySignIn() {
    const db = getSupabase();
    if (!db) throw new Error("The community database is not configured.");
    if (communityUser) { await clearCommunity(); setStatus("Community session signed out."); return; }
    if (!provider || !address) throw new Error("Connect the intended wallet before signing in.");
    const expectedAddress = address;
    const revision = walletRevision.current;
    const signer = createWalletClient({ account: expectedAddress, chain: baseSepolia, transport: custom(provider) });
    const checkWallet = async () => {
      if (walletRevision.current !== revision || (await signer.getAddresses())[0]?.toLowerCase() !== expectedAddress.toLowerCase() || await signer.getChainId() !== baseSepolia.id) throw new Error("The wallet changed during sign-in. Reconnect and sign in again.");
    };
    await checkWallet();
    const message = createSiweMessage({ address: expectedAddress, chainId: baseSepolia.id, domain: window.location.host, uri: window.location.origin, version: "1", nonce: generateSiweNonce(), issuedAt: new Date(), expirationTime: new Date(Date.now() + 300000), statement: "Sign in to Fieldwork. This does not authorize a payment." });
    const signature = await signer.signMessage({ message });
    await checkWallet();
    const { data, error } = await db.auth.signInWithWeb3({ chain: "ethereum", message, signature });
    if (error) throw error;
    try {
      await checkWallet();
      if (!data.user) throw new Error("The community did not confirm your sign-in. Try again.");
      const verifiedWallet = communityWalletAddress(data.user);
      if (verifiedWallet && verifiedWallet.toLowerCase() !== expectedAddress.toLowerCase()) throw new Error("The community account does not match the connected wallet. Sign in again.");
      signedWallet.current = { userId: data.user.id, address: expectedAddress };
      applyUser(data.user);
      setCommunityInvalidated(false);
      setStatus(`Community sign-in verified for ${shortAddress(expectedAddress)}.`);
    } catch (failure) { await clearCommunity(); throw failure; }
  }
  async function prepareAgreement(briefId: string) {
    const db = getSupabase();
    const owner = userRef.current;
    if (!db || !owner || !communityUser || !address || !provider) throw new Error("Connect the client’s wallet and sign in to the community before preparing an agreement.");
    const revision = walletRevision.current;
    const draft = await prepareSelectedAgreement(db, briefId, owner.id, address);
    const signer = createWalletClient({ chain: baseSepolia, transport: custom(provider) });
    const [accounts, chainId] = await Promise.all([signer.getAddresses(), signer.getChainId()]);
    if (revision !== walletRevision.current || userRef.current?.id !== owner.id || accounts[0]?.toLowerCase() !== address.toLowerCase() || chainId !== baseSepolia.id) throw new Error("The connected account changed. Reconnect and prepare the agreement again.");
    setPreparedDraft(draft); setDraftVersion(value => value + 1); setTab("create");
    setStatus("Agreement prepared from the selected application. Confirm the professional’s payment address, choose a reviewer, and review the terms before creating it.");
  }
  async function openRecentAgreement(value: string) {
    setTab("manage");
    await loadAgreement(value);
    setRevealRecent(true);
    setStatus("Agreement read from Base Sepolia. Its status and permitted actions are shown below.");
  }
  async function checkAsset() { if (!escrowAddress || !tokenAddress) throw new Error("The deployment is not configured yet."); const actual = await publicClient.readContract({ address: escrowAddress, abi: escrowAbi, functionName: "token" }); if (actual.toLowerCase() !== tokenAddress.toLowerCase()) throw new Error("The configured token does not match this escrow. Fix the deployment configuration before proceeding."); }
  async function loadAgreement(value = id) {
    if (!escrowAddress) throw new Error("No escrow deployment is configured.");
    value = normalizeAgreementId(value);
    const [a, c] = await Promise.all([publicClient.readContract({ address: escrowAddress, abi: escrowAbi, functionName: "getAgreement", args: [BigInt(value)] }), publicClient.readContract({ address: escrowAddress, abi: escrowAbi, functionName: "cancellations", args: [BigInt(value)] })]);
    setAgreement(a); setCancellation(c); setId(value); setLastRead(new Date().toLocaleTimeString()); setTermsRead(false);
    recent.remember(value);
    try { const stored = localStorage.getItem(`fieldwork:terms:${escrowAddress}:${value}`); if (stored) setSnapshot(stored); else setSnapshot(""); } catch { setSnapshot(""); }
  }
  async function createAgreement(form: HTMLFormElement) {
    await checkAsset(); if (!address) throw new Error("Connect the client’s wallet first.");
    const f = new FormData(form); const professional = String(f.get("professional")); const reviewer = String(f.get("reviewer"));
    if (!isAddress(professional) || !isAddress(reviewer)) throw new Error("Enter valid Ethereum addresses for the professional and reviewer.");
    if (new Set([address.toLowerCase(), professional.toLowerCase(), reviewer.toLowerCase()]).size !== 3) throw new Error("Client, professional, and reviewer must be three different addresses.");
    const amount = parseEther(String(f.get("amount"))); const dueAt = BigInt(Math.floor(new Date(`${f.get("due")}T23:59:00`).getTime() / 1000));
    const terms = String(f.get("terms")).trim(); if (terms.length < 30) throw new Error("Describe the deliverable and acceptance criteria in at least 30 characters.");
    const text = JSON.stringify({ policy: "fieldwork-v1", client: address, professional, reviewer, amount: amount.toString(), dueAt: dueAt.toString(), reviewWindow: "172800", disputeWindow: "604800", terms });
    const receipt = await send(escrowAddress!, encodeFunctionData({ abi: escrowAbi, functionName: "create", args: [professional, reviewer, amount, dueAt, 172800n, 604800n, keccak256(toHex(text))] }));
    const event = parseEventLogs({ abi: escrowAbi, logs: receipt.logs, eventName: "Created" })[0]; if (!event) throw new Error("Transaction confirmed, but the agreement event could not be read. Inspect the explorer transaction.");
    const createdId = event.args.id.toString(); recent.remember(createdId); try { localStorage.setItem(`fieldwork:terms:${escrowAddress}:${createdId}`, text); } catch { /* Export the snapshot below if storage is unavailable. */ }
    await loadAgreement(createdId); setSnapshot(text); setTab("manage"); setStatus(`Agreement ${createdId} created. Share the exact terms snapshot with the professional before they accept.`);
  }
  async function act(action: Action) {
    await checkAsset(); if (!agreement || !address) throw new Error("Load an agreement and connect a participant’s wallet.");
    const key = BigInt(id); let data: Hex;
    if (action === "fund") {
      const allowance = await publicClient.readContract({ address: tokenAddress!, abi: tokenAbi, functionName: "allowance", args: [address, escrowAddress!] });
      if (allowance < agreement.amount) { setStatus("First approve only the exact test-token deposit. A separate funding transaction follows."); await send(tokenAddress!, encodeFunctionData({ abi: tokenAbi, functionName: "approve", args: [escrowAddress!, agreement.amount] })); }
      data = encodeFunctionData({ abi: escrowAbi, functionName: "fund", args: [key] });
    } else if (action === "submit") {
      if (evidence.trim().length < 10) throw new Error("Provide a delivery reference with at least 10 characters. Share the actual work privately with the client.");
      data = encodeFunctionData({ abi: escrowAbi, functionName: "submit", args: [key, keccak256(toHex(evidence.trim()))] });
    } else if (action === "pay" || action === "refund") data = encodeFunctionData({ abi: escrowAbi, functionName: "resolve", args: [key, action === "pay"] });
    else if (action === "proposeCancellation") data = encodeFunctionData({ abi: escrowAbi, functionName: "proposeCancellation", args: [key, parseEther(cancelAmount)] });
    else if (action === "acceptCancellation") { if (!cancellation) throw new Error("No cancellation proposal was loaded."); data = encodeFunctionData({ abi: escrowAbi, functionName: "acceptCancellation", args: [key, cancellation[1]] }); }
    else { if (action === "accept" && (!termsRead || !validSnapshot(snapshot, agreement))) throw new Error("Verify and read the exact agreement snapshot before accepting."); data = encodeFunctionData({ abi: escrowAbi, functionName: action, args: [key] }); }
    await send(escrowAddress!, data); await loadAgreement();
  }
  const isClient = !!address && address.toLowerCase() === agreement?.client.toLowerCase();
  const isWorker = !!address && address.toLowerCase() === agreement?.professional.toLowerCase();
  const isReviewer = !!address && address.toLowerCase() === agreement?.reviewer.toLowerCase();
  const participant = isClient || isWorker;
  const actionButton = (label: string, action: Action, disabled = false) => <button key={action} className="button button-outline" type="button" disabled={busy || !address || disabled} onClick={() => run(() => act(action))}>{label}</button>;
  return <PageShell example={false}><div className="page-container"><section className="page-intro"><div className="intro-row"><div><div className="breadcrumb"><Link href="/">Fieldwork</Link><span>/</span><span>Actual testnet workspace</span></div><h1>Your next project<br />starts here.</h1><p>Meet the community, shape the brief, and agree on the work. Explore without an account; sign in when you’re ready to take part.</p></div><span className="network-label"><span className="tiny-dot" />Base Sepolia · 84532</span></div></section><p className="live-note">This is an unaudited prototype. FIELDTEST assets have no monetary value. Review wallet prompts and never send real assets. Transactions and wallet addresses are public; private deliverables stay off chain.</p><div className="live-grid"><section id="wallet-access" tabIndex={-1} className="document-sheet wallet-access"><span className="access-step">Your account</span><h2>Make yourself at home.</h2><p className="access-description">Browse first. Connect your wallet when you’re ready to create a profile, apply, or start a conversation.</p><div className="access-instructions"><span>1. Connect wallet</span><span>2. Sign in with a message</span></div>{wallets.length > 1 && <div className="field"><label htmlFor="wallet">Choose your wallet</label><select id="wallet" value={selected} onChange={e => setSelected(e.target.value)}>{wallets.map(w => <option key={w.info.uuid} value={w.info.uuid}>{w.info.name}</option>)}</select></div>}<div className="connect-actions"><button className="button button-dark" disabled={busy} onClick={connect}><Wallet size={15} />{address ? "Reconnect wallet" : "Connect a wallet"}</button>{address && tokenAddress && <button className="button button-outline" disabled={busy} onClick={() => run(async () => { await checkAsset(); await send(tokenAddress!, encodeFunctionData({ abi: tokenAbi, functionName: "claim" })); })}>Claim free test tokens</button>}</div>{address && <div className="wallet-address">{address}<br /><span className="muted">Balance: {balance} FIELDTEST</span></div>}{databaseConfigured && <div style={{ marginTop: 18 }}><button className="button button-outline" disabled={busy || (!communityUser && (!provider || !address))} onClick={() => run(communitySignIn)}>{communityUser ? "Sign out of community" : "Sign in to community"}</button>{communityUser ? <div className="community-account"><span>Community account</span><code>{sessionWallet || communityUser.id}</code><p>Brief ownership and work requests use this signed-in account.</p></div> : <p className="sheet-note">{address ? `Sign in to use ${shortAddress(address)} in the community.` : "Connect your wallet, then sign in to the community."}</p>}</div>}</section><section className="document-sheet deployment-summary"><span className="access-step">A transparent workspace</span><h2>Know where things stand.</h2><p className="access-description">Community sign-in and on-chain payments are separate. Signing in never deposits tokens.</p><ul className="config-list">{[["Escrow contract", Boolean(escrowAddress)], ["FIELDTEST asset", Boolean(tokenAddress)], ["Community database", databaseConfigured]].map(([label, ready]) => <li key={String(label)}>{ready ? <Check size={14} className="configured" /> : <Circle size={12} className="pending" />}<span>{label}</span><small className={ready ? "configured" : "pending"}>{ready ? "Configured" : "Not connected yet"}</small></li>)}</ul>{escrowAddress ? <a className="underlined-link" href={`${explorer}/address/${escrowAddress}`} target="_blank" rel="noopener noreferrer">Inspect the escrow contract <ExternalLink size={13} /></a> : <p style={{ fontSize: 11 }}>The example is available now. Actual contract actions remain unavailable until a testnet deployment is configured.</p>}</section></div>{(!escrowAddress || !tokenAddress) && <p className="deployment-setup-link"><Link href="/deploy">Maintainer setup: deploy the testnet contracts with Rabby</Link></p>}<div aria-live="polite">{status && <div className="tx-status">{busy && <LoaderCircle size={13} className="inline-loader" />} {status}{tx && <> <a href={`${explorer}/tx/${tx}`} target="_blank" rel="noopener noreferrer">Inspect transaction <ExternalLink size={11} /></a></>}</div>}</div>{error && <div className="form-error" role="alert">{error}</div>}<RecentAgreements contract={escrowAddress} ids={recent.ids} address={address} busy={busy} warning={recent.warning} onOpen={value => { void run(() => openRecentAgreement(value)); }} /><div className="live-tabs" aria-label="Testnet workspace sections">{[["overview", "The policy"], ["create", "Create agreement"], ["manage", "Read & manage"], ["community", "Live community"]].map(([value, label]) => <button key={value} onClick={() => { setTab(value); const url = new URL(window.location.href); url.searchParams.set("section", value); url.searchParams.delete("view"); window.history.replaceState(null, "", url); }} className={tab === value ? "active" : ""} aria-pressed={tab === value}>{label}</button>)}</div><div style={{ paddingBottom: 60 }}>{tab === "overview" && <article className="document-sheet about-content"><h2>The rules, before the work.</h2><p>The client creates fixed terms, including the selected professional and a separate reviewer. The professional reads the exact terms snapshot and accepts. Only then can the client deposit the payment.</p><ul><li>Delivery is due on the agreed date, with a one-day grace period. If nothing is submitted after that, the client can claim a refund.</li><li>After submission, the client has 48 hours to approve or raise a dispute. Once an undisputed review window expires, the professional can submit a payment claim.</li><li>The named reviewer has seven days to decide a dispute. If that window expires, either participant can trigger a 50/50 split; the smallest-unit remainder goes to the client. This is an experimental rule, not a guarantee of fair arbitration.</li><li>Both participants can agree to the same cancellation allocation. A changed allocation must be accepted again.</li><li>Time passing does not send a transaction. An eligible participant must trigger the permitted claim.</li></ul><p>Current submission scope: one professional, one deliverable, one asset, and one network. No platform moderator can withdraw a project deposit.</p></article>}{tab === "create" && <div ref={createPanel} tabIndex={-1} className="agreement-panel" aria-label="Create agreement"><AgreementForm key={`${address || "disconnected"}:${draftVersion}:${preparedDraft?.briefId || "manual"}`} draft={preparedDraft} busy={busy} disabled={!address || !escrowAddress || !tokenAddress} onSubmit={form => { void run(() => createAgreement(form)); }} /></div>}{tab === "manage" && <div ref={managePanel} tabIndex={-1} className="live-grid agreement-panel" aria-label="Read and manage agreement"><section className="document-sheet"><h2>Open an agreement.</h2><form onSubmit={e => { e.preventDefault(); void run(() => loadAgreement()); }}><div className="field"><label htmlFor="agreement-id">Agreement ID</label><input id="agreement-id" inputMode="numeric" pattern="[0-9]+" required value={id} onChange={e => { setId(e.target.value); setAgreement(null); }} placeholder="For example, 1" /></div><button className="button button-dark" disabled={busy || !escrowAddress}>Read contract state <RefreshCw size={13} /></button></form>{agreement && <><div className="sheet-row"><span>Status</span><strong>{chainStates[agreement.state]}</strong></div><div className="sheet-row"><span>Deposit amount</span><strong>{formatEther(agreement.amount)} FIELDTEST</strong></div><div className="sheet-row"><span>Client</span><span title={agreement.client}>{shortAddress(agreement.client)}</span></div><div className="sheet-row"><span>Professional</span><span title={agreement.professional}>{shortAddress(agreement.professional)}</span></div><div className="sheet-row"><span>Reviewer</span><span title={agreement.reviewer}>{shortAddress(agreement.reviewer)}</span></div><div className="sheet-row"><span>Delivery due</span><span>{new Date(Number(agreement.dueAt) * 1000).toLocaleString()}</span></div><p className="sheet-note">Read directly from Base Sepolia at {lastRead}. Refresh to check for new activity.</p><Link className="underlined-link" style={{ marginTop: 20 }} href={`/live/receipt/${id}`}>Open public verification <ArrowUpRight size={14} /></Link></>}</section><section className="document-sheet"><h2>The next valid action.</h2>{!agreement ? <p style={{ fontSize: 12 }}>Read an agreement first. Contract reads do not require a wallet.</p> : <><div className="field"><label htmlFor="snapshot">Exact agreement snapshot</label><textarea id="snapshot" value={snapshot} onChange={e => { setSnapshot(e.target.value); setTermsRead(false); }} placeholder="Paste the JSON snapshot shared by the client." /><small>{validSnapshot(snapshot, agreement) ? "The snapshot matches the on-chain commitment and payment terms." : "No matching snapshot verified. Acceptance stays disabled."}</small></div>{validSnapshot(snapshot, agreement) && <><p className="policy-note" style={{ whiteSpace: "pre-wrap", marginBottom: 15 }}>{String(JSON.parse(snapshot).terms)}</p><button className="button button-small button-outline" onClick={() => { navigator.clipboard.writeText(snapshot).then(() => setStatus("Exact agreement snapshot copied. Share it privately with the other participant.")).catch(() => setError("Clipboard unavailable. Select and copy the snapshot manually.")); }}><Copy size={13} />Copy exact snapshot</button></>}{agreement.state === 0 && isWorker && <><label className="checkbox-line"><input type="checkbox" checked={termsRead} onChange={e => setTermsRead(e.target.checked)} /><span>I’ve read the matching scope and payment policy, including the reviewer-timeout split.</span></label>{actionButton("Accept these terms", "accept", !termsRead || !validSnapshot(snapshot, agreement))}</>}{agreement.state === 1 && isClient && <p className="policy-note">Funding transfers exactly {formatEther(agreement.amount)} FIELDTEST to the escrow. A token approval may require a separate wallet confirmation first.</p>}<div className="connect-actions" style={{ marginTop: 20 }}>{agreement.state === 1 && isClient && actionButton("Deposit the exact amount", "fund")}{agreement.state < 2 && participant && actionButton("Cancel unfunded agreement", "cancelUnfunded")}{agreement.state === 2 && isClient && actionButton("Claim undelivered refund", "refundUndelivered")}{agreement.state === 3 && isClient && actionButton("Approve and pay", "approve")}{agreement.state === 3 && isWorker && actionButton("Claim after review deadline", "claimAfterReview")}{agreement.state === 3 && participant && actionButton("Open a dispute", "dispute")}{agreement.state === 4 && isReviewer && actionButton("Resolve: pay professional", "pay")}{agreement.state === 4 && isReviewer && actionButton("Resolve: refund client", "refund")}{agreement.state === 4 && participant && actionButton("Claim reviewer-timeout split", "resolveExpiredDispute")}</div>{agreement.state === 2 && isWorker && <div className="live-form"><div className="field"><label htmlFor="evidence">Delivery reference or evidence description</label><textarea id="evidence" value={evidence} onChange={e => setEvidence(e.target.value)} minLength={10} maxLength={2000} placeholder="A fixed description or link to the delivered work." /><small>Only a commitment goes on chain. Share the actual delivery and exact reference with the client privately.</small></div>{actionButton("Submit delivery commitment", "submit")}</div>}{[2, 3, 4].includes(agreement.state) && participant && <div className="live-form"><h3 style={{ fontSize: 18, marginBottom: 15 }}>Mutual cancellation</h3><div className="field"><label htmlFor="cancel-amount">Amount to professional · remainder returns to client</label><input id="cancel-amount" type="number" min="0" step="0.01" max={formatEther(agreement.amount)} value={cancelAmount} onChange={e => setCancelAmount(e.target.value)} /></div>{actionButton("Propose this allocation", "proposeCancellation")}{cancellation && cancellation[0] !== "0x0000000000000000000000000000000000000000" && <><p className="policy-note" style={{ marginTop: 14 }}>Current proposal from {shortAddress(cancellation[0])}: {formatEther(cancellation[1])} FIELDTEST to the professional; the remainder to the client.</p>{cancellation[0].toLowerCase() !== address?.toLowerCase() && actionButton("Accept this exact allocation", "acceptCancellation")}</>}</div>}{!participant && !isReviewer && <p className="sheet-note">Connect the recorded client, professional, or reviewer wallet to see its permitted actions.</p>}<p className="sheet-note">The contract enforces time windows. An early or unauthorized action fails without changing the agreement.</p></>}</section></div>}{tab === "community" && <LiveCommunity key={communityUser?.id || "public"} user={communityUser} preparing={busy} onPrepareAgreement={briefId => { void run(() => prepareAgreement(briefId)); }} onMessage={target => setChatTarget({ ...target, request: Date.now() })} />}</div><CommunityChat key={communityUser?.id || "signed-out"} user={communityUser} target={chatTarget} /></div></PageShell>;
}
