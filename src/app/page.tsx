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
  return <div className="project-desk">
    <div className="desk-surface" aria-hidden="true"><span className="studio-orbit orbit-one" /><span className="studio-orbit orbit-two" /><span className="studio-dot" /></div>
    <div className="desk-caption"><span className="status-dot" /> A project, taking shape.</div>
    <div className="desk-note"><CornerDownRight size={27} aria-hidden="true" /><span>A little structure.<br />A lot of possibility.</span></div>
    <div className="desk-paper">
      <div className="paper-top"><span className="mini-logo">m.</span><span>Morrow Coffee<br /><small>Example project brief</small></span><span className="paper-number">FW / 001</span></div>
      <div className="paper-line" />
      <div className="paper-content" key={step} aria-live="polite" aria-atomic="true">
        <span className="paper-category">Brand identity</span><h2>{current.heading}</h2><p>{current.text}</p>
      </div>
      <div className="paper-details"><div><span>Project budget</span><strong>850 <small>test tokens</small></strong></div><div><span>Time to make it</span><strong>2 weeks</strong></div></div>
      <div className="paper-person"><Avatar initials="MC" color="peach" size="small" /><div><strong>Maya Chen</strong><span>Independent brand designer</span></div><span className="person-check"><Check size={14} aria-hidden="true" /></span></div>
    </div>
    <div className="desk-stamp" aria-hidden="true"><span className="stamp-flower"><Plus size={28} /></span><span>Clear terms.<br />Creative freedom.</span></div>
    <div className={`desk-funding step-${step}`}><span className="fund-icon">{step === 2 ? <CircleCheck size={23} aria-hidden="true" /> : <ShieldCheck size={23} aria-hidden="true" />}</span><div><strong>{current.status}</strong><span>{current.detail}</span></div><div className="fund-mini-bars" aria-hidden="true"><i /><i /><i /></div></div>
    <div className="desk-cursor" aria-hidden="true"><MousePointer2 size={21} fill="currentColor" /><span>You’re invited</span></div>
    <div className="desk-controls" aria-label="Explore an example project">{deskSteps.map((item, index) => <button type="button" key={item.label} className={index === step ? "active" : ""} onClick={() => setStep(index)} aria-pressed={index === step}><span>{index === step ? <Check size={11} aria-hidden="true" /> : index + 1}</span>{item.label}</button>)}</div>
  </div>;
}

export default function Home() {
  const { projects } = useRoom();
  return <><Header /><main id="main">
    <section className="hero page-container">
      <div className="hero-copy">
        <div className="community-note"><span className="hero-flower" aria-hidden="true"><Plus size={17} /></span><span>For people who make things.</span></div>
        <h1>Good work.<br />Better company.</h1>
        <p>Find your people. Make something that matters. A considered space for independent work, from the first hello to the final handover.</p>
        <div className="hero-actions"><Link className="button button-blue button-large" href="/projects">Find your next project <ArrowUpRight size={18} aria-hidden="true" /></Link><Link className="button button-outline button-large" href="/projects/new">Bring a project <Plus size={18} aria-hidden="true" /></Link></div>
        <TrustNote />
        <a className="hero-footnote" href="#on-record"><span className="hero-scroll-icon"><ArrowDown size={15} aria-hidden="true" /></span><span>A working prototype. Real testnet records.</span></a>
      </div>
      <ProjectDesk />
    </section>

    <div className="discipline-strip"><span>A little room for</span><div><span>Designers</span><i /><span>Developers</span><i /><span>Writers</span><i /><span>Strategists</span><i /><span>People who make things</span></div><span className="strip-flower" aria-hidden="true"><Plus size={25} /></span></div>

    <section className="section page-container" id="projects">
      <div className="section-heading" data-reveal><div><p className="section-kicker">The project board</p><h2>Your skills.<br />Someone’s next good thing.</h2></div><div className="section-aside"><p>Small teams. Considered briefs.<br />Work worth putting your name on.</p><Link className="underlined-link" href="/projects">Explore the board <ArrowUpRight size={17} aria-hidden="true" /></Link></div></div>
      <div className="project-grid home-projects">{projects.slice(0, 3).map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}</div>
      <p className="example-caption">Fictional briefs to show you around. All amounts are illustrative test tokens.</p>
    </section>

    <section className="how-section" id="how-it-works">
      <div className="page-container">
        <div className="how-intro" data-reveal><span className="section-kicker">From a good fit to a clear finish.</span><h2>Less back-and-forth.<br />More good work.</h2><p>A thoughtful brief, an agreed scope, and a clear way to settle up. The details make room for the work.</p><Link href="/projects/morrow" className="underlined-link">Walk through an example <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
        <div className="how-steps">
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
