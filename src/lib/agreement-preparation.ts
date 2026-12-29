import type { SupabaseClient } from "@supabase/supabase-js";
import { isAddress, zeroAddress, type Address } from "viem";

export type PreparedAgreement = {
  briefId: string;
  ownerId: string;
  title: string;
  client: Address;
  professional: Address;
  amount: string;
  terms: string;
};

// Preparation is an editable proposal. It creates no contract or payment.
export async function prepareSelectedAgreement(db: SupabaseClient, briefId: string, ownerId: string, client: Address): Promise<PreparedAgreement> {
  const auth = await db.auth.getUser();
  if (auth.error) throw auth.error;
  if (auth.data.user?.id !== ownerId) throw new Error("Your community account changed. Sign in again before preparing this agreement.");
  const brief = await db.from("briefs").select("id,owner_id,title,description,amount,status,selected_user_id").eq("id", briefId).single();
  if (brief.error) throw brief.error;
  const selected = brief.data;
  if (!selected || selected.owner_id !== ownerId || selected.status !== "selected" || !selected.selected_user_id) throw new Error("Only the owner of a brief with a selected collaborator can prepare its agreement. Refresh the community first.");
  const request = await db.from("work_requests").select("brief_id,member_id,proposed_wallet,status").eq("brief_id", briefId).eq("member_id", selected.selected_user_id).eq("status", "selected").single();
  if (request.error) throw request.error;
  if (!request.data || request.data.brief_id !== briefId || request.data.member_id !== selected.selected_user_id || request.data.status !== "selected") throw new Error("The selected application changed. Refresh the brief before continuing.");
  const professional = String(request.data.proposed_wallet).trim();
  if (!isAddress(professional) || professional.toLowerCase() === zeroAddress || professional.toLowerCase() === client.toLowerCase()) throw new Error("The selected application needs a valid professional payment address distinct from the client. Confirm the address with the professional.");
  const amount = Number(selected.amount);
  if (!Number.isFinite(amount) || amount < 0.01 || amount > 10000 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) throw new Error("The brief's budget is invalid. Review it before preparing an agreement.");
  if (typeof selected.description !== "string" || selected.description.trim().length < 30 || selected.description.length > 5000) throw new Error("The brief needs a deliverable description between 30 and 5,000 characters.");
  return { briefId, ownerId, title: selected.title, client, professional, amount: amount.toFixed(2), terms: selected.description.trim() };
}
