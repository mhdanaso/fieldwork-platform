"use client";
import Link from "next/link";
import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { PageShell, ProjectCard, EmptyState } from "@/components/ui";
import { useRoom } from "@/components/room-provider";
import { categories } from "@/lib/data";
export default function ProjectsPage() {
  const { projects, saved } = useRoom();
  const [category, setCategory] = useState("All projects");
  const [search, setSearch] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);
  const filtered = projects.filter(p => (category === "All projects" || p.category === category) && (!onlySaved || saved.includes(p.id)) && `${p.title} ${p.client} ${p.skills.join(" ")}`.toLowerCase().includes(search.toLowerCase()));
  return <PageShell><div className="page-container"><section className="page-intro"><div className="breadcrumb"><Link href="/">Fieldwork</Link><span>/</span><span>The project board</span></div><div className="intro-row"><div><h1>A good fit is out there.</h1><p>Considered briefs from independent businesses. Find something that could use your particular way of seeing things.</p></div><Link className="button button-dark" href="/projects/new">Bring a project <Plus size={15} /></Link></div></section><div className="board-toolbar"><div className="filter-tabs" aria-label="Project category">{categories.map(c => <button key={c} className={c === category ? "active" : ""} onClick={() => setCategory(c)} aria-pressed={category === c}>{c}</button>)}</div><label className="search-field"><Search size={15} aria-hidden="true" /><input aria-label="Search projects" placeholder="Find your kind of work…" value={search} onChange={e => setSearch(e.target.value)} /></label><label className="board-toggle"><input type="checkbox" checked={onlySaved} onChange={e => setOnlySaved(e.target.checked)} /> Saved</label></div><div className="project-grid board-grid">{filtered.length ? filtered.map((p, i) => <ProjectCard project={p} key={p.id} index={i} />) : <EmptyState title="A little quiet in this corner." text="Try a different skill or category, or bring a project of your own." action={<button className="button button-outline" onClick={() => { setSearch(""); setCategory("All projects"); setOnlySaved(false); }}>Clear filters</button>} />}</div><div className="board-footer"><span>{filtered.length} {filtered.length === 1 ? "project" : "projects"} to explore</span><span>Good work starts with a clear brief.</span></div></div></PageShell>;
}
