"use client";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Menu, X, Bookmark, Check, Plus, MoveUpRight, Sparkles, ShieldCheck, CircleHelp } from "lucide-react";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { usePathname } from "next/navigation";
import { useRoom } from "./room-provider";
import { money, type Project } from "@/lib/data";

export function Logo({ light = false }: { light?: boolean }) {
  return <Link href="/" className={`logo ${light ? "light" : ""}`} aria-label="Fieldwork home"><span className="door-mark" aria-hidden="true"><i /></span><span>fieldwork<span className="logo-dot">.</span></span></Link>;
}
export function Header() {
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  return <header className="site-header"><div className="header-inner"><Logo /><nav className="desktop-nav" aria-label="Main navigation"><Link className={pathname === "/projects" ? "active" : ""} href="/projects">Find a project</Link><Link className={pathname === "/people" ? "active" : ""} href="/people">Meet the people</Link><Link href="/#how-it-works">How it works</Link><Link className={pathname === "/live" ? "active" : ""} href="/live">Testnet workspace</Link></nav><div className="header-actions"><Link href="/workspace" className="text-button desktop-only">My workspace</Link><Link href="/projects/new" className="button button-dark header-cta">Post a project <Plus size={15} aria-hidden="true" /></Link><button className="icon-button mobile-menu" onClick={() => setMenu(!menu)} aria-label={menu ? "Close navigation" : "Open navigation"} aria-expanded={menu}>{menu ? <X size={22} /> : <Menu size={22} />}</button></div></div>{menu && <nav className="mobile-nav" aria-label="Mobile navigation">{[["/projects", "Find a project"], ["/people", "Meet the people"], ["/workspace", "My workspace"], ["/live", "Try the testnet"]].map(([href, label]) => <Link key={href} href={href} onClick={() => setMenu(false)}>{label}<ArrowUpRight size={17} /></Link>)}</nav>}</header>;
}
export function Footer() {
  return <footer className="footer"><div className="footer-top"><div><Logo /><p>A little room for good work.</p></div><div className="footer-links"><Link href="/projects">Projects</Link><Link href="/people">People</Link><Link href="/live">Testnet workspace <ArrowUpRight size={14} /></Link><Link href="/about">About & project notes</Link><a href="https://github.com/mhdanaso/fieldwork-platform" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={14} aria-hidden="true" /></a></div></div><div className="footer-bottom"><span>Independent, together.</span><span>A working prototype. Example content is fictional.</span><span>Made with intention. © {new Date().getFullYear()}</span></div></footer>;
}
export function ExampleBanner() {
  return <div className="example-banner"><span><span className="status-dot" /> You’re exploring an example community. People, projects, and payments are illustrative.</span><Link href="/live">Try the actual testnet <ArrowUpRight size={13} /></Link></div>;
}
export function Avatar({ initials, color = "sage", size = "normal" }: { initials: string; color?: string; size?: "small" | "normal" | "large" }) {
  return <span className={`avatar ${color} avatar-${size}`} aria-hidden="true">{initials}</span>;
}
export function Art({ kind, compact = false }: { kind: string; compact?: boolean }) {
  if (kind === "morrow") return <div className={`project-art art-morrow ${compact ? "compact" : ""}`} aria-label="Morrow Coffee concept identity"><span className="art-small">A slower kind of morning.</span><div className="morrow-type">morrow<span>coffee & company</span></div><div className="coffee-cup"><span>m.</span><i /></div><span className="art-caption">Good things take a little time.</span></div>;
  if (kind === "forma") return <div className={`project-art art-forma ${compact ? "compact" : ""}`} aria-label="Forma furniture concept"><span className="art-small">Objects for everyday living</span><span className="forma-type">forma.</span><div className="sculpture"><i /><b /><em /></div><span className="art-caption">Considered. Collected. Kept.</span></div>;
  if (kind === "ordinary") return <div className={`project-art art-ordinary ${compact ? "compact" : ""}`} aria-label="Ordinary Goods concept packaging"><div className="ordinary-circle" /><span className="ordinary-type">ordinary<br />goods.</span><span className="art-caption">Nothing extra. Everything you need.</span><div className="goods-label">Made for<br />the everyday.</div></div>;
  return <div className={`project-art art-openhouse ${compact ? "compact" : ""}`} aria-label="Open House concept identity"><span className="art-small">A space for whatever’s next.</span><div className="house-shape"><i /><b /></div><span className="openhouse-type">OPEN<br />HOUSE</span><span className="art-caption">Come as you are.</span></div>;
}
export function ProjectCard({ project, index = 0 }: { project: Project; index?: number }) {
  const { saved, toggleSave } = useRoom();
  const isSaved = saved.includes(project.id);
  return <article className="project-card" style={{ animationDelay: `${index * 60}ms` }}><Link href={`/projects/${project.id}`} className="art-link" aria-label={`View ${project.client} project`}><Art kind={project.art} /></Link><div className="project-card-content"><div className="project-card-meta"><span><span className="tiny-dot" />{project.category}</span><button className={`save-button ${isSaved ? "saved" : ""}`} aria-label={isSaved ? `Unsave ${project.client}` : `Save ${project.client}`} aria-pressed={isSaved} onClick={() => toggleSave(project.id)}><Bookmark size={17} fill={isSaved ? "currentColor" : "none"} /></button></div><Link className="project-title" href={`/projects/${project.id}`}>{project.title}</Link><p className="project-client">by {project.client}</p><div className="skill-list">{project.skills.map(skill => <span key={skill}>{skill}</span>)}</div><div className="project-card-bottom"><span><strong>{money(project.amount)}</strong> <span className="muted">test tokens</span></span><span>{project.duration}<MoveUpRight size={16} aria-hidden="true" /></span></div></div></article>;
}
export function PageShell({ children, example = true }: { children: React.ReactNode; example?: boolean }) {
  return <><Header />{example && <ExampleBanner />}<main id="main">{children}</main><Footer /></>;
}
export function Modal({ title, description, trigger, children }: { title: string; description?: string; trigger: React.ReactNode; children: React.ReactNode }) {
  return <Dialog.Root><Dialog.Trigger asChild>{trigger}</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="modal-overlay" /><Dialog.Content className="modal-content"><Dialog.Title>{title}</Dialog.Title><Dialog.Description className="muted">{description || "Review the information below before continuing."}</Dialog.Description><Dialog.Close className="icon-button modal-close" aria-label="Close dialog"><X size={20} /></Dialog.Close>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export function TrustNote() { return <div className="trust-note"><ShieldCheck size={17} aria-hidden="true" /><span>Clear scope. Deposited funds. A record of the work.</span></div>; }
export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) { return <div className="empty-state"><CircleHelp size={28} aria-hidden="true" /><h2>{title}</h2><p>{text}</p>{action}</div>; }
export { ArrowUpRight, ArrowRight, Check, Plus, Sparkles };
