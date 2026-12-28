"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PageShell } from "@/components/ui";
import { useRoom } from "@/components/room-provider";
export default function NewProjectPage() {
  const { addProject, notify } = useRoom();
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const title = String(data.get("title") || "").trim();
    const criteria = String(data.get("criteria") || "").split("\n").map(s => s.trim()).filter(Boolean);
    const amount = Number(data.get("amount"));
    if (title.length < 10 || !criteria.length || !Number.isFinite(amount) || amount <= 0 || amount > 1000000) { setError("Give your project a descriptive title, at least one deliverable, and a budget between 1 and 1,000,000 test tokens."); setTimeout(() => errorRef.current?.focus(), 0); return; }
    const category = String(data.get("category"));
    const art = ({ Design: "morrow", Development: "forma", Writing: "ordinary", Marketing: "openhouse" } as Record<string, string>)[category] || "forma";
    const id = `brief-${crypto.randomUUID().slice(0, 8)}`;
    addProject({ id, title, client: String(data.get("client") || "Your independent business"), category, description: String(data.get("description")), amount, duration: String(data.get("duration")), skills: String(data.get("skills")).split(",").map(s => s.trim()).filter(Boolean).slice(0, 5), art, status: "open", worker: "Independent collaborator", criteria, events: [{ title: "You created an example brief", detail: "Stored in this browser only. No public listing or payment was created.", at: "Just now" }] });
    notify("Your example brief is ready. It’s saved in this browser."); router.push(`/projects/${id}`);
  }
  return <PageShell><div className="page-container"><div className="form-page"><div className="breadcrumb"><Link href="/projects">The project board</Link><span>/</span><span>A new brief</span></div><h1>Good work starts<br />with a good brief.</h1><p>A little context goes a long way. Tell people what you’re making, what you need, and what a thoughtful handover looks like.</p><form className="form-card" onSubmit={submit}><div className="form-error" ref={errorRef} tabIndex={-1} role="alert">{error}</div><div className="field"><label htmlFor="title">What are we making?</label><input id="title" name="title" required minLength={10} maxLength={100} placeholder="A thoughtful website for our independent studio" /></div><div className="field-row"><div className="field"><label htmlFor="client">Your business or project name</label><input id="client" name="client" required maxLength={60} placeholder="Your studio" /></div><div className="field"><label htmlFor="category">The kind of work</label><select id="category" name="category">{["Design", "Development", "Writing", "Marketing"].map(c => <option key={c}>{c}</option>)}</select></div></div><div className="field"><label htmlFor="description">A little context</label><textarea id="description" name="description" required minLength={30} maxLength={3000} placeholder="Introduce the project, who it’s for, and why it matters. A clear problem is a good place to start." /></div><div className="field"><label htmlFor="criteria">What should the final handover include?</label><textarea id="criteria" name="criteria" required maxLength={2000} placeholder={"One responsive home page\nWorking contact form\nSource files and a short handover guide"} /><small>One specific deliverable per line. These become your acceptance criteria.</small></div><div className="field-row"><div className="field"><label htmlFor="amount">Example budget · test tokens</label><input id="amount" name="amount" type="number" min="1" max="1000000" step="1" required placeholder="850" /></div><div className="field"><label htmlFor="duration">Time to make it</label><select id="duration" name="duration"><option>1 week</option><option>2 weeks</option><option>3 weeks</option><option>4 weeks</option></select></div></div><div className="field"><label htmlFor="skills">The skills you’re looking for</label><input id="skills" name="skills" required maxLength={150} placeholder="React, accessibility, web design" /><small>Separate up to five skills with commas.</small></div><p className="policy-note">You’re creating a local example. It stays in this browser and can be reset. To create a funded agreement on Base Sepolia, use the testnet workspace.</p><div className="form-actions"><span>A clear scope is a kind start.</span><button className="button button-blue" type="submit">Create example brief <ArrowUpRight size={16} /></button></div></form></div></div></PageShell>;
}
