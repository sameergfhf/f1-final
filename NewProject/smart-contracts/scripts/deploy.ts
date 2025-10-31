import { ethers } from "hardhat";

async function main() {
  console.log("🚀 Deploying UserRegistry contract...");

  const UserRegistry = await ethers.getContractFactory("UserRegistry");
  const userRegistry = await UserRegistry.deploy();

  await userRegistry.waitForDeployment();

  const address = await userRegistry.getAddress();
  console.log("✅ UserRegistry deployed to:", address);

  // If using Sepolia, you can verify on Etherscan
  console.log("\n📝 To verify on Etherscan, run:");
  console.log(`npx hardhat verify --network sepolia ${address}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });


