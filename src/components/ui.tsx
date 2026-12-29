"use client";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Menu, X, Bookmark, Check, Plus, MoveUpRight, Sparkles, ShieldCheck, CircleHelp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { usePathname } from "next/navigation";
import { useRoom } from "./room-provider";
import { money, type Project } from "@/lib/data";
import { ThemeToggle } from "./theme-toggle";
import { AccountLink } from "./account-link";

export function Logo({ light = false }: { light?: boolean }) {
  return <Link href="/" className={`logo ${light ? "light" : ""}`} aria-label="Fieldwork home"><span className="door-mark" aria-hidden="true"><i /></span><span>fieldwork<span className="logo-dot">.</span></span></Link>;
}
export function Header() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [indicator, setIndicator] = useState({ x: 0, width: 0 });
  const nav = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const links = [
    { href: "/projects", label: "Find a project", active: pathname.startsWith("/projects") },
    { href: "/people", label: "Meet the people", active: pathname.startsWith("/people") },
    { href: "/#how-it-works", label: "How it works", active: false },
    { href: "/live", label: "Testnet workspace", active: pathname.startsWith("/live") }
  ];
  const position = useCallback((link: HTMLElement | null) => {
    const parent = nav.current;
    if (!parent || !link) { setIndicator(current => ({ ...current, width: 0 })); return; }
    const parentBounds = parent.getBoundingClientRect();
    const bounds = link.getBoundingClientRect();
    setIndicator({ x: bounds.left - parentBounds.left, width: bounds.width });
  }, []);
  const restoreIndicator = useCallback(() => position(nav.current?.querySelector<HTMLElement>('[aria-current="page"]') || null), [position]);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (!frame) frame = requestAnimationFrame(() => { setScrolled(window.scrollY > 24); frame = 0; });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => { window.removeEventListener("scroll", update); cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    restoreIndicator();
    const resize = new ResizeObserver(restoreIndicator);
    if (nav.current) resize.observe(nav.current);
    let active = true;
    void document.fonts.ready.then(() => { if (active) restoreIndicator(); });
    return () => { active = false; resize.disconnect(); };
  }, [pathname, restoreIndicator]);
  return <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
    <div className="header-inner">
      <Logo />
      <nav ref={nav} className="desktop-nav" aria-label="Main navigation" onMouseLeave={restoreIndicator} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) restoreIndicator(); }}>
        <span className="glass-nav-indicator" aria-hidden="true" style={{ transform: `translateX(${indicator.x}px) scaleX(${indicator.width / 100})`, opacity: indicator.width ? 1 : 0 }} />
        {links.map(link => <Link key={link.href} href={link.href} className={link.active ? "active" : ""} aria-current={link.active ? "page" : undefined} onMouseEnter={event => position(event.currentTarget)} onFocus={event => position(event.currentTarget)}>{link.label}</Link>)}
      </nav>
      <div className="header-actions">
        <ThemeToggle />
        <AccountLink />
        <Dialog.Root open={menu} onOpenChange={setMenu}>
          <Dialog.Trigger asChild><button type="button" className="icon-button mobile-menu" aria-label={menu ? "Close navigation" : "Open navigation"} aria-expanded={menu}><Menu size={22} aria-hidden="true" /></button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="nav-overlay" />
            <Dialog.Content className="mobile-nav-panel">
              <div className="mobile-nav-top"><Logo /><Dialog.Close asChild><button type="button" className="icon-button" aria-label="Close navigation"><X size={22} aria-hidden="true" /></button></Dialog.Close></div>
              <Dialog.Title>Find your place.</Dialog.Title>
              <Dialog.Description>Good projects, independent people, and a clearer way to work together.</Dialog.Description>
              <nav className="mobile-nav" aria-label="Mobile navigation">{[["/projects", "Find a project"], ["/people", "Meet the people"], ["/workspace", "My workspace"], ["/live", "Try the testnet"]].map(([href, label]) => <Link key={href} href={href} onClick={() => setMenu(false)}>{label}<ArrowUpRight size={20} aria-hidden="true" /></Link>)}</nav>
              <Link className="button button-blue" href="/live#wallet-access" onClick={() => setMenu(false)}>Sign in with wallet <ArrowUpRight size={17} aria-hidden="true" /></Link>
              <Link className="underlined-link" href="/projects/new" onClick={() => setMenu(false)}>Post an example project <Plus size={17} aria-hidden="true" /></Link>
              <p className="mobile-nav-note">Independent, together.</p>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </div>
  </header>;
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
