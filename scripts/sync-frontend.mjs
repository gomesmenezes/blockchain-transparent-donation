import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");

const artifactPath = resolve(
  rootDir,
  "artifacts/contracts/DoacoesTransparentes.sol/DoacoesTransparentes.json"
);
const deployedAddressesPath = resolve(
  rootDir,
  "ignition/deployments/chain-31337/deployed_addresses.json"
);
const outputPath = resolve(
  rootDir,
  "frontend/src/contracts/DoacoesTransparentes.json"
);

if (!existsSync(artifactPath)) {
  console.error("Artefato não encontrado. Execute `npm run compile` primeiro.");
  process.exit(1);
}

const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));

let address = "";
if (existsSync(deployedAddressesPath)) {
  const deployed = JSON.parse(readFileSync(deployedAddressesPath, "utf8"));
  address = deployed["DoacoesTransparentesModule#DoacoesTransparentes"] ?? "";
}

const payload = {
  contractName: artifact.contractName,
  chainId: 31337,
  rpcUrl: "http://127.0.0.1:8545",
  address,
  abi: artifact.abi,
  updatedAt: new Date().toISOString(),
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, JSON.stringify(payload, null, 2) + "\n", "utf8");

console.log(`Frontend sincronizado com sucesso!`);
console.log(`  Arquivo:  ${outputPath}`);
console.log(`  Contrato: ${address || "(ainda não implantado)"}`);
