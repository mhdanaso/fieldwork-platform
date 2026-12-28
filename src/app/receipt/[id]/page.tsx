import { WorkReceipt } from "@/components/work-receipt";
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <WorkReceipt id={id} />; }
