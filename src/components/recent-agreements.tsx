"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { formatEther, type Address } from "viem";
import { ArrowUpRight, ChevronDown, Clock3, RefreshCw } from "lucide-react";
import { chainStates, escrowAbi, publicClient, type Agreement } from "@/lib/chain";

type Row = { id: string; agreement?: Agreement; failed?: boolean };
function roleFor(agreement: Agreement, address?: Address) {
  const wallet = address?.toLowerCase();
  if (wallet === agreement.client.toLowerCase()) return "Client";
  if (wallet === agreement.professional.toLowerCase()) return "Professional";
  if (wallet === agreement.reviewer.toLowerCase()) return "Reviewer";
  return "Public viewer";
}
function nextStep(agreement: Agreement, role: string) {
  if (agreement.state === 5) return "View the payment receipt";
  if (agreement.state === 6) return "View the refund receipt";
  if (agreement.state === 7) return "View the cancellation record";
  if (role === "Public viewer") return "Connect a participant wallet to act";
  if (agreement.state === 0) return role === "Professional" ? "Review and accept the exact terms" : "Waiting for professional acceptance";
  if (agreement.state === 1) return role === "Client" ? "Deposit the agreed amount" : "Waiting for the client’s deposit";
  if (agreement.state === 2) return role === "Professional" ? "Submit the delivery commitment" : "Await delivery or review the refund policy";
  if (agreement.state === 3) return role === "Client" ? "Review the submitted delivery" : "Check the review and payment-claim policy";
  return role === "Reviewer" ? "Resolve the dispute" : "Await the reviewer or check the timeout policy";
}

export function RecentAgreements({ contract, ids, address, busy, warning, onOpen }: {
  contract?: Address;
  ids: string[];
  address?: Address;
  busy: boolean;
  warning: string;
  onOpen: (id: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [reading, setReading] = useState(false);
  const [checkedAt, setCheckedAt] = useState("");
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  useEffect(() => {
    let cancelled = false;
    setRows(ids.map(id => ({ id }))); setCheckedAt("");
    if (!expanded || !contract || !ids.length) { setRows([]); setReading(false); return; }
    setReading(true);
    void (async () => {
      const results: Row[] = [];
      try {
        if (await publicClient.getChainId() !== 84532) throw new Error("Unexpected network");
        // Bound concurrency on the public RPC rather than requesting every ID at once.
        for (let offset = 0; offset < ids.length; offset += 3) {
          if (cancelled) return;
          const group = await Promise.all(ids.slice(offset, offset + 3).map(async id => {
            try {
              const agreement = await publicClient.readContract({ address: contract, abi: escrowAbi, functionName: "getAgreement", args: [BigInt(id)] });
              if (agreement.state > 7 || agreement.amount <= 0n) throw new Error("Invalid agreement");
              return { id, agreement };
            } catch { return { id, failed: true }; }
          }));
          results.push(...group);
          if (!cancelled) setRows(ids.map(id => results.find(row => row.id === id) || { id }));
        }
        if (!cancelled) setCheckedAt(new Date().toLocaleTimeString());
      } catch { if (!cancelled) setRows(ids.map(id => ({ id, failed: true }))); }
      finally { if (!cancelled) setReading(false); }
    })();
    return () => { cancelled = true; };
  }, [contract, ids, refresh, expanded]);

  if (!contract) return null;
  const unavailable = rows.filter(row => row.failed).length;
  return <section className="recent-agreements" aria-labelledby="recent-agreements-title">
    <div className="recent-heading"><h2 id="recent-agreements-title"><button type="button" className="recent-toggle" aria-expanded={expanded} aria-controls={panelId} aria-describedby={`${panelId}-help`} onClick={() => setExpanded(value => !value)}><Clock3 size={20} aria-hidden="true" /><span>Recent agreements</span><span className="recent-count" aria-hidden="true">{ids.length}</span><ChevronDown className="recent-chevron" size={17} aria-hidden="true" /></button></h2><p id={`${panelId}-help`}>{ids.length} saved in this browser. {expanded ? "Status is read from Base Sepolia." : "Open to view."}</p></div>
    <div id={panelId} hidden={!expanded}>{expanded && <div className="recent-panel"><div className="recent-panel-actions"><button type="button" className="button button-outline button-small" disabled={busy || reading || !ids.length} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={14} aria-hidden="true" />Refresh recent agreements</button></div>
    {!ids.length ? <p className="recent-empty">Open an agreement under “Read &amp; manage” to keep it here for next time. Existing locally saved agreements appear automatically.</p> : <div className="recent-records">{rows.map(row => {
      const role = row.agreement ? roleFor(row.agreement, address) : "";
      return <article key={row.id} className="recent-record" aria-label={`Recent agreement ${row.id}`}>
        <div className="recent-record-copy"><div className="recent-record-title"><h3>Agreement #{row.id}</h3>{row.agreement && <span className="status-tag">{chainStates[row.agreement.state]}</span>}</div>
          {row.agreement ? <><div className="recent-record-meta"><strong>{formatEther(row.agreement.amount)} FIELDTEST</strong><span>{address ? `Your role: ${role}` : "Connect a wallet to see your role"}</span></div><p>{nextStep(row.agreement, role)}</p></> : <p className={row.failed ? "recent-read-error" : ""}>{row.failed ? "Could not read this record. Refresh or open it to try again." : "Checking the contract record…"}</p>}
        </div><div className="recent-record-actions"><button type="button" className="button button-outline button-small" disabled={busy} onClick={() => onOpen(row.id)}>Open agreement <ArrowUpRight size={14} aria-hidden="true" /></button>{row.agreement && row.agreement.state >= 5 && <Link className="underlined-link" href={`/live/receipt/${row.id}`}>Public record <ArrowUpRight size={13} aria-hidden="true" /></Link>}</div>
      </article>;
    })}</div>}
    <p className="recent-check-status" role="status">{reading ? "Checking recent agreement records…" : checkedAt ? `Checked at ${checkedAt}.${unavailable ? ` ${unavailable} record${unavailable === 1 ? " is" : "s are"} unavailable.` : ""}` : unavailable ? "The records could not be checked. Refresh to try again." : ""}</p>
    {warning && <p className="recent-storage-warning" role="status">{warning}</p>}
    </div>}</div>
  </section>;
}
