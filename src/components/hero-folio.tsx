"use client";

import { useState } from "react";
import { ArrowUpRight, Check, FileText, Layers, ShieldCheck } from "lucide-react";
import Link from "next/link";

const chapters = [
  { label: "The brief", title: "Something good is brewing.", description: "A neighborhood café. A thoughtful identity. A clear place to start.", note: "Define the work" },
  { label: "The agreement", title: "On the same page, from day one.", description: "Agree on the deliverables, deadline, payment, and reviewer before work begins.", note: "Agree on the details" },
  { label: "The delivery", title: "Good work. A clear handover.", description: "Share the finished work, review the delivery, and keep a record of the outcome.", note: "Bring it all together" }
];

export function HeroFolio() {
  const [chapter, setChapter] = useState(0);
  const current = chapters[chapter];
  return <section className={`work-folio chapter-${chapter}`} aria-label="Interactive project preview">
    <div className="folio-stage" aria-hidden="true">
      <div className="folio-ground" />
      <div className="folio-paper">
        <div className="folio-paper-brand"><span className="folio-mini-mark">f.</span><span>Fieldwork</span><span>Project brief</span></div>
        <div className="folio-paper-heading">Good work,<br />well documented.</div>
        <div className="folio-paper-rules"><div><span>Project</span><strong>Morrow Coffee</strong></div><div><span>Deliverable</span><strong>A new brand identity</strong></div><div><span>Proposed budget</span><strong>850 test tokens</strong></div></div>
        <div className="folio-paper-foot"><ShieldCheck size={15} /><span>Clear scope. Shared expectations.</span></div>
      </div>
      <div className="folio-cover">
        <div className="folio-spine" />
        <div className="folio-cover-content" key={chapter}>
          <div className="folio-cover-top"><span>{chapter === 0 ? "A project, taking shape" : chapter === 1 ? "An agreement, considered" : "A handover, complete"}</span><span>FW—001</span></div>
          {chapter === 0 ? <><div className="folio-wordmark">morrow<span>coffee &amp; company</span></div><div className="folio-orbit" /><div className="folio-project-line"><span>Brand identity</span><span>Independent, together.</span></div><div className="folio-cover-title">A fresh start.<br />A familiar place.</div><div className="folio-cover-bottom"><span>Creative brief</span><ArrowUpRight size={21} /></div></> : chapter === 1 ? <><div className="folio-document-symbol"><Layers size={31} strokeWidth={1} /></div><div className="folio-cover-title">Made clear.<br />Before we begin.</div><div className="folio-agreement-lines"><div><span>Deliverables</span><strong>Identity &amp; guidelines</strong></div><div><span>Proposed payment</span><strong>850 test tokens</strong></div><div><span>Timeline</span><strong>Two weeks</strong></div></div><div className="folio-cover-bottom"><ShieldCheck size={16} /><span>Example terms, ready to review</span></div></> : <><div className="folio-document-symbol"><Check size={32} strokeWidth={1} /></div><div className="folio-cover-title">Every detail.<br />Ready to hand over.</div><div className="folio-delivery-files">{["Identity.svg", "Brand guidelines.pdf", "Source files"].map(file => <div key={file}><FileText size={15} /><span>{file}</span><Check size={13} /></div>)}</div><div className="folio-cover-bottom"><span>Illustrative delivery</span><ArrowUpRight size={21} /></div></>}
        </div>
      </div>
      <div className="folio-edge-tag"><span className="folio-edge-dot" /><span>{current.note}</span></div>
    </div>
    <div className="folio-chapter-controls" role="group" aria-label="Explore an example project">{chapters.map((item, index) => <button type="button" key={item.label} onClick={() => setChapter(index)} aria-pressed={chapter === index} className={chapter === index ? "active" : ""}><span className="folio-chapter-dot" aria-hidden="true" />{item.label}</button>)}</div>
    <div className="folio-caption" aria-live="polite" aria-atomic="true"><h2>{current.title}</h2><p>{current.description}</p></div>
    <div className="folio-example-note"><span>Illustrative project · test tokens only</span><Link href="/workspace/morrow">Open example <ArrowUpRight size={12} aria-hidden="true" /></Link></div>
  </section>;
}
