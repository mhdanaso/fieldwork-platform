import { OnchainReceipt } from "@/components/onchain-receipt";
export default async function PublicReceiptPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <OnchainReceipt id={id} />; }
