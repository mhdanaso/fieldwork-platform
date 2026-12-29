"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ArrowRight, ArrowDown, Check, Plus, ShieldCheck, CornerDownRight, MousePointer2, CircleCheck } from "lucide-react";
import { Header, Footer, ProjectCard, Avatar, TrustNote } from "@/components/ui";
import { useRoom } from "@/components/room-provider";
import { TestnetProof } from "@/components/testnet-proof";

const deskSteps = [
  { label: "The brief", heading: "Something good is brewing.", text: "A neighborhood café looking for a thoughtful identity. Independent minds welcome.", status: "Room for a good match.", detail: "People first. Details in place." },
  { label: "The agreement", heading: "On the same page, from day one.", text: "One identity. Four clear deliverables. A deposit held against the work we’ve agreed.", status: "The agreement is ready.", detail: "Clear terms before the work begins." },
  { label: "The delivery", heading: "Good work. A clear handover.", text: "The identity is ready. Files delivered, work approved, and a receipt to show for it.", status: "A collaboration, completed.", detail: "Delivery, approval, and shared credit." }
];

function ProjectDesk() {
  const [step, setStep] = useState(0);
  const current = deskSteps[step];
  return <div className="project-desk workflow-preview" aria-label="Interactive example workspace">
    <div className="preview-topbar"><span className="preview-brand"><span className="preview-mark" aria-hidden="true">f.</span>Fieldwork workspace</span><span className="preview-label">Interactive example</span></div>
    <div className="preview-layout">
      <aside className="preview-sidebar" aria-label="Example project information"><span className="preview-space">Morrow Coffee</span><span className="preview-side-item selected"><span aria-hidden="true">▦</span>Project overview</span><span className="preview-side-item">Agreement</span><span className="preview-side-item">Files &amp; delivery</span><div className="preview-team"><Avatar initials="MC" color="lavender" size="small" /><span>Maya Chen<small>Brand designer</small></span></div></aside>
      <div className="preview-main">
        <div className="preview-breadcrumb">Projects <span>/</span> Brand identity <ArrowUpRight size={13} aria-hidden="true" /></div>
        <div className="preview-title"><span className="preview-project-icon"><Plus size={24} aria-hidden="true" /></span><div><h2>Morrow Coffee</h2><span>A neighborhood café, reimagined.</span></div></div>
        <div className="desk-controls" aria-label="Explore an example project">{deskSteps.map((item, index) => <button type="button" key={item.label} className={index === step ? "active" : ""} onClick={() => setStep(index)} aria-pressed={index === step}>{item.label}</button>)}</div>
        <div className="preview-document" key={step} aria-live="polite" aria-atomic="true"><div className="preview-document-top"><span>{step === 0 ? "Project brief" : step === 1 ? "Agreed scope" : "Project handover"}</span><span className="preview-state"><span className="tiny-dot" />{step === 0 ? "Open" : step === 1 ? "Terms ready" : "Delivered"}</span></div><h3>{current.heading}</h3><p>{current.text}</p><div className="preview-checklist">{["Visual identity & wordmark", "A considered color system", "Ready-to-use brand guidelines"].map((label, index) => <div key={label}><span className={`preview-checkbox ${step === 2 ? "complete" : ""}`}>{step === 2 ? <Check size={12} aria-hidden="true" /> : null}</span><span>{label}</span>{index === 0 && <span className="preview-file">Identity</span>}</div>)}</div><div className="preview-metrics"><div><span>Project budget</span><strong>850 <small>test tokens</small></strong></div><div><span>Timeline</span><strong>2 weeks</strong></div></div></div>
        <div className="preview-bottom"><ShieldCheck size={17} aria-hidden="true" /><span>{current.detail}</span><span className="preview-status-light" /></div>
      </div>
    </div>
    <div className="preview-receipt"><span className="preview-receipt-icon"><CircleCheck size={20} aria-hidden="true" /></span><div><strong>{current.status}</strong><span>Scope → agreement → delivery</span></div></div>
  </div>;
}

export default function Home() {
  const { projects } = useRoom();
  return <><Header /><main id="main">
    <section className="hero page-container">
      <div className="hero-copy" data-stagger>
        <div className="community-note"><span className="hero-flower" aria-hidden="true"><Plus size={17} /></span><span>Independent work, thoughtfully connected.</span></div>
        <h1>Good work.<br />Clear agreements.</h1>
        <p>A workspace for independent people to find projects, agree on the details, and take the work through to a clear finish.</p>
        <div className="hero-actions"><Link className="button button-blue button-large" href="/live?section=community">Explore the community <ArrowUpRight size={18} aria-hidden="true" /></Link><Link className="button button-outline button-large" href="/workspace/morrow">Try the example <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
        <TrustNote />
        <a className="hero-footnote" href="#on-record"><span className="hero-scroll-icon"><ArrowDown size={15} aria-hidden="true" /></span><span>A working prototype. Real testnet records.</span></a>
      </div>
      <ProjectDesk />
    </section>

    <div className="discipline-strip"><span>A little room for</span><div><span>Designers</span><i /><span>Developers</span><i /><span>Writers</span><i /><span>Strategists</span><i /><span>People who make things</span></div><span className="strip-flower" aria-hidden="true"><Plus size={25} /></span></div>

    <section className="section page-container" id="projects">
      <div className="section-heading" data-reveal><div><p className="section-kicker">The project board</p><h2>Your skills.<br />Someone’s next good thing.</h2></div><div className="section-aside"><p>Small teams. Considered briefs.<br />Work worth putting your name on.</p><Link className="underlined-link" href="/projects">Explore the board <ArrowUpRight size={17} aria-hidden="true" /></Link></div></div>
      <div className="project-grid home-projects" data-stagger>{projects.slice(0, 3).map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}</div>
      <p className="example-caption">Fictional briefs to show you around. All amounts are illustrative test tokens.</p>
    </section>

    <section className="how-section" id="how-it-works">
      <div className="page-container">
        <div className="how-intro" data-reveal><span className="section-kicker">From a good fit to a clear finish.</span><h2>Less back-and-forth.<br />More good work.</h2><p>A thoughtful brief, an agreed scope, and a clear way to settle up. The details make room for the work.</p><Link href="/projects/morrow" className="underlined-link">Walk through an example <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
        <div className="how-steps" data-stagger>
          <article><span className="step-num">01</span><div><h3>Find your people.</h3><p>Explore thoughtful briefs and meet independent people with the skills to bring them to life.</p></div><div className="mini-people"><Avatar initials="MC" color="peach" /><Avatar initials="AM" color="sage" /><Plus size={16} aria-hidden="true" /></div></article>
          <article><span className="step-num">02</span><div><h3>Get on the same page.</h3><p>Agree on the scope, the deadline, and the payment. Know what you’re making before you begin.</p></div><div className="mini-agreement"><span><Check size={12} aria-hidden="true" /> Clear deliverables</span><span><Check size={12} aria-hidden="true" /> Agreed payment</span></div></article>
          <article><span className="step-num">03</span><div><h3>Make it. Share the credit.</h3><p>Deliver the work, settle the payment, and take a record of the collaboration with you.</p></div><div className="mini-receipt"><CircleCheck size={20} aria-hidden="true" /><span>Good work,<br /><strong>on the record.</strong></span></div></article>
        </div>
      </div>
    </section>

    <TestnetProof />

    <section className="community-section page-container">
      <div className="people-collage" aria-hidden="true"><div className="collage-card collage-one"><span className="collage-shape shape-flower" /><span>Maya<br /><small>Brand designer</small></span></div><div className="collage-card collage-two"><span className="collage-shape shape-arch" /><span>Alex<br /><small>Creative developer</small></span></div><div className="collage-card collage-three"><span className="collage-shape shape-lines" /><span>Sam<br /><small>Writer & strategist</small></span></div><span className="collage-note">Different skills.<br />A shared way of working.</span></div>
      <div className="community-copy" data-reveal><span className="section-kicker">There’s room for you here.</span><h2>Independent doesn’t<br />have to mean alone.</h2><p>Whether you write the words, build the website, or have an idea that needs the right hands, pull up a chair.</p><Link className="button button-dark button-large" href="/people">Meet the people <ArrowUpRight size={18} aria-hidden="true" /></Link><p className="small-note">Open to anyone with a skill and something to contribute.</p></div>
    </section>

    <section className="bottom-cta"><div className="page-container"><span className="cta-door" aria-hidden="true"><i /></span><div><h2>Make room for<br />your next good thing.</h2><p>Bring your skills. Bring your project. Make yourself at home.</p></div><Link href="/projects" className="button button-white button-large">Take a look around <ArrowRight size={18} aria-hidden="true" /></Link></div></section>
  </main><Footer /></>;
}
