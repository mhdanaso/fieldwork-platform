import type { Address } from "viem";

export const recentAgreementLimit = 12;
export const recentStorageKey = (contract: Address) => `fieldwork:recent:84532:${contract.toLowerCase()}`;

export function normalizeAgreementId(value: string): string {
  if (!/^\d{1,78}$/.test(value.trim())) throw new Error("Enter a positive agreement ID.");
  const id = BigInt(value.trim());
  if (id < 1n || id > 2n ** 256n - 1n) throw new Error("Enter a valid positive agreement ID.");
  return id.toString();
}

export function rememberAgreement(ids: string[], value: string): string[] {
  const id = normalizeAgreementId(value);
  return [id, ...ids.filter(previous => previous !== id)].slice(0, recentAgreementLimit);
}

export function readRecentAgreements(storage: Storage, contract: Address): string[] {
  const raw = storage.getItem(recentStorageKey(contract));
  if (raw !== null) {
    if (raw.length > 8192) throw new Error("The saved recent-agreement list could not be read. Open an agreement to rebuild it.");
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !Array.isArray(value.ids)) throw new Error("The saved recent-agreement list could not be read. Open an agreement to rebuild it.");
    const ids: string[] = [];
    for (const candidate of value.ids.slice(0, recentAgreementLimit)) {
      if (typeof candidate !== "string") continue;
      try { const id = normalizeAgreementId(candidate); if (!ids.includes(id)) ids.push(id); } catch { /* Ignore malformed history entries; they grant no authority. */ }
    }
    return ids;
  }
  // Earlier versions already saved terms for agreements created in this browser.
  // Import their IDs without reading or copying the private terms.
  const prefix = `fieldwork:terms:${contract}:`.toLowerCase();
  const ids = new Set<string>();
  for (let index = 0; index < Math.min(storage.length, 2000); index++) {
    const key = storage.key(index);
    if (!key?.toLowerCase().startsWith(prefix)) continue;
    try { ids.add(normalizeAgreementId(key.slice(prefix.length))); } catch { /* Unrelated local data is not an agreement. */ }
  }
  return [...ids].sort((a, b) => BigInt(a) > BigInt(b) ? -1 : 1).slice(0, recentAgreementLimit);
}

export function writeRecentAgreements(storage: Storage, contract: Address, ids: string[]) {
  storage.setItem(recentStorageKey(contract), JSON.stringify({ version: 1, ids: ids.slice(0, recentAgreementLimit) }));
}
