export type ProjectStatus = "open" | "agreed" | "funded" | "submitted" | "completed" | "disputed" | "refunded";
export type Project = {
  id: string; title: string; client: string; category: string; description: string;
  amount: number; duration: string; skills: string[]; art: string;
  status: ProjectStatus; worker: string; criteria: string[]; delivery?: string;
  events: { title: string; detail: string; at: string }[];
};
export const projects: Project[] = [
  {
    id: "morrow", title: "Give a neighborhood café its own identity.", client: "Morrow Coffee",
    category: "Design", description: "We’re opening a small, slow-paced café. Help us bring that feeling to life with a thoughtful identity, a wordmark, and a menu that feels like us.",
    amount: 850, duration: "2 weeks", skills: ["Brand identity", "Typography"], art: "morrow", status: "open", worker: "Maya Chen",
    criteria: ["One original wordmark, supplied as SVG and PDF", "A considered color palette and type pairing", "An editable, two-sided A5 menu", "A short handover guide with usage examples"],
    events: [{ title: "The brief is open", detail: "Morrow Coffee is looking for a thoughtful brand designer.", at: "Just added" }]
  },
  {
    id: "forma", title: "A quieter website for a furniture studio.", client: "Forma Studio",
    category: "Development", description: "A small collection of objects, made with care. We need a fast, accessible three-page website that lets the work speak for itself.",
    amount: 1200, duration: "3 weeks", skills: ["React", "Web development"], art: "forma", status: "open", worker: "Alex Morgan",
    criteria: ["Responsive home, collection, and contact pages", "Keyboard-accessible navigation and forms", "Editable content with a handover guide", "Working production deployment"],
    events: [{ title: "The brief is open", detail: "Forma Studio is looking for an independent developer.", at: "Just added" }]
  },
  {
    id: "ordinary", title: "Find the words for everyday objects.", client: "Ordinary Goods",
    category: "Writing", description: "Our first collection is almost ready. We’re looking for warm, useful product descriptions and a brand story that sounds like a person.",
    amount: 450, duration: "1 week", skills: ["Copywriting", "Brand voice"], art: "ordinary", status: "open", worker: "Sam Rivera",
    criteria: ["A 300-word brand story", "Six product descriptions, 80–120 words each", "A short brand voice reference", "Editable source document with final copy"],
    events: [{ title: "The brief is open", detail: "Ordinary Goods is looking for a writer.", at: "Just added" }]
  },
  {
    id: "open-house", title: "Help a new creative space find its people.", client: "Open House",
    category: "Marketing", description: "A welcoming space for workshops and small exhibitions. Build a practical launch plan and the first set of social posts.",
    amount: 650, duration: "2 weeks", skills: ["Content strategy", "Social media"], art: "openhouse", status: "open", worker: "Jordan Lee",
    criteria: ["A two-week launch calendar", "Six ready-to-publish posts", "A clear audience and channel recommendation", "Editable assets and a simple measurement plan"],
    events: [{ title: "The brief is open", detail: "Open House is looking for a creative marketer.", at: "Just added" }]
  }
];
export const people = [
  { id: "maya", name: "Maya Chen", initials: "MC", role: "Independent brand designer", location: "Bengaluru, India", skills: ["Brand identity", "Typography", "Art direction"], color: "peach", bio: "I help small businesses find a visual language that feels like them. Thoughtful identities, useful systems, and a little personality.", project: "morrow", availability: "Open to a good project" },
  { id: "alex", name: "Alex Morgan", initials: "AM", role: "Creative developer", location: "Lisbon, Portugal", skills: ["React", "Web development", "Accessibility"], color: "sage", bio: "Building thoughtful websites for people who care about the details. I work at the intersection of design and development.", project: "forma", availability: "Available next month" },
  { id: "sam", name: "Sam Rivera", initials: "SR", role: "Writer & brand strategist", location: "London, UK", skills: ["Copywriting", "Brand voice", "Strategy"], color: "lavender", bio: "Good words make things clearer. I work with independent businesses to tell their story without the noise.", project: "ordinary", availability: "Open to a good project" },
  { id: "jordan", name: "Jordan Lee", initials: "JL", role: "Community & content", location: "Toronto, Canada", skills: ["Content strategy", "Social media", "Community"], color: "yellow", bio: "Helping good ideas meet the right people. Practical launches, considered content, and communities that feel welcoming.", project: "open-house", availability: "Open to a good project" }
];
export const categories = ["All projects", "Design", "Development", "Writing", "Marketing"];
export const money = (amount: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(amount);
export const statusLabel: Record<ProjectStatus, string> = { open: "Open for work", agreed: "Agreement accepted", funded: "Deposit confirmed", submitted: "In review", completed: "Payment settled", disputed: "Under review", refunded: "Refunded" };
export function safeUrl(value: string) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}
