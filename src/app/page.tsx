"use client";

import Link from "next/link";
import { ArrowUpRight, ArrowRight, ArrowDown, Check, Plus, CircleCheck } from "lucide-react";
import { Header, Footer, ProjectCard, Avatar, TrustNote } from "@/components/ui";
import { useRoom } from "@/components/room-provider";
import { TestnetProof } from "@/components/testnet-proof";
import { HeroFolio } from "@/components/hero-folio";

export default function Home() {
  const { projects } = useRoom();
  return <><Header /><main id="main">
    <section className="hero hero-showcase page-container">
      <div className="hero-copy" data-stagger>
        <div className="community-note"><span className="hero-note-line" aria-hidden="true" /><span>A clearer way to work together.</span></div>
        <h1><span>Good work.</span>{" "}<span>On clear terms.</span></h1>
        <p>Find the right people. Agree on the details. Bring the work from a good idea to a clear finish.</p>
        <div className="hero-actions"><Link className="button button-blue button-large" href="/live?section=community">Explore the community <ArrowUpRight size={18} aria-hidden="true" /></Link><Link className="button button-outline button-large" href="/workspace/morrow">Try the example <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
        <TrustNote />
        <a className="hero-footnote" href="#on-record"><span className="hero-scroll-icon"><ArrowDown size={15} aria-hidden="true" /></span><span>A working prototype. Real testnet records.</span></a>
      </div>
      <HeroFolio />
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
