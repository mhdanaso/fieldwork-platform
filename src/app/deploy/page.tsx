import type { Metadata } from "next";
import { DeploymentWizard } from "@/components/deployment-wizard";
export const metadata: Metadata = { title: "Deploy testnet contracts", robots: { index: false, follow: false } };
export default function DeployPage() { return <DeploymentWizard />; }
