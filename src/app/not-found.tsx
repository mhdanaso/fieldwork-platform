import Link from "next/link";
import { Logo } from "@/components/ui";
export default function NotFound() { return <main id="main" className="error-page"><Logo /><h1>A room we haven’t opened.</h1><p>This page isn’t here. There’s still plenty to explore on the project board.</p><Link className="button button-dark" href="/projects">Back to the projects</Link></main>; }
