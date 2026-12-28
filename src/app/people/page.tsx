"use client";
import Link from "next/link";
import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { PageShell, Avatar, EmptyState } from "@/components/ui";
import { people } from "@/lib/data";
export default function PeoplePage() {
  const [search, setSearch] = useState("");
  const filtered = people.filter(p => `${p.name} ${p.role} ${p.skills.join(" ")}`.toLowerCase().includes(search.toLowerCase()));
  return <PageShell><div className="page-container"><section className="page-intro"><div className="breadcrumb"><Link href="/">Fieldwork</Link><span>/</span><span>The people</span></div><h1>Different skills.<br />Good company.</h1><p>Independent people who care about their craft. Find someone whose way of working feels like a good fit.</p></section><div className="board-toolbar"><span className="muted" style={{ fontSize: 11 }}>A few fictional faces from our example community</span><label className="search-field"><Search size={15} aria-hidden="true" /><input aria-label="Search people and skills" placeholder="A name, a skill, a good fit…" value={search} onChange={e => setSearch(e.target.value)} /></label></div><div className="people-grid">{filtered.map((p, index) => <article key={p.id} className="person-card"><Link href={`/people/${p.id}`} className={`person-art ${p.color}`} aria-label={`Meet ${p.name}`}><span className={`collage-shape ${["shape-flower", "shape-arch", "shape-lines", "shape-arch"][index % 4]}`} /><Avatar initials={p.initials} color={p.color} /></Link><div className="person-card-body"><Link href={`/people/${p.id}`}><h2>{p.name}</h2></Link><p>{p.role}</p><div className="skill-list">{p.skills.slice(0, 2).map(s => <span key={s}>{s}</span>)}</div><div className="availability"><span className="tiny-dot" />{p.availability}</div><Link href={`/people/${p.id}`} className="underlined-link">A little more about {p.name.split(" ")[0]} <ArrowUpRight size={14} /></Link></div></article>)}{!filtered.length && <EmptyState title="We haven’t met them yet." text="Try another name or skill to explore the example community." />}</div></div></PageShell>;
}
