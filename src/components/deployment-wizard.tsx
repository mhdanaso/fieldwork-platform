"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createWalletClient, custom, formatEther, type Address, type Hash } from "viem";
import { baseSepolia } from "viem/chains";
import { ArrowUpRight, Check, CircleCheck, Copy, Download, ExternalLink, LoaderCircle, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { PageShell } from "./ui";
import { connectBaseSepolia, discoverBrowserWallets, type BrowserProvider, type DiscoveredWallet } from "@/lib/browser-wallet";
import { publicClient, errorText, explorer, escrowAddress, tokenAddress } from "@/lib/chain";
import { deploymentBuild, testTokenDeployment, escrowDeployment } from "@/lib/deployment-artifacts";
import { assertBaseSepoliaRpc, confirmDeployment, deploymentData, deploymentStorageKey, freshDeployment, isTransactionHash, parseDeploymentJournal, type DeploymentEntry, type DeploymentJournal, type DeploymentKind } from "@/lib/deployment";

export function DeploymentWizard() {
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [walletDiscoveryReady, setWalletDiscoveryReady] = useState(false);
  const [selected, setSelected] = useState("");
  const [connected, setConnected] = useState<{ address: Address; provider: BrowserProvider } | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [journal, setJournal] = useState<DeploymentJournal | null>(null);
  const journalRef = useRef<DeploymentJournal | null>(null);
  const [checked, setChecked] = useState<Partial<Record<DeploymentKind, Hash>>>({});
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoveryEscrow, setRecoveryEscrow] = useState("");
  const [copied, setCopied] = useState(false);
  const errorNotice = useRef<HTMLDivElement>(null);
  const completionNotice = useRef<HTMLElement>(null);

  useEffect(() => {
    if (error) {
      errorNotice.current?.focus({ preventScroll: true });
      errorNotice.current?.scrollIntoView({ block: "nearest" });
    }
  }, [error]);

  useEffect(() => {
    try {
      const saved = parseDeploymentJournal(localStorage.getItem(deploymentStorageKey));
      journalRef.current = saved;
      setJournal(saved);
      if (saved) setMessage("A previous deployment record was found. Check its saved receipts before continuing; no new transaction is needed to check them.");
    } catch (failure) { setError(errorText(failure)); }
    const stopDiscovery = discoverBrowserWallets(wallet => {
      setWallets(old => old.some(w => w.info.uuid === wallet.info.uuid) ? old : [...old, wallet]);
      setWalletDiscoveryReady(true);
    });
    const discoveryTimeout = setTimeout(() => setWalletDiscoveryReady(true), 500);
    return () => { stopDiscovery(); clearTimeout(discoveryTimeout); };
  }, []);

  useEffect(() => {
    if (!connected) return;
    const changed = () => {
      setConnected(null); setBalance(null); setReviewed(false);
      setMessage("Wallet account or network changed. Your transaction records are preserved; reconnect before another deployment.");
    };
    connected.provider.on?.("accountsChanged", changed);
    connected.provider.on?.("chainChanged", changed);
    return () => { connected.provider.removeListener?.("accountsChanged", changed); connected.provider.removeListener?.("chainChanged", changed); };
  }, [connected]);

  function store(record: DeploymentJournal) {
    journalRef.current = record;
    setJournal(record);
    try { localStorage.setItem(deploymentStorageKey, JSON.stringify(record)); }
    catch { setStorageWarning("Browser storage is unavailable. Copy the transaction hashes or download the record before closing this page."); }
  }

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError(""); setCopied(false);
    try { await action(); }
    catch (failure) {
      setError(errorText(failure));
      if (journalRef.current?.token?.state === "submitted" || journalRef.current?.escrow?.state === "submitted") setMessage("A transaction hash is saved. Check the receipt before trying another deployment; a timeout does not mean the transaction failed.");
    } finally { inFlight.current = false; setBusy(false); }
  }

  async function readBalance(address = connected?.address) {
    if (!address) throw new Error("Connect Rabby before checking the testnet balance.");
    await assertBaseSepoliaRpc();
    const value = await publicClient.getBalance({ address });
    setBalance(value);
    return value;
  }

  async function connect() {
    const chosen = wallets.find(wallet => wallet.info.uuid === selected) || wallets[0];
    if (!chosen) throw new Error("Open this page in the browser with the Rabby extension installed and unlocked.");
    setMessage("Approve the wallet connection in Rabby. A connection does not deploy a contract.");
    const { address } = await connectBaseSepolia(chosen.provider);
    setConnected({ address, provider: chosen.provider });
    const value = await readBalance(address);
    setMessage(value > 0n ? "Connected to Base Sepolia. Your test ETH balance is shown below; each deployment needs a separate Rabby approval." : "This address has no Base Sepolia test ETH. Ethereum Sepolia ETH is on a different network; use the Base Sepolia faucet before deploying.");
  }

  function isConfirmed(kind: DeploymentKind) {
    const entry = journal?.[kind];
    return entry?.state === "confirmed" && checked[kind] === entry.hash && Boolean(entry.address);
  }

  async function checkReceipt(kind: DeploymentKind, current = journalRef.current) {
    if (!current) throw new Error("There is no saved deployment record to check.");
    if (kind === "escrow" && (!current.token?.address || checked.token !== current.token.hash)) throw new Error("Check the token receipt first, then check the escrow receipt.");
    setMessage(`Checking the ${kind === "token" ? "test-token" : "escrow"} receipt and its deployment input on Base Sepolia…`);
    const result = await confirmDeployment(kind, current);
    store({ ...current, [kind]: result });
    setChecked(old => ({ ...old, [kind]: result.hash }));
    if (result.state === "reverted") throw new Error("The deployment transaction reverted. Gas may have been spent, but no usable contract was created. You can explicitly retry this step.");
    if (result.state === "cancelled") throw new Error("Rabby replaced the deployment with a cancellation. The cancellation may have spent gas. You can explicitly retry this step.");
    setMessage(`${kind === "token" ? "Test token" : "Escrow"} confirmed and checked on Base Sepolia. The address below comes from its successful receipt.`);
    return result;
  }

  async function deploy(kind: DeploymentKind) {
    if (!connected || !reviewed) throw new Error("Connect Rabby and review the deployment details first.");
    const existing = journalRef.current;
    if (existing && existing.buildId !== deploymentBuild.buildId) throw new Error("The saved record belongs to another build. Keep the original transaction hashes and review that deployment before continuing.");
    if (existing && existing.deployer.toLowerCase() !== connected.address.toLowerCase()) throw new Error("Reconnect the same wallet that started this deployment, or recover its exact transaction hashes.");
    const previous = existing?.[kind];
    if (previous && !(["reverted", "cancelled"].includes(previous.state) && checked[kind] === previous.hash)) throw new Error("A transaction is already recorded for this step. Check its receipt instead of deploying again.");
    if (kind === "escrow" && !isConfirmed("token")) throw new Error("Confirm the test token before deploying its escrow.");

    const client = createWalletClient({ account: connected.address, chain: baseSepolia, transport: custom(connected.provider) });
    const [active] = await client.getAddresses();
    if (active?.toLowerCase() !== connected.address.toLowerCase() || await client.getChainId() !== 84532) throw new Error("The wallet account or network changed. Reconnect Rabby.");
    const funds = await readBalance();
    if (funds === 0n) throw new Error("Base Sepolia test ETH is required for gas. FIELDTEST tokens cannot pay deployment gas.");
    const token = existing?.token?.address;
    const gas = await publicClient.estimateGas({ account: connected.address, data: deploymentData(kind, token), value: 0n });
    setMessage(`Review the ${kind === "token" ? "test-token" : "escrow"} contract creation in Rabby. Estimated execution gas: ${gas.toLocaleString()} units. Value sent to the contract: 0 ETH; testnet gas is separate.`);
    if (await client.getChainId() !== 84532 || (await client.getAddresses())[0]?.toLowerCase() !== connected.address.toLowerCase()) throw new Error("Reconnect the expected Base Sepolia wallet before deploying.");
    let hash: Hash;
    if (kind === "token") hash = await client.deployContract({ abi: testTokenDeployment.abi, bytecode: testTokenDeployment.bytecode, value: 0n, gas: gas * 120n / 100n });
    else {
      if (!token) throw new Error("A confirmed test-token address is required.");
      hash = await client.deployContract({ abi: escrowDeployment.abi, bytecode: escrowDeployment.bytecode, args: [token], value: 0n, gas: gas * 120n / 100n });
    }
    const record = { ...(journalRef.current || freshDeployment(connected.address)), [kind]: { hash, state: "submitted" as const } };
    store(record); // Save the hash before waiting: a refresh must not cause a duplicate deployment.
    setMessage("Transaction submitted. Waiting for its receipt; keep this page open or use the saved hash to resume later.");
    await checkReceipt(kind, record);
    try { await readBalance(connected.address); } catch { /* The confirmed receipt remains valid if a later balance refresh fails. */ }
  }

  async function recover(kind: DeploymentKind) {
    const hash = (kind === "token" ? recoveryToken : recoveryEscrow).trim();
    if (!isTransactionHash(hash)) throw new Error("Paste a complete 0x-prefixed deployment transaction hash, not a wallet or contract address.");
    if (journalRef.current?.[kind] && journalRef.current[kind]!.hash !== hash) throw new Error("This step already has a recorded hash. Check that receipt before replacing the record.");
    if (kind === "escrow" && !isConfirmed("token")) throw new Error("Recover and check the test token first.");
    await assertBaseSepoliaRpc();
    const transaction = await publicClient.getTransaction({ hash });
    const current = journalRef.current || freshDeployment(transaction.from);
    if (current.deployer.toLowerCase() !== transaction.from.toLowerCase()) throw new Error("This transaction uses a different deployer from the saved record.");
    if (transaction.to !== null || transaction.value !== 0n || transaction.input.toLowerCase() !== deploymentData(kind, current.token?.address).toLowerCase()) throw new Error("This transaction does not deploy the expected Fieldwork contract from this build.");
    const record = { ...current, [kind]: { hash, state: "submitted" as const } };
    store(record);
    await checkReceipt(kind, record);
  }

  function exportRecord() {
    if (!journal) return;
    const blob = new Blob([JSON.stringify(journal, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = "fieldwork-base-sepolia-deployment.json"; link.click(); URL.revokeObjectURL(url);
  }

  function stepButton(kind: DeploymentKind) {
    const entry = journal?.[kind];
    const retryable = Boolean(entry && ["reverted", "cancelled"].includes(entry.state) && checked[kind] === entry.hash);
    if (entry && !retryable) return <button type="button" className="button button-outline" disabled={busy || (kind === "escrow" && !isConfirmed("token"))} onClick={() => run(async () => { await checkReceipt(kind); })}><RefreshCw size={14} aria-hidden="true" />{isConfirmed(kind) ? "Recheck confirmed receipt" : "Check saved receipt"}</button>;
    return <button type="button" className="button button-blue" disabled={busy || !connected || !reviewed || balance === null || balance === 0n || (kind === "escrow" && !isConfirmed("token"))} onClick={() => run(() => deploy(kind))}>{retryable ? "Retry" : "Deploy"} {kind === "token" ? "test token" : "escrow"} <ArrowUpRight size={15} aria-hidden="true" /></button>;
  }

  function receiptSummary(kind: DeploymentKind, entry?: DeploymentEntry) {
    if (!entry) return null;
    return <div className="deployment-receipt"><span className={`status-tag ${isConfirmed(kind) ? "" : "blue"}`}>{isConfirmed(kind) ? <><Check size={12} aria-hidden="true" />Confirmed on chain</> : entry.state === "reverted" && checked[kind] === entry.hash ? "Transaction reverted" : entry.state === "cancelled" && checked[kind] === entry.hash ? "Cancelled in wallet" : "Saved hash · check receipt"}</span><a href={`${explorer}/tx/${entry.hash}`} target="_blank" rel="noopener noreferrer" className="deployment-hash">{entry.hash} <ExternalLink size={12} aria-hidden="true" /></a>{entry.address && <p>Contract: <code>{entry.address}</code></p>}</div>;
  }

  const complete = isConfirmed("token") && isConfirmed("escrow");
  const environment = complete ? `NEXT_PUBLIC_TOKEN_ADDRESS=${journal!.token!.address}\nNEXT_PUBLIC_ESCROW_ADDRESS=${journal!.escrow!.address}` : "";
  useEffect(() => { if (complete) completionNotice.current?.scrollIntoView({ block: "nearest" }); }, [complete]);
  return <PageShell example={false}><div className="page-container deployment-page">
    <section className="page-intro"><div className="intro-row"><div><div className="breadcrumb"><Link href="/live">Testnet workspace</Link><span>/</span><span>Maintainer setup</span></div><h1>Put the agreement<br />on the testnet.</h1><p>Deploy Fieldwork’s test token and escrow with Rabby. You review and approve each transaction in your wallet; no private key is entered here.</p></div><span className="network-label"><span className="tiny-dot" />Base Sepolia · 84532</span></div></section>
    {escrowAddress && tokenAddress && <p className="live-note">This app already has configured contract addresses. A new deployment creates a separate instance and spends additional testnet gas. You can inspect the configured instance in the <Link href="/live">testnet workspace</Link>.</p>}
    <div className="deployment-intro"><ShieldCheck size={20} aria-hidden="true" /><div><strong>Two contract creations. Testnet gas only.</strong><p>FIELDTEST has no monetary value. Neither transaction sends ETH into the contract; Rabby separately estimates the Base Sepolia gas fee.</p></div></div>
    <div className="deployment-layout"><div className="deployment-steps">
      <section className="document-sheet deployment-step"><div className="deployment-step-heading"><span className="deployment-step-number">1</span><div><h2>Connect Rabby.</h2><p>Check the actual Base Sepolia balance.</p></div></div>
        {wallets.length > 1 && <div className="field"><label htmlFor="deployment-wallet">Browser wallet</label><select id="deployment-wallet" value={selected || wallets[0]?.info.uuid || ""} onChange={event => setSelected(event.target.value)}>{wallets.map(wallet => <option key={wallet.info.uuid} value={wallet.info.uuid}>{wallet.info.name}</option>)}</select></div>}
        <div className="connect-actions"><button className="button button-dark" type="button" disabled={busy || !walletDiscoveryReady} onClick={() => run(connect)}><Wallet size={15} aria-hidden="true" />{!walletDiscoveryReady ? "Finding wallets…" : connected ? "Reconnect Rabby" : "Connect Rabby"}</button>{connected && <button type="button" className="icon-button" aria-label="Refresh Base Sepolia ETH balance" disabled={busy} onClick={() => run(async () => { await readBalance(); setMessage("Base Sepolia test ETH balance refreshed."); })}><RefreshCw size={16} /></button>}</div>
        {connected && <div className="deployment-wallet"><span>{connected.address}</span><strong>{balance === null ? "Checking balance…" : `${Number(formatEther(balance)).toLocaleString(undefined, { maximumFractionDigits: 8 })} Base Sepolia ETH`}</strong></div>}
        <p className="deployment-help">Ethereum Sepolia and Base Sepolia are different networks. Need Base test ETH? Use the <a href="https://faucets.chain.link/base-sepolia" target="_blank" rel="noopener noreferrer">Base Sepolia faucet <ExternalLink size={11} aria-hidden="true" /></a>.</p>
        <label className="checkbox-line"><input type="checkbox" checked={reviewed} disabled={busy} onChange={event => setReviewed(event.target.checked)} /><span>I understand this deploys two public testnet contracts and requires separate wallet approvals and testnet gas.</span></label>
      </section>
      <div className="deployment-feedback" aria-live="polite" aria-atomic="true">{message && <div className="tx-status">{busy && <LoaderCircle className="profile-saving-icon" size={15} aria-hidden="true" />} {message}</div>}</div>
      {error && <div ref={errorNotice} tabIndex={-1} className="form-error deployment-error" role="alert">{error}</div>}
      {storageWarning && <p className="live-note">{storageWarning}</p>}
      <section className="document-sheet deployment-step"><div className="deployment-step-heading"><span className={`deployment-step-number ${isConfirmed("token") ? "complete" : ""}`}>{isConfirmed("token") ? <Check size={16} aria-hidden="true" /> : "2"}</span><div><h2>Deploy the test token.</h2><p>FieldworkTestToken · FIELDTEST · 18 decimals</p></div></div><p className="deployment-description">Creates the freely claimable demonstration asset. Each address can claim 10,000 FIELDTEST once; the tokens cannot pay gas and have no monetary value.</p>{stepButton("token")}{receiptSummary("token", journal?.token)}</section>
      <section className="document-sheet deployment-step"><div className="deployment-step-heading"><span className={`deployment-step-number ${isConfirmed("escrow") ? "complete" : ""}`}>{isConfirmed("escrow") ? <Check size={16} aria-hidden="true" /> : "3"}</span><div><h2>Deploy its escrow.</h2><p>FieldworkEscrow · fixed payment token</p></div></div><p className="deployment-description">Creates the single-deliverable agreement contract. Its constructor permanently binds it to the confirmed FIELDTEST address above.</p>{isConfirmed("token") && <p className="deployment-constructor">Constructor payment token<br /><code>{journal!.token!.address}</code></p>}{stepButton("escrow")}{receiptSummary("escrow", journal?.escrow)}</section>
      {complete && <section ref={completionNotice} className="document-sheet deployment-complete"><CircleCheck size={27} aria-hidden="true" /><h2>Both contracts are confirmed.</h2><p>Copy these public values into Vercel’s Production environment variables and your local <code>.env.local</code>. Redeploy the app after saving them.</p><pre className="deployment-environment">{environment}</pre><div className="connect-actions"><button className="button button-dark" type="button" onClick={() => navigator.clipboard.writeText(environment).then(() => setCopied(true)).catch(() => setError("Clipboard unavailable. Select and copy the public values above."))}><Copy size={14} aria-hidden="true" />{copied ? "Public values copied" : "Copy Vercel values"}</button><button className="button button-outline" type="button" onClick={exportRecord}><Download size={14} aria-hidden="true" />Download deployment record</button></div><Link href="/live" className="underlined-link">Return to the testnet workspace <ArrowUpRight size={14} aria-hidden="true" /></Link></section>}
      <details className="deployment-recovery"><summary>Resume with a transaction hash from Rabby</summary><p>Checking an existing receipt does not submit another transaction. Recover the token first, then the escrow. Only transactions matching this exact contract build are accepted.</p>{(["token", "escrow"] as const).map(kind => <form key={kind} onSubmit={event => { event.preventDefault(); void run(() => recover(kind)); }}><div className="field"><label htmlFor={`recover-${kind}`}>{kind === "token" ? "Test-token" : "Escrow"} deployment transaction hash</label><input id={`recover-${kind}`} value={kind === "token" ? recoveryToken : recoveryEscrow} onChange={event => kind === "token" ? setRecoveryToken(event.target.value) : setRecoveryEscrow(event.target.value)} placeholder="0x followed by 64 hexadecimal characters" required pattern="0x[a-fA-F0-9]{64}" /></div><button className="button button-outline button-small" disabled={busy || (kind === "escrow" && !isConfirmed("token"))}>Recover {kind === "token" ? "test token" : "escrow"}</button></form>)}{journal && <button type="button" className="underlined-link" onClick={exportRecord}>Download the current record <Download size={13} aria-hidden="true" /></button>}</details>
    </div><aside className="side-sheet deployment-guide"><h3>Before you approve.</h3><ul className="criteria-list"><li><Check size={14} aria-hidden="true" /><span>Network: Base Sepolia, chain 84532.</span></li><li><Check size={14} aria-hidden="true" /><span>Action: create a contract, not a token transfer.</span></li><li><Check size={14} aria-hidden="true" /><span>ETH value to contract: zero. Gas is separate.</span></li><li><Check size={14} aria-hidden="true" /><span>Escrow token: the address confirmed in step 2.</span></li></ul><p className="policy-note">A submitted hash is not confirmation. After a timeout or refresh, recheck the saved receipt before deploying again.</p><h3 style={{ marginTop: 24 }}>Source and build</h3><p className="deployment-build">Solidity {deploymentBuild.compiler.split("+")[0]} · optimizer {deploymentBuild.optimizerRuns} · {deploymentBuild.evmVersion}<br />Build {deploymentBuild.buildId.slice(0, 12)}</p><a className="underlined-link" href={testTokenDeployment.verificationPath} download>Test-token standard JSON <Download size={13} aria-hidden="true" /></a><a className="underlined-link" href={escrowDeployment.verificationPath} download>Escrow standard JSON <Download size={13} aria-hidden="true" /></a><p className="sheet-note">These files support explorer source verification. Deployment confirmation alone does not mean the explorer has verified the source.</p></aside></div>
  </div></PageShell>;
}
