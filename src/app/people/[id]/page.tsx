import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, BriefcaseBusiness, CircleCheck } from "lucide-react";
import { PageShell, Avatar, ProjectCard } from "@/components/ui";
import { people, projects } from "@/lib/data";
export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const person = people.find(p => p.id === id); if (!person) notFound();
  return <PageShell><div className="page-container"><div className="breadcrumb" style={{ paddingTop: 30, marginBottom: 0 }}><Link href="/people">The people</Link><span>/</span><span>{person.name}</span></div><section className="profile-hero"><div><div className="profile-identity"><Avatar initials={person.initials} color={person.color} size="large" /><div><h1>{person.name}</h1><p>{person.role}</p></div></div><p className="profile-bio">{person.bio}</p><div className="skill-list">{person.skills.map(s => <span key={s}>{s}</span>)}</div></div><aside className="profile-meta"><div><MapPin size={14} />{person.location}</div><div><BriefcaseBusiness size={14} />Independent professional</div><div><CircleCheck size={14} />{person.availability}</div></aside></section><section className="profile-section"><h2>The kind of work {person.name.split(" ")[0]} could help with.</h2><div className="project-grid">{projects.filter(p => p.id === person.project).map(p => <ProjectCard project={p} key={p.id} />)}</div><p className="example-caption" style={{ textAlign: "left" }}>Illustrative profile. This is a relevant example brief, not a claim of completed work.</p></section></div></PageShell>;
}
