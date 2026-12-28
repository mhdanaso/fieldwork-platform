import { ArrowUpRight, Check, CornerDownLeft } from "lucide-react";
import Link from "next/link";

const receipts = [
  { id: 1, title: "Work approved. Payment released.", outcome: "Paid to the professional", route: "Client approved", href: "https://fieldwork-platform.vercel.app/live/receipt/1", refund: false },
  { id: 2, title: "A dispute. A clear resolution.", outcome: "Returned to the client", route: "Reviewer resolved", href: "https://fieldwork-platform.vercel.app/live/receipt/2", refund: true }
];

export function TestnetProof() {
  return <section id="on-record" className="testnet-proof page-container" aria-labelledby="testnet-proof-title">
    <div className="proof-heading" data-reveal>
      <div><p className="section-kicker">Completed on Base Sepolia</p><h2 id="testnet-proof-title">An agreement.<br />A record you can inspect.</h2></div>
      <div className="proof-context"><p>Two completed test runs, from deposit to resolution. Read the contract records without connecting a wallet.</p><Link href="/live" className="underlined-link">Open the testnet workspace <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    </div>
    <div className="proof-records">{receipts.map(receipt => <a key={receipt.id} href={receipt.href} className={`proof-record ${receipt.refund ? "proof-refund" : ""}`} aria-label={`Read agreement ${receipt.id}: ${receipt.refund ? "reviewer refund" : "approved payment"}`}>
      <div className="proof-record-top"><span>Agreement / {String(receipt.id).padStart(3, "0")}</span><span className="proof-route">{receipt.refund ? <CornerDownLeft size={13} aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}{receipt.route}</span></div>
      <h3>{receipt.title}</h3><div className="proof-amount">100 <span>FIELDTEST</span></div><p>{receipt.outcome}</p>
      <div className="proof-record-bottom"><span>Read the public receipt</span><ArrowUpRight size={20} aria-hidden="true" /></div>
    </a>)}</div>
    <p className="proof-disclosure">Owner-run tests using three controlled accounts. FIELDTEST has no monetary value. These records demonstrate contract behavior, not customer activity or work quality.</p>
  </section>;
}
