const hre = require("hardhat");
const fs = require("node:fs");
async function main() {
  if (!process.env.DEPLOYER_PRIVATE_KEY) throw new Error("Set DEPLOYER_PRIVATE_KEY in .env.local to a dedicated testnet deployer. Never put it in a NEXT_PUBLIC variable.");
  const token = await (await hre.ethers.getContractFactory("FieldworkTestToken")).deploy();
  await token.waitForDeployment();
  const escrow = await (await hre.ethers.getContractFactory("FieldworkEscrow")).deploy(await token.getAddress());
  await escrow.waitForDeployment();
  const deployment = { chainId: 84532, token: await token.getAddress(), escrow: await escrow.getAddress(), deployedAt: new Date().toISOString() };
  fs.mkdirSync("deployments", { recursive: true });
  fs.writeFileSync("deployments/base-sepolia.json", JSON.stringify(deployment, null, 2));
  console.log("Deployment complete. Public configuration:");
  console.log(`NEXT_PUBLIC_TOKEN_ADDRESS=${deployment.token}`);
  console.log(`NEXT_PUBLIC_ESCROW_ADDRESS=${deployment.escrow}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
