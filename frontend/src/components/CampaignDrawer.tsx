import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Lock,
  Wallet,
  X,
} from "lucide-react";
import type { Campanha, Doacao, Gasto } from "../types/blockchain";
import { formatBRL, formatTimestamp, shortenAddress } from "../lib/format";

export type DrawerTab = "doacoes" | "gastos" | "doar" | "gastar";

interface CampaignDrawerProps {
  campanha: Campanha | null;
  initialTab: DrawerTab;
  isOng: boolean;
  isCorrectNetwork: boolean;
  account: string | null;
  onConnectWallet: () => void;
  onSwitchNetwork: () => void;
  onClose: () => void;
  fetchDetails: (id: number) => Promise<{ doacoes: Doacao[]; gastos: Gasto[] }>;
  onDoar: (id: number, valor: number) => Promise<boolean>;
  onRegistrarGasto: (
    id: number,
    valor: number,
    descricao: string,
    destinatario: string,
    referenciaComprovante: string
  ) => Promise<boolean>;
  onEncerrar: (id: number) => Promise<boolean>;
}

export function CampaignDrawer({
  campanha,
  initialTab,
  isOng,
  isCorrectNetwork,
  account,
  onConnectWallet,
  onSwitchNetwork,
  onClose,
  fetchDetails,
  onDoar,
  onRegistrarGasto,
  onEncerrar,
}: CampaignDrawerProps) {
  const canAdmin = isOng && isCorrectNetwork;

  const visibleTabs = useMemo(() => {
    const tabs: { id: DrawerTab; label: string }[] = [
      { id: "doacoes", label: "Doações" },
      { id: "gastos", label: "Gastos" },
    ];
    if (campanha?.aberta) {
      tabs.push({ id: "doar", label: "Doar" });
    }
    if (canAdmin) {
      tabs.push({ id: "gastar", label: "Registrar gasto" });
    }
    return tabs;
  }, [campanha?.aberta, canAdmin]);

  const [activeTab, setActiveTab] = useState<DrawerTab>(initialTab);
  const [doacoes, setDoacoes] = useState<Doacao[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Donation form
  const [valorDoacao, setValorDoacao] = useState("");
  // Expense form
  const [valorGasto, setValorGasto] = useState("");
  const [descricao, setDescricao] = useState("");
  const [destinatario, setDestinatario] = useState("");
  const [comprovante, setComprovante] = useState("");

  const [busy, setBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  useEffect(() => {
    const allowed = visibleTabs.some((t) => t.id === initialTab);
    setActiveTab(allowed ? initialTab : "doacoes");
    setConfirmClose(false);
  }, [campanha?.id, initialTab, visibleTabs]);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab("doacoes");
    }
  }, [activeTab, visibleTabs]);

  useEffect(() => {
    if (!campanha) return;
    let cancelled = false;
    setLoadingDetails(true);
    fetchDetails(campanha.id)
      .then((res) => {
        if (!cancelled) {
          setDoacoes(res.doacoes);
          setGastos(res.gastos);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetails(false);
      });
    return () => {
      cancelled = true;
    };
  }, [campanha, fetchDetails]);

  async function handleDoar(e: FormEvent) {
    e.preventDefault();
    if (!campanha) return;
    const valor = Number(valorDoacao);
    if (!Number.isInteger(valor) || valor <= 0) return;

    setBusy(true);
    const ok = await onDoar(campanha.id, valor);
    setBusy(false);

    if (ok) {
      setValorDoacao("");
      const updated = await fetchDetails(campanha.id);
      setDoacoes(updated.doacoes);
      setGastos(updated.gastos);
      setActiveTab("doacoes");
    }
  }

  async function handleRegistrarGasto(e: FormEvent) {
    e.preventDefault();
    if (!campanha) return;
    const valor = Number(valorGasto);
    if (
      !Number.isInteger(valor) ||
      valor <= 0 ||
      !descricao.trim() ||
      !destinatario.trim() ||
      !comprovante.trim()
    ) {
      return;
    }

    setBusy(true);
    const ok = await onRegistrarGasto(
      campanha.id,
      valor,
      descricao,
      destinatario,
      comprovante
    );
    setBusy(false);

    if (ok) {
      setValorGasto("");
      setDescricao("");
      setDestinatario("");
      setComprovante("");
      const updated = await fetchDetails(campanha.id);
      setDoacoes(updated.doacoes);
      setGastos(updated.gastos);
      setActiveTab("gastos");
    }
  }

  async function handleEncerrar() {
    if (!campanha) return;
    setBusy(true);
    const ok = await onEncerrar(campanha.id);
    setBusy(false);
    if (ok) setConfirmClose(false);
  }

  const progress =
    campanha && campanha.meta > 0
      ? Math.min(100, Math.round((campanha.totalArrecadado / campanha.meta) * 100))
      : 0;

  return (
    <AnimatePresence>
      {campanha && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0"
            style={{
              backgroundColor: "rgba(17, 20, 24, 0.24)",
              backdropFilter: "blur(6px)",
            }}
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Auditoria da campanha ${campanha.nome}`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-strong relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden"
            style={{
              boxShadow: "var(--shadow-drawer)",
              borderLeft: "1px solid var(--border-glass)",
            }}
          >
            {/* Header */}
            <div
              className="border-b px-6 py-5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono-code text-xs font-medium"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Campanha #{campanha.id}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                    style={
                      campanha.aberta
                        ? {
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                            border: "1px solid var(--accent-border)",
                          }
                        : {
                            backgroundColor: "var(--amber-soft)",
                            color: "var(--amber)",
                            border: "1px solid var(--amber-border)",
                          }
                    }
                  >
                    {!campanha.aberta && <Lock className="h-3 w-3" />}
                    {campanha.aberta ? "Aberta" : "Encerrada"}
                  </span>
                  {campanha.metaAtingida && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent)",
                      }}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Meta atingida
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar painel"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "var(--bg-pill)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2
                className="text-2xl font-semibold tracking-[-0.025em]"
                style={{ color: "var(--text-primary)" }}
              >
                {campanha.nome}
              </h2>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                Aberta em {formatTimestamp(campanha.dataCriacao)} · Meta de{" "}
                {formatBRL(campanha.meta)} ({progress}%)
              </p>

              {/* Financial summary strip */}
              <div
                className="mt-4 grid grid-cols-3 gap-3 rounded-2xl p-3.5"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.65)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                <div>
                  <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
                    Arrecadado
                  </span>
                  <span className="tabular-nums text-base font-semibold">
                    {formatBRL(campanha.totalArrecadado)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
                    Gasto declarado
                  </span>
                  <span
                    className="tabular-nums text-base font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {formatBRL(campanha.totalGasto)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
                    Saldo contábil
                  </span>
                  <span
                    className="tabular-nums text-base font-semibold"
                    style={{ color: "var(--accent)" }}
                  >
                    {formatBRL(campanha.saldo)}
                  </span>
                </div>
              </div>

              {/* Liquid Tabs */}
              <div
                className="mt-4 grid gap-1 rounded-full p-1"
                style={{
                  backgroundColor: "var(--bg-pill)",
                  gridTemplateColumns: `repeat(${visibleTabs.length}, minmax(0, 1fr))`,
                }}
              >
                {visibleTabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className="relative cursor-pointer rounded-full px-2 py-1.5 text-xs font-medium"
                      style={{
                        color: active ? "var(--text-primary)" : "var(--text-secondary)",
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="drawer-tab-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-full"
                          style={{
                            backgroundColor: "#ffffff",
                            boxShadow: "0 1px 3px rgba(17, 20, 24, 0.08)",
                          }}
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {activeTab === "doacoes" && (
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Histórico público de doações ({doacoes.length})
                    </h3>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      listarDoacoes({campanha.id})
                    </span>
                  </div>

                  {loadingDetails ? (
                    <p className="py-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      Consultando blockchain…
                    </p>
                  ) : doacoes.length === 0 ? (
                    <div
                      className="rounded-2xl border border-dashed p-8 text-center"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      <p className="text-sm font-medium">Nenhuma doação registrada ainda</p>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                        Qualquer carteira conectada pode registrar uma doação declarada enquanto a campanha estiver aberta.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {doacoes.map((d, idx) => (
                        <li
                          key={`${d.doador}-${d.data}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
                          style={{
                            backgroundColor: "rgba(255, 255, 255, 0.72)",
                            border: "1px solid var(--border-hairline)",
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                              style={{
                                backgroundColor: "var(--accent-soft)",
                                color: "var(--accent)",
                              }}
                            >
                              <ArrowDownLeft className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p
                                className="font-mono-code truncate text-xs font-medium"
                                title={d.doador}
                              >
                                {shortenAddress(d.doador, 6)}
                              </p>
                              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                                {formatTimestamp(d.data)}
                              </p>
                            </div>
                          </div>
                          <span
                            className="tabular-nums shrink-0 text-sm font-semibold"
                            style={{ color: "var(--accent)" }}
                          >
                            +{formatBRL(d.valor)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "gastos" && (
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Prestação de contas ({gastos.length})
                    </h3>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      listarGastos({campanha.id})
                    </span>
                  </div>

                  {loadingDetails ? (
                    <p className="py-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      Consultando blockchain…
                    </p>
                  ) : gastos.length === 0 ? (
                    <div
                      className="rounded-2xl border border-dashed p-8 text-center"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      <p className="text-sm font-medium">Nenhum gasto registrado</p>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                        Quando a ONG registrar despesas com nota fiscal ou comprovante, elas aparecerão aqui para auditoria.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {gastos.map((g, idx) => (
                        <li
                          key={`${g.referenciaComprovante}-${g.data}-${idx}`}
                          className="rounded-2xl p-4"
                          style={{
                            backgroundColor: "rgba(255, 255, 255, 0.72)",
                            border: "1px solid var(--border-hairline)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div
                                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                                style={{
                                  backgroundColor: "var(--bg-pill)",
                                  color: "var(--text-primary)",
                                }}
                              >
                                <ArrowUpRight className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold leading-snug">
                                  {g.descricao}
                                </p>
                                <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                                  Destinatário:{" "}
                                  <span className="font-mono-code" title={g.destinatario}>
                                    {shortenAddress(g.destinatario, 6)}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <span className="tabular-nums shrink-0 text-sm font-semibold">
                              −{formatBRL(g.valor)}
                            </span>
                          </div>

                          <div
                            className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs"
                            style={{ borderColor: "var(--border-hairline)" }}
                          >
                            <span
                              className="font-mono-code inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--bg-pill)",
                                color: "var(--text-primary)",
                              }}
                            >
                              <FileText className="h-3 w-3" />
                              {g.referenciaComprovante}
                            </span>
                            <span style={{ color: "var(--text-muted)" }}>
                              {formatTimestamp(g.data)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "doar" && (
                <form onSubmit={handleDoar} className="space-y-4">
                  <div>
                    <h3 className="text-base font-semibold">Registrar doação declarada</h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      O pagamento (como Pix) ocorre fora do contrato. Esta transação registra de forma imutável a sua carteira, o valor em reais inteiros e a data na blockchain.
                    </p>
                  </div>

                  {!campanha.aberta && (
                    <div
                      className="flex items-start gap-2.5 rounded-2xl p-3.5 text-xs"
                      style={{
                        backgroundColor: "var(--amber-soft)",
                        border: "1px solid var(--amber-border)",
                        color: "var(--amber)",
                      }}
                    >
                      <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        Esta campanha está encerrada. O contrato bloqueia novas doações com{" "}
                        <strong className="font-semibold">“Campanha encerrada”</strong>.
                      </span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="valor-doacao"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Valor da doação (R$ inteiros)
                    </label>
                    <input
                      id="valor-doacao"
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={valorDoacao}
                      onChange={(e) => setValorDoacao(e.target.value)}
                      placeholder="Ex.: 250"
                      className="liquid-input tabular-nums w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {/* Quick amount pills */}
                  <div className="flex flex-wrap gap-2">
                    {[50, 100, 200, 500].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setValorDoacao(String(preset))}
                        className="cursor-pointer rounded-full px-3 py-1 text-xs font-medium"
                        style={{
                          backgroundColor: "var(--bg-pill)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {formatBRL(preset)}
                      </button>
                    ))}
                  </div>

                  {!account ? (
                    <button
                      type="button"
                      onClick={onConnectWallet}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold"
                      style={{
                        backgroundColor: "var(--bg-ink)",
                        color: "var(--text-inverse)",
                      }}
                    >
                      <Wallet className="h-4 w-4" />
                      <span>Conectar MetaMask para doar</span>
                    </button>
                  ) : !isCorrectNetwork ? (
                    <button
                      type="button"
                      onClick={onSwitchNetwork}
                      className="w-full cursor-pointer rounded-full py-2.5 text-sm font-semibold"
                      style={{
                        backgroundColor: "var(--amber-soft)",
                        color: "var(--amber)",
                        border: "1px solid var(--amber-border)",
                      }}
                    >
                      Trocar para rede Hardhat Local (31337)
                    </button>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={busy}
                      className="w-full cursor-pointer rounded-full py-2.5 text-sm font-semibold disabled:opacity-50"
                      style={{
                        backgroundColor: "var(--accent)",
                        color: "var(--text-inverse)",
                      }}
                    >
                      {busy ? "Confirmando no MetaMask…" : "Assinar e registrar doação"}
                    </motion.button>
                  )}
                </form>
              )}

              {activeTab === "gastar" && canAdmin && (
                <form onSubmit={handleRegistrarGasto} className="space-y-4">
                  <div>
                    <h3 className="text-base font-semibold">Registrar gasto da campanha</h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      Exclusivo da carteira ONG. O valor não pode exceder o saldo contábil disponível ({formatBRL(campanha.saldo)}). Gastos também podem ser lançados após o encerramento da campanha.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="gasto-valor" className="mb-1.5 block text-sm font-medium">
                        Valor (R$ inteiros)
                      </label>
                      <input
                        id="gasto-valor"
                        type="number"
                        min={1}
                        step={1}
                        required
                        value={valorGasto}
                        onChange={(e) => setValorGasto(e.target.value)}
                        placeholder={`Máx. ${campanha.saldo}`}
                        className="liquid-input tabular-nums w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="gasto-nf" className="mb-1.5 block text-sm font-medium">
                        Comprovante / NF
                      </label>
                      <input
                        id="gasto-nf"
                        type="text"
                        required
                        value={comprovante}
                        onChange={(e) => setComprovante(e.target.value)}
                        placeholder="Ex.: NF-12345"
                        className="liquid-input font-mono-code w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gasto-desc" className="mb-1.5 block text-sm font-medium">
                      Descrição da despesa
                    </label>
                    <input
                      id="gasto-desc"
                      type="text"
                      required
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder="Ex.: Compra de cestas básicas"
                      className="liquid-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="gasto-dest" className="mb-1.5 block text-sm font-medium">
                      Endereço do fornecedor / destinatário
                    </label>
                    <input
                      id="gasto-dest"
                      type="text"
                      required
                      value={destinatario}
                      onChange={(e) => setDestinatario(e.target.value)}
                      placeholder="0x..."
                      className="liquid-input font-mono-code w-full px-3.5 py-2.5 text-xs"
                    />
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={busy}
                    className="w-full cursor-pointer rounded-full py-2.5 text-sm font-semibold disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--bg-ink)",
                      color: "var(--text-inverse)",
                    }}
                  >
                    {busy ? "Confirmando no MetaMask…" : "Assinar e registrar gasto"}
                  </motion.button>
                </form>
              )}
            </div>

            {/* Footer: Encerrar campanha (ONG only when open) */}
            {campanha.aberta && canAdmin && (
              <div
                className="flex items-center justify-between gap-3 border-t px-6 py-4"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "rgba(255, 255, 255, 0.55)",
                }}
              >
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Controle administrativo da ONG
                </span>

                {!confirmClose ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClose(true)}
                    className="cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--amber-soft)",
                      color: "var(--amber)",
                      border: "1px solid var(--amber-border)",
                    }}
                  >
                    Encerrar campanha
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClose(false)}
                      className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleEncerrar}
                      className="cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--danger)",
                        color: "var(--text-inverse)",
                      }}
                    >
                      Confirmar encerramento
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
