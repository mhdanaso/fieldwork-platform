import { createWalletClient, custom, type EIP1193Provider } from "viem";
import { baseSepolia } from "viem/chains";

export type BrowserProvider = EIP1193Provider & {
  on?: (event: string, fn: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, fn: (...args: unknown[]) => void) => void;
};
export type DiscoveredWallet = { info: { uuid: string; name: string }; provider: BrowserProvider };
declare global { interface Window { ethereum?: BrowserProvider } }

export function discoverBrowserWallets(announce: (wallet: DiscoveredWallet) => void) {
  let found = false;
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<DiscoveredWallet>).detail;
    if (typeof detail?.provider?.request === "function" && detail.info?.uuid && detail.info.name) {
      found = true;
      announce(detail);
    }
  };
  window.addEventListener("eip6963:announceProvider", listener);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  const fallback = setTimeout(() => {
    if (!found && window.ethereum) announce({ info: { uuid: "browser", name: "Browser wallet" }, provider: window.ethereum });
  }, 350);
  return () => { clearTimeout(fallback); window.removeEventListener("eip6963:announceProvider", listener); };
}

export async function connectBaseSepolia(provider: BrowserProvider) {
  const client = createWalletClient({ chain: baseSepolia, transport: custom(provider) });
  const [address] = await client.requestAddresses();
  if (!address) throw new Error("Rabby did not return a connected account.");
  if (await client.getChainId() !== baseSepolia.id) {
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x14a34" }] });
    } catch (error) {
      if ((error as { code?: number }).code !== 4902) throw error;
      await provider.request({ method: "wallet_addEthereumChain", params: [{ chainId: "0x14a34", chainName: "Base Sepolia", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: ["https://sepolia.base.org"], blockExplorerUrls: ["https://sepolia.basescan.org"] }] });
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x14a34" }] });
    }
  }
  if (await client.getChainId() !== baseSepolia.id) throw new Error("Connect to Base Sepolia (84532), not Ethereum Sepolia or Base mainnet.");
  return { client, address };
}
