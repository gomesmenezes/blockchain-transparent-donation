import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ethers } from "ethers";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const deploymentPath = resolve(
  rootDir,
  "frontend/src/contracts/DoacoesTransparentes.json"
);

if (!existsSync(deploymentPath)) {
  console.error("Rode npm run deploy:local antes de carregar os dados de exemplo.");
  process.exit(1);
}

const deployment = JSON.parse(readFileSync(deploymentPath, "utf8"));
if (!deployment.address) {
  console.error("Endereço do contrato não encontrado em DoacoesTransparentes.json.");
  process.exit(1);
}

const provider = new ethers.JsonRpcProvider(deployment.rpcUrl);
const accounts = await provider.listAccounts();

if (accounts.length < 4) {
  console.error("A rede local do Hardhat precisa estar ligada com contas de teste.");
  process.exit(1);
}

const [ong, doador1, doador2, fornecedor] = accounts;
const contratoOng = new ethers.Contract(deployment.address, deployment.abi, ong);
const contratoDoador1 = new ethers.Contract(deployment.address, deployment.abi, doador1);
const contratoDoador2 = new ethers.Contract(deployment.address, deployment.abi, doador2);

// Códigos E2E de Pix fictícios (32 caracteres, começando com "E")
let pixSeq = 0;
const pix = () => `E00000000202612031000SEED${String(++pixSeq).padStart(7, "0")}`;

// Registra a doação (pendente) e, se indicado, a ONG confirma após conferir o extrato
const indices = new Map();
async function doarEConfirmar(contratoDoador, idCampanha, valor, confirmar = true) {
  await (await contratoDoador.doar(idCampanha, valor, pix())).wait();
  const indice = indices.get(idCampanha) ?? 0n;
  indices.set(idCampanha, indice + 1n);
  if (confirmar) {
    await (await contratoOng.confirmarDoacao(idCampanha, indice)).wait();
  }
}

console.log(`Conectado ao contrato ${deployment.address}`);
console.log(`ONG (Conta #0): ${ong.address}`);

// Campanha 1: Cestas básicas (roteiro da Fase 1)
await (await contratoOng.criarCampanha("Cestas básicas (Bairro Itararé)", 1000n)).wait();
await doarEConfirmar(contratoDoador1, 1n, 500n);
await doarEConfirmar(contratoDoador2, 1n, 200n);
await (
  await contratoOng.registrarGasto(
    1n,
    300n,
    "Compra de 6 cestas básicas em atacarejo local",
    fornecedor.address,
    "NF-12345"
  )
).wait();

// Doação pendente: ainda não conferida pela ONG (não entra no saldo)
await doarEConfirmar(contratoDoador2, 1n, 300n, false);

// Campanha 2: Kit escolar 2026 (meta atingida)
await (await contratoOng.criarCampanha("Kit escolar (Comunidade Pedregal)", 1500n)).wait();
await doarEConfirmar(contratoDoador1, 2n, 900n);
await doarEConfirmar(contratoDoador2, 2n, 650n);
await (
  await contratoOng.registrarGasto(
    2n,
    820n,
    "Cadernos, mochilas e estojos para 20 alunos",
    fornecedor.address,
    "NF-98412"
  )
).wait();

// Campanha 3: Apoio às famílias atingidas pelas chuvas (encerrada com saldo restante)
await (await contratoOng.criarCampanha("Apoio às famílias (chuvas)", 800n)).wait();
await doarEConfirmar(contratoDoador2, 3n, 800n);
await (await contratoOng.encerrarCampanha(3n)).wait();
await (
  await contratoOng.registrarGasto(
    3n,
    550n,
    "Colchões e água mineral entregues às famílias",
    fornecedor.address,
    "NF-77201"
  )
).wait();

console.log("Campanhas de exemplo carregadas na rede local.");
