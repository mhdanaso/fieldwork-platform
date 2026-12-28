# Deploy Fieldwork with Rabby

The `/deploy` page deploys the tested contracts through a browser wallet. You keep the keys in Rabby and approve each contract creation yourself. No private key or seed phrase belongs in this page, Vercel, or chat.

## Before starting

- Open the page in the browser with the unlocked Rabby extension.
- The deployment network is **Base Sepolia**, chain ID **84532**.
- Ethereum Sepolia is a separate network. Its ETH balance cannot pay Base Sepolia gas directly.
- Use test ETH for gas. FIELDTEST is a freely claimable demonstration asset and cannot pay gas.
- The page reads the actual Base Sepolia balance. Rabby shows the fee before you approve.

Official Base network information: https://docs.base.org/get-started/connect-to-base
Base Sepolia faucet: https://faucets.chain.link/base-sepolia

## Deployment

1. Open `https://fieldwork-platform.vercel.app/deploy` after the deployment-page commit is pushed and Vercel finishes building. For local testing, use `http://127.0.0.1:3000/deploy`.
2. Select Rabby if multiple extensions are installed. Click **Connect Rabby** and approve the connection/network request.
3. Confirm that the page displays **Base Sepolia ETH** for the intended account.
4. Review the two-contract explanation and tick the deployment confirmation.
5. Click **Deploy test token**. In Rabby, review a contract creation on Base Sepolia with zero ETH value; testnet gas is separate. Approve only if it matches.
6. Wait until the page confirms the token receipt and address.
7. Click **Deploy escrow**. Its constructor must reference that confirmed test-token address. Review and approve the second creation in Rabby.
8. Wait until both receipts are confirmed and checked. Download the public deployment record.

These are new contract creations, not asset purchases. The deployer has no escrow administrator withdrawal function. Agreement participants and reviewers are selected when each agreement is created.

## Connect the app

After both deployments are confirmed, copy the two displayed public variables:

```dotenv
NEXT_PUBLIC_TOKEN_ADDRESS=0xYOUR_CONFIRMED_TOKEN_ADDRESS
NEXT_PUBLIC_ESCROW_ADDRESS=0xYOUR_CONFIRMED_ESCROW_ADDRESS
```

Add them to **Vercel → project → Environment Variables → Production** as public Config values, then redeploy. Put the same public values in the ignored local `.env.local` file for local testing. Do not replace the Supabase values.

Open `/live` after redeployment. Both contract entries should be configured. Connect Rabby, claim free FIELDTEST, and test an agreement with distinct client, professional, and reviewer addresses.

## Resume after refresh or timeout

The page records the deployment transaction hash in browser storage before waiting for confirmation. A submitted hash is not a successful deployment.

- If the page has a saved hash, click **Check saved receipt** rather than deploying again.
- Check the token before checking the escrow, because the escrow must reference that token.
- Checking a receipt is a read; it does not send another transaction.
- If browser storage was cleared or you changed origins, recover with the deployment transaction hash from Rabby history using the recovery section.
- A recovered transaction must match the deployer, network, zero ETH value, exact compiled creation input, and expected escrow token. Unrelated hashes are rejected.
- Reverted transactions can spend gas. The UI allows an explicit retry only after checking the failed receipt.

## Build and source verification

Browser bytecode is generated from the Hardhat build:

```sh
npm run prepare:deployment
npm run check:deployment
```

Commit `src/lib/deployment-artifacts.ts` and `public/contracts/*.standard-input.json`. Do not commit `artifacts/`, compiler caches, or `.env.local`. CI checks that the committed browser bundle matches the compiled sources.

The page provides each contract's Solidity standard-JSON input for explorer verification. Use the displayed compiler version, optimizer setting, and constructor address. This export makes verification possible; neither a successful receipt nor downloading the file means an explorer has already verified the contract.

The browser deployment uses the established viem wallet API: https://viem.sh/docs/contract/deployContract
