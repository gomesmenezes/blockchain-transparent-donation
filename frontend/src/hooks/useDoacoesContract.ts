import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ethers } from "ethers";
import deploymentConfig from "../contracts/DoacoesTransparentes.json";
import type {
  Campanha,
  Doacao,
  Gasto,
  OnChainEvent,
  TxFeedback,
} from "../types/blockchain";
import { formatBRL, parseContractError, shortenAddress } from "../lib/format";

interface Eip1193Provider {
  isMetaMask?: boolean;
  isPhantom?: boolean;
  isBraveWallet?: boolean;
  isCoinbaseWallet?: boolean;
  providers?: Eip1193Provider[];
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

interface Eip6963AnnounceEvent extends Event {
  detail: {
    info: {
      uuid: string;
      name: string;
      rdns: string;
    };
    provider: Eip1193Provider;
  };
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

function getFallbackMetaMaskProvider(): Eip1193Provider | null {
  if (!window.ethereum) return null;
  if (Array.isArray(window.ethereum.providers) && window.ethereum.providers.length > 0) {
    const pureMetaMask = window.ethereum.providers.find(
      (p) => p.isMetaMask && !p.isPhantom && !p.isBraveWallet && !p.isCoinbaseWallet
    );
    if (pureMetaMask) return pureMetaMask;
  }
  return window.ethereum;
}

const HARDHAT_CHAIN_ID = 31337;
const HARDHAT_CHAIN_HEX = "0x7a69";
const RPC_URL = deploymentConfig.rpcUrl || "http://127.0.0.1:8545";
const STORAGE_KEY = "doacoes_transparentes_contract_address";

export type WalletMode = "none" | "metamask" | "hardhat-ong" | "hardhat-doador";

export function useDoacoesContract() {
  const [contractAddress, setContractAddressState] = useState<string>(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && ethers.isAddress(saved)) return saved;
    return deploymentConfig.address || "";
  });

  const [walletMode, setWalletMode] = useState<WalletMode>("none");
  const [account, setAccount] = useState<string | null>(null);
  const [metaMaskAccounts, setMetaMaskAccounts] = useState<string[]>([]);
  const [walletBalanceEth, setWalletBalanceEth] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [hasMetaMask, setHasMetaMask] = useState<boolean>(false);

  const metaMaskProviderRef = useRef<Eip1193Provider | null>(getFallbackMetaMaskProvider());
  const [providerVersion, setProviderVersion] = useState(0);

  const getMetaMaskProvider = useCallback((): Eip1193Provider | null => {
    return metaMaskProviderRef.current ?? getFallbackMetaMaskProvider();
  }, []);

  const [nodeOnline, setNodeOnline] = useState<boolean>(false);
  const [contractDeployed, setContractDeployed] = useState<boolean>(false);
  const [ongAddress, setOngAddress] = useState<string>("");
  const [campanhas, setCampanhas] = useState<Campanha[]>([]);
  const [events, setEvents] = useState<OnChainEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [nodeError, setNodeError] = useState<string | null>(null);

  const [txFeedback, setTxFeedback] = useState<TxFeedback>({
    phase: "idle",
    action: "",
    message: "",
  });

  const setContractAddress = useCallback((nextAddress: string) => {
    const trimmed = nextAddress.trim();
    if (!trimmed) {
      window.localStorage.removeItem(STORAGE_KEY);
      setContractAddressState(deploymentConfig.address || "");
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, trimmed);
    setContractAddressState(trimmed);
  }, []);

  const readProvider = useMemo(() => new ethers.JsonRpcProvider(RPC_URL), []);

  const isOng = Boolean(
    account && ongAddress && account.toLowerCase() === ongAddress.toLowerCase()
  );

  const isCorrectNetwork =
    walletMode === "hardhat-ong" || walletMode === "hardhat-doador"
      ? nodeOnline
      : chainId === HARDHAT_CHAIN_ID;

  const getReadContract = useCallback(() => {
    if (!contractAddress || !ethers.isAddress(contractAddress)) return null;
    return new ethers.Contract(contractAddress, deploymentConfig.abi, readProvider);
  }, [contractAddress, readProvider]);

  const getWriteContract = useCallback(async () => {
    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      throw new Error("O endereço do contrato não está configurado. Rode o deploy local primeiro.");
    }

    if (walletMode === "hardhat-ong" || walletMode === "hardhat-doador") {
      const idx = walletMode === "hardhat-ong" ? 0 : 1;
      const signer = await readProvider.getSigner(idx);
      return new ethers.Contract(contractAddress, deploymentConfig.abi, signer);
    }

    const ethereum = getMetaMaskProvider();
    if (!ethereum) {
      throw new Error("MetaMask não encontrado no navegador. Instale a extensão ou escolha uma conta de teste no menu.");
    }

    const browserProvider = new ethers.BrowserProvider(ethereum);
    await browserProvider.send("eth_requestAccounts", []);
    const network = await browserProvider.getNetwork();

    if (Number(network.chainId) !== HARDHAT_CHAIN_ID) {
      throw new Error("Mude para a rede Hardhat Local (Chain ID 31337) no MetaMask.");
    }

    const signer = account
      ? await browserProvider.getSigner(account)
      : await browserProvider.getSigner();
    return new ethers.Contract(contractAddress, deploymentConfig.abi, signer);
  }, [account, contractAddress, getMetaMaskProvider, readProvider, walletMode]);

  const refreshWalletInfo = useCallback(
    async (overrideMode?: WalletMode, preferredMetaMaskAccount?: string) => {
      const mode = overrideMode ?? walletMode;
      const ethereum = getMetaMaskProvider();
      setHasMetaMask(Boolean(ethereum));

      // Always keep authorized MetaMask accounts list in sync if MetaMask is present
      let mmList: string[] = [];
      if (ethereum) {
        try {
          const rawAccounts = (await ethereum.request({
            method: "eth_accounts",
          })) as string[];
          mmList = (rawAccounts || []).map((a) => ethers.getAddress(a));
          setMetaMaskAccounts(mmList);
        } catch {
          setMetaMaskAccounts([]);
        }
      }

      if (mode === "hardhat-ong" || mode === "hardhat-doador") {
        try {
          const idx = mode === "hardhat-ong" ? 0 : 1;
          const signer = await readProvider.getSigner(idx);
          const addr = ethers.getAddress(await signer.getAddress());
          const bal = await readProvider.getBalance(addr);
          setAccount(addr);
          setChainId(HARDHAT_CHAIN_ID);
          setWalletBalanceEth(Number(ethers.formatEther(bal)).toFixed(3));
        } catch {
          setAccount(null);
          setWalletBalanceEth(null);
        }
        return;
      }

      if (!ethereum) {
        return;
      }

      try {
        const browserProvider = new ethers.BrowserProvider(ethereum);
        const network = await browserProvider.getNetwork();
        setChainId(Number(network.chainId));

        if (mmList.length > 0) {
          const chosen =
            preferredMetaMaskAccount &&
            mmList.some((a) => a.toLowerCase() === preferredMetaMaskAccount.toLowerCase())
              ? ethers.getAddress(preferredMetaMaskAccount)
              : mmList[0];

          if (mode === "none") {
            setWalletMode("metamask");
          }
          setAccount(chosen);
          const bal = await browserProvider.getBalance(chosen);
          setWalletBalanceEth(Number(ethers.formatEther(bal)).toFixed(3));
        } else {
          setAccount(null);
          setWalletBalanceEth(null);
        }
      } catch {
        // Wallet may be locked or switching networks
      }
    },
    [getMetaMaskProvider, readProvider, walletMode]
  );

  const refreshBlockchainData = useCallback(async () => {
    setLoading(true);
    setNodeError(null);

    try {
      await readProvider.getBlockNumber();
      setNodeOnline(true);
    } catch {
      setNodeOnline(false);
      setContractDeployed(false);
      setCampanhas([]);
      setEvents([]);
      setNodeError(
        "A rede local em http://127.0.0.1:8545 está fora do ar. Inicie com npm run node e depois rode npm run deploy:local."
      );
      setLoading(false);
      return;
    }

    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      setContractDeployed(false);
      setCampanhas([]);
      setEvents([]);
      setNodeError(
        "O contrato ainda não foi publicado. Rode npm run deploy:local em outro terminal."
      );
      setLoading(false);
      return;
    }

    try {
      const code = await readProvider.getCode(contractAddress);
      if (code === "0x") {
        setContractDeployed(false);
        setCampanhas([]);
        setEvents([]);
        setNodeError(
          `Não há contrato em ${shortenAddress(contractAddress)}. Se você reiniciou a rede local, rode npm run deploy:local de novo.`
        );
        setLoading(false);
        return;
      }

      setContractDeployed(true);
      const contract = getReadContract();
      if (!contract) return;

      const [ongAddr, totalBig] = await Promise.all([
        contract.ong() as Promise<string>,
        contract.totalCampanhas() as Promise<bigint>,
      ]);

      setOngAddress(ethers.getAddress(ongAddr));
      const total = Number(totalBig);

      const loadedCampanhas: Campanha[] = [];
      for (let i = 1; i <= total; i++) {
        const [raw, saldoBig, atingida] = await Promise.all([
          contract.consultarCampanha(i),
          contract.saldoCampanha(i) as Promise<bigint>,
          contract.metaAtingida(i) as Promise<boolean>,
        ]);

        loadedCampanhas.push({
          id: Number(raw.id),
          nome: String(raw.nome),
          meta: Number(raw.meta),
          totalArrecadado: Number(raw.totalArrecadado),
          totalGasto: Number(raw.totalGasto),
          totalPendente: Number(raw.totalPendente),
          saldo: Number(saldoBig),
          aberta: Boolean(raw.aberta),
          metaAtingida: Boolean(atingida),
          dataCriacao: Number(raw.dataCriacao),
          doacoesCount: 0,
          gastosCount: 0,
        });
      }

      // Query all event types for audit feed
      const [evCriadas, evDoacoes, evConfirmadas, evRejeitadas, evGastos, evEncerradas] = await Promise.all([
        contract.queryFilter(contract.filters.CampanhaCriada(), 0, "latest"),
        contract.queryFilter(contract.filters.DoacaoRegistrada(), 0, "latest"),
        contract.queryFilter(contract.filters.DoacaoConfirmada(), 0, "latest"),
        contract.queryFilter(contract.filters.DoacaoRejeitada(), 0, "latest"),
        contract.queryFilter(contract.filters.GastoRegistrado(), 0, "latest"),
        contract.queryFilter(contract.filters.CampanhaEncerrada(), 0, "latest"),
      ]);

      const doacoesByCampanha = new Map<number, number>();
      const gastosByCampanha = new Map<number, number>();
      const parsedEvents: OnChainEvent[] = [];

      for (const log of evCriadas) {
        if ("args" in log && log.args) {
          parsedEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "CampanhaCriada",
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
            summary: `Campanha #${Number(log.args[0])} criada: ${String(log.args[1])}`,
            detail: `Meta de ${formatBRL(Number(log.args[2]))}`,
          });
        }
      }

      for (const log of evDoacoes) {
        if ("args" in log && log.args) {
          const cid = Number(log.args[0]);
          doacoesByCampanha.set(cid, (doacoesByCampanha.get(cid) ?? 0) + 1);
          parsedEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "DoacaoRegistrada",
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
            summary: `Doação de ${formatBRL(Number(log.args[2]))} na campanha #${cid} (pendente)`,
            detail: `Doador: ${shortenAddress(String(log.args[1]))} · Pix ${String(log.args[3])}`,
          });
        }
      }

      for (const log of evConfirmadas) {
        if ("args" in log && log.args) {
          parsedEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "DoacaoConfirmada",
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
            summary: `Doação de ${formatBRL(Number(log.args[2]))} confirmada na campanha #${Number(log.args[0])}`,
            detail: "A ONG conferiu o Pix no extrato. O valor entrou no saldo.",
          });
        }
      }

      for (const log of evRejeitadas) {
        if ("args" in log && log.args) {
          parsedEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "DoacaoRejeitada",
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
            summary: `Doação de ${formatBRL(Number(log.args[2]))} rejeitada na campanha #${Number(log.args[0])}`,
            detail: "O Pix não foi encontrado no extrato. O valor não entrou no saldo.",
          });
        }
      }

      for (const log of evGastos) {
        if ("args" in log && log.args) {
          const cid = Number(log.args[0]);
          gastosByCampanha.set(cid, (gastosByCampanha.get(cid) ?? 0) + 1);
          parsedEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "GastoRegistrado",
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
            summary: `Gasto de ${formatBRL(Number(log.args[1]))} na campanha #${cid}`,
            detail: `${String(log.args[2])} (para ${shortenAddress(String(log.args[3]))})`,
          });
        }
      }

      for (const c of loadedCampanhas) {
        c.doacoesCount = doacoesByCampanha.get(c.id) ?? 0;
        c.gastosCount = gastosByCampanha.get(c.id) ?? 0;
      }

      setCampanhas(loadedCampanhas.reverse());

      for (const log of evEncerradas) {
        if ("args" in log && log.args) {
          parsedEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "CampanhaEncerrada",
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
            summary: `Campanha #${Number(log.args[0])} encerrada`,
            detail: "Não recebe mais doações, mas a ONG ainda pode lançar gastos com o saldo restante.",
          });
        }
      }

      parsedEvents.sort((a, b) => b.blockNumber - a.blockNumber);
      setEvents(parsedEvents);
    } catch (err) {
      setNodeError(parseContractError(err));
    } finally {
      setLoading(false);
    }
  }, [contractAddress, getReadContract, readProvider]);

  const fetchCampaignDetails = useCallback(
    async (idCampanha: number): Promise<{ doacoes: Doacao[]; gastos: Gasto[] }> => {
      const contract = getReadContract();
      if (!contract) return { doacoes: [], gastos: [] };

      const [rawDoacoes, rawGastos] = await Promise.all([
        contract.listarDoacoes(idCampanha),
        contract.listarGastos(idCampanha),
      ]);

      const STATUS: Doacao["status"][] = ["pendente", "confirmada", "rejeitada"];
      const doacoes: Doacao[] = rawDoacoes
        .map(
          (
            d: {
              doador: string;
              valor: bigint;
              data: bigint;
              comprovantePix: string;
              status: bigint;
            },
            indice: number
          ) => ({
            indice,
            doador: ethers.getAddress(d.doador),
            valor: Number(d.valor),
            data: Number(d.data),
            comprovantePix: String(d.comprovantePix),
            status: STATUS[Number(d.status)] ?? "pendente",
          })
        )
        .reverse();

      const gastos: Gasto[] = rawGastos
        .map(
          (g: {
            valor: bigint;
            descricao: string;
            destinatario: string;
            referenciaComprovante: string;
            data: bigint;
          }) => ({
            valor: Number(g.valor),
            descricao: String(g.descricao),
            destinatario: ethers.getAddress(g.destinatario),
            referenciaComprovante: String(g.referenciaComprovante),
            data: Number(g.data),
          })
        )
        .reverse();

      return { doacoes, gastos };
    },
    [getReadContract]
  );

  const connectWallet = useCallback(async () => {
    const ethereum = getMetaMaskProvider();
    if (!ethereum) {
      setTxFeedback({
        phase: "error",
        action: "Conectar MetaMask",
        message:
          "MetaMask não encontrado neste navegador. Instale a extensão ou use uma conta de teste no menu da carteira.",
      });
      return;
    }

    try {
      setWalletMode("metamask");
      // If MetaMask already authorized at least one account, always call wallet_requestPermissions
      // so MetaMask opens its account-picker popup (eth_requestAccounts would silently return the old account).
      if (metaMaskAccounts.length > 0) {
        await ethereum.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
      } else {
        await ethereum.request({ method: "eth_requestAccounts" });
      }
      await refreshWalletInfo("metamask");
    } catch (err) {
      setTxFeedback({
        phase: "error",
        action: "Conectar MetaMask",
        message: parseContractError(err),
      });
    }
  }, [getMetaMaskProvider, metaMaskAccounts.length, refreshWalletInfo]);

  const selectMetaMaskAccount = useCallback(
    async (addr: string) => {
      setWalletMode("metamask");
      await refreshWalletInfo("metamask", addr);
    },
    [refreshWalletInfo]
  );

  const selectLocalAccount = useCallback(
    async (role: "hardhat-ong" | "hardhat-doador") => {
      try {
        const idx = role === "hardhat-ong" ? 0 : 1;
        const signer = await readProvider.getSigner(idx);
        const addr = ethers.getAddress(await signer.getAddress());
        const bal = await readProvider.getBalance(addr);
        setWalletMode(role);
        setAccount(addr);
        setChainId(HARDHAT_CHAIN_ID);
        setWalletBalanceEth(Number(ethers.formatEther(bal)).toFixed(3));
      } catch (err) {
        setTxFeedback({
          phase: "error",
          action: "Selecionar conta Hardhat",
          message: parseContractError(err),
        });
      }
    },
    [readProvider]
  );

  const disconnectWallet = useCallback(() => {
    setWalletMode("none");
    setAccount(null);
    setWalletBalanceEth(null);
  }, []);

  const switchToHardhatNetwork = useCallback(async () => {
    const ethereum = getMetaMaskProvider();
    if (!ethereum) return;
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: HARDHAT_CHAIN_HEX }],
      });
      await refreshWalletInfo("metamask");
    } catch (err: unknown) {
      const errorObj = err as { code?: number };
      if (errorObj.code === 4902) {
        try {
          await ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: HARDHAT_CHAIN_HEX,
                chainName: "Hardhat Local",
                rpcUrls: [RPC_URL],
                nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
              },
            ],
          });
          await refreshWalletInfo("metamask");
        } catch (addErr) {
          setTxFeedback({
            phase: "error",
            action: "Adicionar rede Hardhat",
            message: parseContractError(addErr),
          });
        }
      } else {
        setTxFeedback({
          phase: "error",
          action: "Trocar rede",
          message: parseContractError(err),
        });
      }
    }
  }, [getMetaMaskProvider, refreshWalletInfo]);

  const executeTx = useCallback(
    async (
      action: string,
      txBuilder: (contract: ethers.Contract) => Promise<ethers.ContractTransactionResponse>
    ) => {
      try {
        setTxFeedback({
          phase: "signing",
          action,
          message: "Confirme a operação na carteira...",
        });

        const contract = await getWriteContract();
        const tx = await txBuilder(contract);

        setTxFeedback({
          phase: "pending",
          action,
          message: "Enviado para a rede. Aguardando confirmação...",
          hash: tx.hash,
        });

        const receipt = await tx.wait();

        setTxFeedback({
          phase: "confirmed",
          action,
          message: "Tudo certo. Registro salvo na blockchain.",
          hash: tx.hash,
          blockNumber: receipt?.blockNumber,
        });

        await Promise.all([refreshBlockchainData(), refreshWalletInfo()]);
        return true;
      } catch (err) {
        setTxFeedback({
          phase: "error",
          action,
          message: parseContractError(err),
        });
        return false;
      }
    },
    [getWriteContract, refreshBlockchainData, refreshWalletInfo]
  );

  const criarCampanha = useCallback(
    (nome: string, meta: number) =>
      executeTx("Criar campanha", (c) => c.criarCampanha(nome.trim(), BigInt(meta))),
    [executeTx]
  );

  const doar = useCallback(
    (idCampanha: number, valor: number, comprovantePix: string) =>
      executeTx("Registrar doação", (c) =>
        c.doar(BigInt(idCampanha), BigInt(valor), comprovantePix.trim().toUpperCase())
      ),
    [executeTx]
  );

  const confirmarDoacao = useCallback(
    (idCampanha: number, indice: number) =>
      executeTx("Confirmar doação", (c) => c.confirmarDoacao(BigInt(idCampanha), BigInt(indice))),
    [executeTx]
  );

  const rejeitarDoacao = useCallback(
    (idCampanha: number, indice: number) =>
      executeTx("Rejeitar doação", (c) => c.rejeitarDoacao(BigInt(idCampanha), BigInt(indice))),
    [executeTx]
  );

  const registrarGasto = useCallback(
    (
      idCampanha: number,
      valor: number,
      descricao: string,
      destinatario: string,
      referenciaComprovante: string
    ) =>
      executeTx("Registrar gasto", (c) =>
        c.registrarGasto(
          BigInt(idCampanha),
          BigInt(valor),
          descricao.trim(),
          destinatario.trim(),
          referenciaComprovante.trim()
        )
      ),
    [executeTx]
  );

  const encerrarCampanha = useCallback(
    (idCampanha: number) =>
      executeTx("Encerrar campanha", (c) => c.encerrarCampanha(BigInt(idCampanha))),
    [executeTx]
  );

  const clearTxFeedback = useCallback(() => {
    setTxFeedback({ phase: "idle", action: "", message: "" });
  }, []);

  // EIP-6963 discovery: prefer real MetaMask over other injected wallets (Phantom, Brave, Coinbase, etc.)
  useEffect(() => {
    const onAnnounce = (event: Event) => {
      const e = event as Eip6963AnnounceEvent;
      if (e.detail?.info?.rdns === "io.metamask" && e.detail.provider) {
        metaMaskProviderRef.current = e.detail.provider;
        setProviderVersion((v) => v + 1);
      }
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
    };
  }, []);

  useEffect(() => {
    refreshWalletInfo();
    refreshBlockchainData();
  }, [refreshWalletInfo, refreshBlockchainData, walletMode, providerVersion]);

  useEffect(() => {
    const ethereum = getMetaMaskProvider();
    if (!ethereum?.on) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? accounts : [];
      if (list.length > 0) {
        setWalletMode("metamask");
        refreshWalletInfo("metamask");
      } else {
        setWalletMode("none");
        setAccount(null);
        setWalletBalanceEth(null);
      }
    };
    const handleChainChanged = () => {
      if (walletMode === "metamask" || walletMode === "none") {
        refreshWalletInfo("metamask");
      }
      refreshBlockchainData();
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [getMetaMaskProvider, refreshWalletInfo, refreshBlockchainData, walletMode, providerVersion]);

  return {
    contractAddress,
    setContractAddress,
    rpcUrl: RPC_URL,
    expectedChainId: HARDHAT_CHAIN_ID,
    walletMode,
    account,
    metaMaskAccounts,
    walletBalanceEth,
    chainId,
    hasMetaMask,
    isOng,
    isCorrectNetwork,
    nodeOnline,
    contractDeployed,
    ongAddress,
    campanhas,
    events,
    loading,
    nodeError,
    txFeedback,
    clearTxFeedback,
    connectWallet,
    selectMetaMaskAccount,
    selectLocalAccount,
    disconnectWallet,
    switchToHardhatNetwork,
    refreshBlockchainData,
    fetchCampaignDetails,
    criarCampanha,
    doar,
    confirmarDoacao,
    rejeitarDoacao,
    registrarGasto,
    encerrarCampanha,
  };
}
