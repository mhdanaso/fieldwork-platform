"use client";

import { ArrowUpRight, FileCheck2 } from "lucide-react";
import type { PreparedAgreement } from "@/lib/agreement-preparation";

export function AgreementForm({ draft, disabled, busy, onSubmit }: {
  draft: PreparedAgreement | null;
  disabled: boolean;
  busy: boolean;
  onSubmit: (form: HTMLFormElement) => void;
}) {
  return <form className="document-sheet agreement-create-form" onSubmit={event => { event.preventDefault(); onSubmit(event.currentTarget); }}>
    {draft && <div className="prepared-agreement-note"><FileCheck2 size={21} aria-hidden="true" /><div><span>Prepared from your selected collaborator</span><h3>{draft.title}</h3><p>The budget, brief, and proposed payment wallet are filled in. Review them with the professional, choose a separate reviewer, and confirm the terms before signing.</p></div></div>}
    <h2>A clear agreement.</h2><p>Creating this agreement is the client’s acceptance. Share its exact snapshot with the professional before they accept.</p>
    <div className="field"><label htmlFor="professional">Professional’s Ethereum address</label><input id="professional" name="professional" required placeholder="0x…" spellCheck={false} autoComplete="off" defaultValue={draft?.professional || ""} /></div>
    <div className="field"><label htmlFor="reviewer">Agreed reviewer’s Ethereum address</label><input id="reviewer" name="reviewer" required placeholder="A separate, trusted address: 0x…" spellCheck={false} autoComplete="off" /></div>
    <div className="field-row"><div className="field"><label htmlFor="live-amount">Amount · FIELDTEST</label><input id="live-amount" name="amount" type="number" step="0.01" min="0.01" max="10000" required defaultValue={draft?.amount || "100"} /></div><div className="field"><label htmlFor="due">Delivery date · your local timezone</label><input id="due" name="due" type="date" required min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} defaultValue={new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)} /></div></div>
    <div className="field"><label htmlFor="terms">Deliverable and acceptance criteria</label><textarea id="terms" name="terms" required minLength={30} maxLength={5000} placeholder="What exactly is being delivered? What counts as accepted work?" defaultValue={draft?.terms || ""} /><small>The content stays off chain; its exact commitment is public. Keep private information out of shared copies.</small></div>
    {draft && <label className="checkbox-line"><input type="checkbox" required /><span>I have confirmed the payment address shown above with the professional.</span></label>}
    <label className="checkbox-line"><input required type="checkbox" /><span>I have reviewed the 48-hour review, seven-day dispute period, one-day delivery grace, and experimental 50/50 reviewer-timeout policy.</span></label>
    <button className="button button-blue" disabled={busy || disabled} type="submit">Create testnet agreement <ArrowUpRight size={15} aria-hidden="true" /></button>
    {draft && <p className="sheet-note">Preparation and community selection do not create a contract or deposit tokens. Each transaction still needs your wallet approval.</p>}
  </form>;
}
