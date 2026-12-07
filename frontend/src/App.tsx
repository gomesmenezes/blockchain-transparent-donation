import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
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
  { id: "abertas", label: "Abertas" },
  { id: "meta", label: "Meta atingida" },
  { id: "encerradas", label: "Encerradas" },
  { id: "todas", label: "Todas" },
];

export default function App() {
  const bc = useDoacoesContract();
  const campaignsRef = useRef<HTMLElement>(null);

  // Smart default (RCD): prioritize open campaigns ready for donation
  const [filter, setFilter] = useState<FilterMode>("abertas");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawerInitialTab, setDrawerInitialTab] =
    useState<DrawerTab>("doacoes");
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
    let encerradas = 0;
    let metasAtingidas = 0;
    let totalDoacoes = 0;
    let totalComprovantes = 0;

    for (const c of bc.campanhas) {
      arrecadado += c.totalArrecadado;
      gasto += c.totalGasto;
      saldo += c.saldo;
      if (c.aberta) abertas++;
      else encerradas++;
      if (c.metaAtingida) metasAtingidas++;
      totalDoacoes += c.doacoesCount;
      totalComprovantes += c.gastosCount;
    }

    const taxaExecucao =
      arrecadado > 0 ? Math.round((gasto / arrecadado) * 100) : 0;

    return {
      arrecadado,
      gasto,
      saldo,
      abertas,
      encerradas,
      metasAtingidas,
      totalDoacoes,
      totalComprovantes,
      taxaExecucao,
      total: bc.campanhas.length,
    };
  }, [bc.campanhas]);

  // Von Restorff + Loss Aversion: highlight the open campaign closest to hitting its goal
  const featuredId = useMemo(() => {
    const openCandidates = bc.campanhas.filter(
      (c) => c.aberta && !c.metaAtingida && c.meta > 0
    );
    if (openCandidates.length === 0) return null;
    openCandidates.sort(
      (a, b) => b.totalArrecadado / b.meta - a.totalArrecadado / a.meta
    );
    return openCandidates[0].id;
  }, [bc.campanhas]);

  const filterCounts: Record<FilterMode, number> = {
    abertas: metrics.abertas,
    meta: metrics.metasAtingidas,
    encerradas: metrics.encerradas,
    todas: metrics.total,
  };

  const filteredCampanhas = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = bc.campanhas.filter((c) => {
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

    if (featuredId !== null) {
      return [...list].sort((a, b) =>
        a.id === featuredId ? -1 : b.id === featuredId ? 1 : 0
      );
    }
    return list;
  }, [bc.campanhas, featuredId, filter, search]);

  function handleExploreCampaigns() {
    setFilter("abertas");
    campaignsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleInspect(
    campanha: Campanha,
    initialTab: DrawerTab = "doacoes"
  ) {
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
        auditRecordsCount={bc.events.length}
        onConnectWallet={bc.connectWallet}
        onSelectMetaMaskAccount={bc.selectMetaMaskAccount}
        onSelectLocalAccount={bc.selectLocalAccount}
        onDisconnectWallet={bc.disconnectWallet}
        onSwitchNetwork={bc.switchToHardhatNetwork}
        onOpenInspector={() => setInspectorOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        {/* Hero (RCD: ICP = Doador, 5-second test, pain-led, value-first CTA + click trigger) */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="mb-4 inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors hover:bg-white/10"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent-bright)",
                border: "1px solid var(--accent-border)",
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {metrics.totalDoacoes > 0 || metrics.totalComprovantes > 0
                  ? `100% auditável na blockchain · ${metrics.totalDoacoes} ${
                      metrics.totalDoacoes === 1 ? "doação" : "doações"
                    } e ${metrics.totalComprovantes} ${
                      metrics.totalComprovantes === 1
                        ? "comprovante público"
                        : "comprovantes públicos"
                    }`
                  : "100% auditável em contrato público imutável"}
              </span>
            </button>

            <h1
              className="text-3xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl"
              style={{
                color: "var(--text-primary)",
                overflowWrap: "break-word",
              }}
            >
              Doe sem medo. Audite cada centavo na blockchain.
            </h1>
            <p
              className="mt-3.5 max-w-xl text-base leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Confira quanto entrou, onde foi gasto e os comprovantes reais de cada campanha — antes mesmo de conectar sua carteira.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            {bc.isOng && bc.isCorrectNetwork ? (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setCreateOpen(true)}
                disabled={!bc.contractDeployed}
                className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                <span>Nova campanha</span>
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleExploreCampaigns}
                className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <span>Escolher onde doar</span>
                <ArrowDown className="h-4 w-4" />
              </motion.button>
            )}

            {/* Click trigger: objection-breaking microcopy */}
            <p
              className="text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              {bc.isOng && bc.isCorrectNetwork
                ? "Publicação imediata e verificável no contrato da ONG"
                : "Auditoria pública gratuita · Sem carteira para conferir comprovantes"}
            </p>
          </div>
        </motion.section>

        {/* Obsidian Glass KPI Ledger Strip (F-pattern + contextualized numbers) */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="obsidian-glass mb-8 grid grid-cols-2 divide-y rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          style={{ borderColor: "var(--border-default)" }}
        >
          <div
            className="p-5 sm:p-6"
            style={{
              background:
                "linear-gradient(180deg, rgba(16, 185, 129, 0.07) 0%, transparent 100%)",
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="font-mono-code text-[11px] uppercase tracking-wider"
                style={{ color: "var(--accent-bright)" }}
              >
                Arrecadado auditado
              </span>
              <ArrowDownLeft
                className="h-3.5 w-3.5"
                style={{ color: "var(--accent-bright)" }}
              />
            </div>
            <span className="tabular-nums mt-2 block text-2xl font-semibold tracking-[-0.025em]">
              {formatBRL(metrics.arrecadado)}
            </span>
            <span
              className="tabular-nums mt-1 block text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              em {metrics.totalDoacoes}{" "}
              {metrics.totalDoacoes === 1
                ? "doação verificada"
                : "doações verificadas"}
            </span>
          </div>

          <div
            className="p-5 sm:p-6"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <span
                className="font-mono-code text-[11px] uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Aplicado com prova
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
            <span
              className="tabular-nums mt-2 block text-2xl font-semibold tracking-[-0.025em]"
              style={{ color: "var(--text-secondary)" }}
            >
              {formatBRL(metrics.gasto)}
            </span>
            <span
              className="tabular-nums mt-1 block text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              {metrics.taxaExecucao}% em {metrics.totalComprovantes}{" "}
              {metrics.totalComprovantes === 1 ? "comprovante" : "comprovantes"}
            </span>
          </div>

          <div
            className="relative overflow-hidden p-5 sm:p-6"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <span
                className="font-mono-code text-[11px] uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Em caixa
              </span>
              <Landmark
                className="h-3.5 w-3.5"
                style={{ color: "var(--accent-bright)" }}
              />
            </div>
            <span
              className="tabular-nums mt-2 block text-2xl font-semibold tracking-[-0.025em]"
              style={{ color: "var(--accent-bright)" }}
            >
              {formatBRL(metrics.saldo)}
            </span>
            <span
              className="mt-1 block text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              reservado para execução
            </span>
          </div>

          <div
            className="p-5 sm:p-6"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <span
                className="font-mono-code text-[11px] uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Campanhas abertas
              </span>
              <Activity
                className="h-3.5 w-3.5"
                style={{ color: "var(--amber)" }}
              />
            </div>
            <span className="tabular-nums mt-2 block text-2xl font-semibold tracking-[-0.025em]">
              {metrics.abertas}
              <span
                className="text-base font-normal"
                style={{ color: "var(--text-muted)" }}
              >
                {" "}
                / {metrics.total}
              </span>
            </span>
            <span
              className="tabular-nums mt-1 block text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              {metrics.metasAtingidas}{" "}
              {metrics.metasAtingidas === 1
                ? "já bateu a meta"
                : "já bateram a meta"}
            </span>
          </div>
        </motion.section>

        {/* Node offline / undeployed guidance */}
        {bc.nodeError && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="obsidian-glass mb-8 rounded-2xl p-5"
            style={{ borderColor: "var(--amber-border)" }}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <div
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--amber-soft)",
                    color: "var(--amber)",
                  }}
                >
                  <Terminal className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Rede local fora do ar
                  </h2>
                  <p
                    className="mt-1 text-sm"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {bc.nodeError}
                  </p>
                  <div className="font-mono-code mt-3 flex flex-wrap gap-2 text-xs">
                    <code
                      className="rounded-lg px-2.5 py-1"
                      style={{
                        backgroundColor: "var(--bg-chip)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      npm run node
                    </code>
                    <code
                      className="rounded-lg px-2.5 py-1"
                      style={{
                        backgroundColor: "var(--bg-chip)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      npm run deploy:local
                    </code>
                  </div>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={bc.refreshBlockchainData}
                className="btn-ink inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Tentar novamente</span>
              </motion.button>
            </div>
          </motion.section>
        )}

        {/* Filter & Search Bar */}
        <motion.section
          ref={campaignsRef}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex scroll-mt-24 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="obsidian-glass inline-flex w-fit flex-wrap items-center gap-1 rounded-xl p-1">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className="relative cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    color: active
                      ? "var(--text-primary)"
                      : "var(--text-secondary)",
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="filter-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{item.label}</span>
                    {metrics.total > 0 && (
                      <span
                        className="tabular-nums text-[10px]"
                        style={{
                          color: active
                            ? "var(--accent-bright)"
                            : "var(--text-muted)",
                        }}
                      >
                        {filterCounts[item.id]}
                      </span>
                    )}
                  </span>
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
                placeholder="Buscar campanha ou número"
                className="field-input w-full py-2 pr-3.5 pl-9 text-sm"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={bc.refreshBlockchainData}
              aria-label="Atualizar dados da blockchain"
              className="btn-ghost flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
            >
              <RefreshCw
                className={`h-4 w-4 ${bc.loading ? "animate-spin" : ""}`}
              />
            </motion.button>
          </div>
        </motion.section>

        {/* Campaigns Grid */}
        {bc.loading && bc.campanhas.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="obsidian-glass h-64 animate-pulse rounded-2xl p-6"
              />
            ))}
          </div>
        ) : filteredCampanhas.length === 0 && !bc.nodeError ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="obsidian-glass flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center"
          >
            <p className="text-base font-semibold">
              {bc.campanhas.length === 0
                ? "Ainda não há campanhas por aqui"
                : "Nenhuma campanha encontrada com esse filtro"}
            </p>
            <p
              className="mt-1.5 max-w-md text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              {bc.campanhas.length === 0
                ? "Entre com a carteira da ONG para criar a primeira campanha, ou rode npm run seed:local para carregar exemplos."
                : "Limpe a busca ou mude o filtro para ver todas."}
            </p>
            {bc.campanhas.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("todas");
                }}
                className="btn-ghost mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <span>Ver todas as campanhas ({metrics.total})</span>
              </motion.button>
            )}
            {bc.campanhas.length === 0 && bc.isOng && bc.isCorrectNetwork && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setCreateOpen(true)}
                className="btn-primary mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>Criar primeira campanha</span>
              </motion.button>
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
                  featured={campanha.id === featuredId}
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
        onConfirmarDoacao={bc.confirmarDoacao}
        onRejeitarDoacao={bc.rejeitarDoacao}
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
        onTestUnauthorizedCreate={() =>
          bc.criarCampanha("Teste sem permissao", 100)
        }
      />

      <TxToast feedback={bc.txFeedback} onDismiss={bc.clearTxFeedback} />
    </div>
  );
}
