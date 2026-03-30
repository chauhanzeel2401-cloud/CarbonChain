// Deployment script for CarbonChain
// Run: npx hardhat run scripts/deploy.js --network localhost

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const CarbonChain = await ethers.getContractFactory("CarbonChain");
  const contract = await CarbonChain.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("CarbonChain deployed to:", address);
  console.log("");
  console.log("Next step: paste this address into frontend/app.js");
  console.log('  const CONTRACT_ADDRESS = "' + address + '";');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
