import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  RefreshCw,
  Search,
  Terminal,
  Wallet,
} from "lucide-react";
import { useDoacoesContract } from "./hooks/useDoacoesContract";
import { Header } from "./components/Header";
import { CampaignCard } from "./components/CampaignCard";
import { CampaignDrawer, type DrawerTab } from "./components/CampaignDrawer";
import { CreateCampaignModal } from "./components/CreateCampaignModal";
import { ContractInspectorDrawer } from "./components/ContractInspectorDrawer";
import { TxToast } from "./components/TxToast";
import { formatBRL } from "./lib/format";
import type { Campanha, FilterMode } from "./types/blockchain";

const FILTERS: { id: FilterMode; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "abertas", label: "Abertas" },
  { id: "encerradas", label: "Encerradas" },
  { id: "meta", label: "Meta atingida" },
];

export default function App() {
  const bc = useDoacoesContract();

  const [filter, setFilter] = useState<FilterMode>("todas");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawerInitialTab, setDrawerInitialTab] = useState<DrawerTab>("doacoes");
  const [createOpen, setCreateOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const selectedCampanha = useMemo(
    () => bc.campanhas.find((c) => c.id === selectedId) ?? null,
    [bc.campanhas, selectedId]
  );

  const metrics = useMemo(() => {
    let arrecadado = 0;
    let gasto = 0;
    let saldo = 0;
    let abertas = 0;

    for (const c of bc.campanhas) {
      arrecadado += c.totalArrecadado;
      gasto += c.totalGasto;
      saldo += c.saldo;
      if (c.aberta) abertas++;
    }

    return {
      arrecadado,
      gasto,
      saldo,
      abertas,
      total: bc.campanhas.length,
    };
  }, [bc.campanhas]);

  const filteredCampanhas = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bc.campanhas.filter((c) => {
      if (filter === "abertas" && !c.aberta) return false;
      if (filter === "encerradas" && c.aberta) return false;
      if (filter === "meta" && !c.metaAtingida) return false;
      if (query) {
        const matchName = c.nome.toLowerCase().includes(query);
        const matchId = String(c.id) === query || `#${c.id}` === query;
        if (!matchName && !matchId) return false;
      }
      return true;
    });
  }, [bc.campanhas, filter, search]);

  function handleInspect(campanha: Campanha, initialTab: DrawerTab = "doacoes") {
    setDrawerInitialTab(initialTab);
    setSelectedId(campanha.id);
  }

  return (
    <div className="min-h-screen pb-24">
      <Header
        account={bc.account}
        metaMaskAccounts={bc.metaMaskAccounts}
        ongAddress={bc.ongAddress}
        walletMode={bc.walletMode}
        walletBalanceEth={bc.walletBalanceEth}
        hasMetaMask={bc.hasMetaMask}
        isOng={bc.isOng}
        isCorrectNetwork={bc.isCorrectNetwork}
        nodeOnline={bc.nodeOnline}
        contractDeployed={bc.contractDeployed}
        contractAddress={bc.contractAddress}
        onConnectWallet={bc.connectWallet}
        onSelectMetaMaskAccount={bc.selectMetaMaskAccount}
        onSelectLocalAccount={bc.selectLocalAccount}
        onDisconnectWallet={bc.disconnectWallet}
        onSwitchNetwork={bc.switchToHardhatNetwork}
        onOpenInspector={() => setInspectorOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        {/* Essentialist Hero */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <h1
              className="text-3xl font-semibold leading-[1.12] tracking-[-0.03em] sm:text-5xl"
              style={{ color: "var(--text-primary)", overflowWrap: "break-word" }}
            >
              Cada doação e cada gasto, auditáveis na blockchain.
            </h1>
            <p
              className="mt-3 max-w-xl text-base leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Consulte campanhas sem precisar de carteira. Conecte o MetaMask para declarar doações ou prestar contas como ONG.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!bc.account ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={bc.connectWallet}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--bg-ink)",
                  color: "var(--text-inverse)",
                }}
              >
                <Wallet className="h-4 w-4" />
                <span>Conectar MetaMask</span>
              </motion.button>
            ) : bc.isOng && bc.isCorrectNetwork ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setCreateOpen(true)}
                disabled={!bc.contractDeployed}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  backgroundColor: "var(--bg-ink)",
                  color: "var(--text-inverse)",
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Nova campanha</span>
              </motion.button>
            ) : (
              <div
                className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                <span>Perfil Doador / Auditor · selecione uma campanha aberta para doar</span>
              </div>
            )}
          </div>
        </motion.section>

        {/* Minimalist Liquid KPI Strip */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass mb-8 grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          style={{
            borderRadius: "var(--radius-lg)",
            borderColor: "var(--border-glass)",
          }}
        >
          <div className="p-5 sm:p-6">
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Total arrecadado
            </span>
            <span className="tabular-nums mt-1.5 block text-2xl font-semibold tracking-[-0.02em]">
              {formatBRL(metrics.arrecadado)}
            </span>
          </div>

          <div className="p-5 sm:p-6" style={{ borderColor: "var(--border-hairline)" }}>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Total aplicado
            </span>
            <span
              className="tabular-nums mt-1.5 block text-2xl font-semibold tracking-[-0.02em]"
              style={{ color: "var(--text-secondary)" }}
            >
              {formatBRL(metrics.gasto)}
            </span>
          </div>

          <div className="p-5 sm:p-6" style={{ borderColor: "var(--border-hairline)" }}>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Saldo contábil
            </span>
            <span
              className="tabular-nums mt-1.5 block text-2xl font-semibold tracking-[-0.02em]"
              style={{ color: "var(--accent)" }}
            >
              {formatBRL(metrics.saldo)}
            </span>
          </div>

          <div className="p-5 sm:p-6" style={{ borderColor: "var(--border-hairline)" }}>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Campanhas ativas
            </span>
            <span className="tabular-nums mt-1.5 block text-2xl font-semibold tracking-[-0.02em]">
              {metrics.abertas}
              <span className="text-base font-normal" style={{ color: "var(--text-muted)" }}>
                {" "}
                / {metrics.total}
              </span>
            </span>
          </div>
        </motion.section>

        {/* Node offline / undeployed guidance */}
        {bc.nodeError && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="liquid-glass mb-8 p-6"
            style={{
              borderRadius: "var(--radius-lg)",
              borderColor: "var(--amber-border)",
            }}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <div
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "var(--amber-soft)",
                    color: "var(--amber)",
                  }}
                >
                  <Terminal className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Conexão com o nó local Hardhat</h2>
                  <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                    {bc.nodeError}
                  </p>
                  <div className="font-mono-code mt-3 flex flex-wrap gap-2 text-xs">
                    <code
                      className="rounded-lg px-2.5 py-1"
                      style={{ backgroundColor: "var(--bg-pill)" }}
                    >
                      npm run node
                    </code>
                    <code
                      className="rounded-lg px-2.5 py-1"
                      style={{ backgroundColor: "var(--bg-pill)" }}
                    >
                      npm run deploy:local
                    </code>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={bc.refreshBlockchainData}
                className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--bg-ink)",
                  color: "var(--text-inverse)",
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Tentar novamente</span>
              </button>
            </div>
          </motion.section>
        )}

        {/* Filter & Search Bar */}
        <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="liquid-glass inline-flex w-fit flex-wrap items-center gap-1 p-1"
            style={{ borderRadius: "var(--radius-pill)" }}
          >
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className="relative cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium"
                  style={{
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full"
                      style={{
                        backgroundColor: "#ffffff",
                        boxShadow: "0 1px 3px rgba(17, 20, 24, 0.08)",
                      }}
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar campanha ou #ID"
                className="liquid-input w-full py-2 pr-3.5 pl-9 text-sm"
                style={{ borderRadius: "var(--radius-pill)" }}
              />
            </div>

            <button
              type="button"
              onClick={bc.refreshBlockchainData}
              aria-label="Atualizar dados da blockchain"
              className="liquid-glass flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full"
              style={{ color: "var(--text-secondary)" }}
            >
              <RefreshCw className={`h-4 w-4 ${bc.loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </section>

        {/* Campaigns Grid */}
        {bc.loading && bc.campanhas.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="liquid-glass h-64 animate-pulse p-6"
                style={{ borderRadius: "var(--radius-lg)" }}
              />
            ))}
          </div>
        ) : filteredCampanhas.length === 0 && !bc.nodeError ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="liquid-glass flex flex-col items-center justify-center px-6 py-16 text-center"
            style={{ borderRadius: "var(--radius-lg)" }}
          >
            <p className="text-base font-semibold">
              {bc.campanhas.length === 0
                ? "Nenhuma campanha registrada neste contrato"
                : "Nenhuma campanha corresponde ao filtro atual"}
            </p>
            <p className="mt-1.5 max-w-md text-sm" style={{ color: "var(--text-secondary)" }}>
              {bc.campanhas.length === 0
                ? "Conecte a carteira da ONG no MetaMask e crie a primeira campanha, ou execute `npm run seed:local` para popular dados de demonstração."
                : "Limpe a busca ou alterne o filtro para visualizar todas as campanhas."}
            </p>
            {bc.campanhas.length === 0 && bc.isOng && bc.isCorrectNetwork && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--bg-ink)",
                  color: "var(--text-inverse)",
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Criar primeira campanha</span>
              </button>
            )}
          </motion.div>
        ) : (
          <motion.section
            layout
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredCampanhas.map((campanha, idx) => (
                <CampaignCard
                  key={campanha.id}
                  campanha={campanha}
                  index={idx}
                  onInspect={handleInspect}
                />
              ))}
            </AnimatePresence>
          </motion.section>
        )}
      </main>

      {/* Drawers & Modals */}
      <CampaignDrawer
        campanha={selectedCampanha}
        initialTab={drawerInitialTab}
        isOng={bc.isOng}
        isCorrectNetwork={bc.isCorrectNetwork}
        account={bc.account}
        onConnectWallet={bc.connectWallet}
        onSwitchNetwork={bc.switchToHardhatNetwork}
        onClose={() => setSelectedId(null)}
        fetchDetails={bc.fetchCampaignDetails}
        onDoar={bc.doar}
        onRegistrarGasto={bc.registrarGasto}
        onEncerrar={bc.encerrarCampanha}
      />

      <CreateCampaignModal
        open={createOpen}
        isOng={bc.isOng}
        account={bc.account}
        onClose={() => setCreateOpen(false)}
        onSubmit={bc.criarCampanha}
      />

      <ContractInspectorDrawer
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        contractAddress={bc.contractAddress}
        ongAddress={bc.ongAddress}
        rpcUrl={bc.rpcUrl}
        expectedChainId={bc.expectedChainId}
        nodeOnline={bc.nodeOnline}
        contractDeployed={bc.contractDeployed}
        account={bc.account}
        isOng={bc.isOng}
        isCorrectNetwork={bc.isCorrectNetwork}
        events={bc.events}
        onUpdateContractAddress={bc.setContractAddress}
        onTestUnauthorizedCreate={() => bc.criarCampanha("Teste sem permissao", 100)}
      />

      <TxToast feedback={bc.txFeedback} onDismiss={bc.clearTxFeedback} />
    </div>
  );
}
