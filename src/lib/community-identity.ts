import type { User } from "@supabase/supabase-js";
import type { Address } from "viem";

// Supabase Web3 identities use this provider subject. Do not infer identity
// from editable user_metadata or from an address typed into a work request.
// Format: https://github.com/supabase/auth/blob/master/internal/api/web3.go
export function communityWalletAddress(user: User | null): Address | undefined {
  for (const identity of user?.identities || []) {
    if (identity.provider !== "web3") continue;
    const providerId = (identity as typeof identity & { provider_id?: unknown }).provider_id;
    for (const subject of [providerId, identity.identity_data?.sub]) {
      const match = typeof subject === "string" && /^web3:ethereum:(0x[\da-f]{40})$/i.exec(subject);
      if (match) return match[1] as Address;
    }
  }
}
