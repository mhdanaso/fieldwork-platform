"use client";
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { projects as seedProjects, type Project, type ProjectStatus } from "@/lib/data";

type RoomContext = {
  projects: Project[]; saved: string[]; hydrated: boolean; toast: string;
  notify: (text: string) => void; toggleSave: (id: string) => void;
  updateProject: (id: string, status: ProjectStatus, detail?: string, delivery?: string) => void;
  addProject: (project: Project) => void; resetExample: () => void;
};
const Context = createContext<RoomContext | null>(null);
const KEY = "fieldwork:example:v1";
export function RoomProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [saved, setSaved] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && Array.isArray(raw.projects) && raw.projects.length < 100 && raw.projects.every((p: Project) => p.id && p.title && Array.isArray(p.events) && Array.isArray(p.criteria) && Array.isArray(p.skills))) setProjects(raw.projects);
      if (Array.isArray(raw?.saved)) setSaved(raw.saved.filter((id: unknown) => typeof id === "string"));
    } catch { /* Browser storage is optional. */ }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) { try { localStorage.setItem(KEY, JSON.stringify({ projects, saved })); } catch { /* Private browsing can disable storage. */ } }
  }, [projects, saved, hydrated]);
  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(""), 4500); return () => clearTimeout(timer); } }, [toast]);
  const notify = useCallback((text: string) => setToast(text), []);
  const toggleSave = (id: string) => setSaved(old => old.includes(id) ? old.filter(v => v !== id) : [...old, id]);
  const updateProject = (id: string, status: ProjectStatus, detail?: string, delivery?: string) => {
    const titles = { open: "Project reopened", agreed: "Agreement accepted", funded: "Example deposit recorded", submitted: "Delivery submitted", completed: "Example payment settled", disputed: "Review requested", refunded: "Example deposit returned" };
    setProjects(old => old.map(project => project.id !== id ? project : { ...project, status, ...(delivery ? { delivery } : {}), events: [...project.events, { title: titles[status], detail: detail || "Example action. No funds moved.", at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }] }));
  };
  const addProject = (project: Project) => setProjects(old => [project, ...old]);
  const resetExample = () => { setProjects(seedProjects); setSaved([]); notify("Example reset. Start fresh whenever you like."); };
  return <Context.Provider value={{ projects, saved, hydrated, toast, notify, toggleSave, updateProject, addProject, resetExample }}>{children}<div className={`toast ${toast ? "visible" : ""}`} role="status" aria-live="polite">{toast}</div></Context.Provider>;
}
export function useRoom() { const room = useContext(Context); if (!room) throw new Error("RoomProvider is missing"); return room; }
