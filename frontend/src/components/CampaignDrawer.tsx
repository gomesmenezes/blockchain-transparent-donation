import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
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
  onDoar: (id: number, valor: number, comprovantePix: string) => Promise<boolean>;
  onConfirmarDoacao: (id: number, indice: number) => Promise<boolean>;
  onRejeitarDoacao: (id: number, indice: number) => Promise<boolean>;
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
  onConfirmarDoacao,
  onRejeitarDoacao,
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
  const [comprovantePix, setComprovantePix] = useState("");
  const pixValido = /^E[A-Z0-9]{31}$/.test(comprovantePix.trim().toUpperCase());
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
    if (!Number.isInteger(valor) || valor <= 0 || !pixValido) return;

    setBusy(true);
    const ok = await onDoar(campanha.id, valor, comprovantePix);
    setBusy(false);

    if (ok) {
      setValorDoacao("");
      setComprovantePix("");
      const updated = await fetchDetails(campanha.id);
      setDoacoes(updated.doacoes);
      setGastos(updated.gastos);
      setActiveTab("doacoes");
    }
  }

  async function handleValidar(indice: number, confirmar: boolean) {
    if (!campanha) return;
    setBusy(true);
    const ok = confirmar
      ? await onConfirmarDoacao(campanha.id, indice)
      : await onRejeitarDoacao(campanha.id, indice);
    setBusy(false);
    if (ok) {
      const updated = await fetchDetails(campanha.id);
      setDoacoes(updated.doacoes);
      setGastos(updated.gastos);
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
              backgroundColor: "var(--bg-backdrop)",
              backdropFilter: "blur(6px)",
            }}
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Detalhes da campanha ${campanha.nome}`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-glass-strong relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden"
            style={{
              boxShadow: "var(--shadow-drawer)",
              borderLeft: "1px solid var(--border-default)",
            }}
          >
            {/* Header */}
            <div
              className="border-b px-6 py-5"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono-code text-xs font-medium"
                    style={{ color: "var(--text-muted)" }}
                  >
                    #{campanha.id}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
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
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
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
                  className="btn-ghost flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2
                className="text-xl font-semibold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                {campanha.nome}
              </h2>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                Aberta em {formatTimestamp(campanha.dataCriacao)} · Meta{" "}
                {formatBRL(campanha.meta)} ({progress}%)
              </p>

              {/* Financial summary strip */}
              <div
                className="mt-4 grid grid-cols-3 gap-3 rounded-xl p-3.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div>
                  <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Arrecadado
                  </span>
                  <span className="tabular-nums text-base font-semibold">
                    {formatBRL(campanha.totalArrecadado)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Gasto
                  </span>
                  <span
                    className="tabular-nums text-base font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {formatBRL(campanha.totalGasto)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Disponível
                  </span>
                  <span
                    className="tabular-nums text-base font-semibold"
                    style={{ color: "var(--accent)" }}
                  >
                    {formatBRL(campanha.saldo)}
                  </span>
                </div>
              </div>

              {campanha.totalPendente > 0 && (
                <div
                  className="mt-3 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--amber-soft)",
                    border: "1px solid var(--amber-border)",
                    color: "var(--amber)",
                  }}
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    {formatBRL(campanha.totalPendente)} aguardando validação da ONG (ainda fora do saldo)
                  </span>
                </div>
              )}

              {/* Animated Tabs */}
              <div
                className="mt-4 grid gap-1 rounded-xl p-1"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  border: "1px solid var(--border-subtle)",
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
                      className="relative cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium"
                      style={{
                        color: active
                          ? "var(--text-primary)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="drawer-tab-pill"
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
                      Doações registradas ({doacoes.length})
                    </h3>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      listarDoacoes({campanha.id})
                    </span>
                  </div>

                  {loadingDetails ? (
                    <p className="py-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      Carregando...
                    </p>
                  ) : doacoes.length === 0 ? (
                    <div
                      className="rounded-2xl border border-dashed p-8 text-center"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      <p className="text-sm font-medium">Nenhuma doação por enquanto</p>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                        Qualquer pessoa com a carteira conectada pode registrar uma doação enquanto a campanha estiver aberta.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {doacoes.map((d, idx) => (
                        <li
                          key={`${d.doador}-${d.data}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-xl px-4 py-3"
                          style={{
                            backgroundColor: "var(--bg-surface-subtle)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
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
                              <p
                                className="font-mono-code truncate text-[10px]"
                                style={{ color: "var(--text-muted)" }}
                                title={d.comprovantePix}
                              >
                                Pix {d.comprovantePix}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1.5">
                            <span
                              className="tabular-nums text-sm font-semibold"
                              style={{
                                color:
                                  d.status === "confirmada"
                                    ? "var(--accent)"
                                    : "var(--text-muted)",
                                textDecoration: d.status === "rejeitada" ? "line-through" : "none",
                              }}
                            >
                              +{formatBRL(d.valor)}
                            </span>
                            <span
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                              style={
                                d.status === "confirmada"
                                  ? { backgroundColor: "var(--accent-soft)", color: "var(--accent)" }
                                  : d.status === "pendente"
                                    ? { backgroundColor: "var(--amber-soft)", color: "var(--amber)" }
                                    : { backgroundColor: "rgba(239, 68, 68, 0.12)", color: "#f87171" }
                              }
                            >
                              {d.status === "confirmada" ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : d.status === "pendente" ? (
                                <Clock className="h-3 w-3" />
                              ) : (
                                <X className="h-3 w-3" />
                              )}
                              {d.status === "confirmada"
                                ? "Confirmada"
                                : d.status === "pendente"
                                  ? "Pendente"
                                  : "Rejeitada"}
                            </span>
                            {canAdmin && d.status === "pendente" && (
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleValidar(d.indice, true)}
                                  className="btn-primary cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold disabled:opacity-50"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleValidar(d.indice, false)}
                                  className="btn-ghost cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold disabled:opacity-50"
                                >
                                  Rejeitar
                                </button>
                              </div>
                            )}
                          </div>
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
                      Gastos e comprovantes ({gastos.length})
                    </h3>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      listarGastos({campanha.id})
                    </span>
                  </div>

                  {loadingDetails ? (
                    <p className="py-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      Carregando...
                    </p>
                  ) : gastos.length === 0 ? (
                    <div
                      className="rounded-2xl border border-dashed p-8 text-center"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      <p className="text-sm font-medium">Nenhum gasto por enquanto</p>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                        Quando a ONG lançar os gastos com nota fiscal ou comprovante, eles aparecem aqui.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {gastos.map((g, idx) => (
                        <li
                          key={`${g.referenciaComprovante}-${g.data}-${idx}`}
                          className="rounded-xl p-4"
                          style={{
                            backgroundColor: "var(--bg-surface-subtle)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div
                                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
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
                                  Pago para:{" "}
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
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <span
                              className="font-mono-code inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--bg-chip)",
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
                    <h3 className="text-base font-semibold">Registrar doação</h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      Faça o Pix para a ONG e informe aqui o código do comprovante (ID E2E, com 32 caracteres e começando com "E"). A doação fica pendente e só entra no saldo depois que a ONG conferir o Pix no extrato.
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
                        Esta campanha já foi encerrada. O contrato não aceita novas doações e retorna{" "}
                        <strong className="font-semibold">"Campanha encerrada"</strong>.
                      </span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="valor-doacao"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Valor da doação (em R$, sem centavos)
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
                      className="field-input tabular-nums w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="comprovante-pix" className="mb-1.5 block text-sm font-medium">
                      Código do comprovante Pix (ID E2E)
                    </label>
                    <input
                      id="comprovante-pix"
                      type="text"
                      required
                      maxLength={32}
                      value={comprovantePix}
                      onChange={(e) => setComprovantePix(e.target.value)}
                      placeholder="Ex.: E00000000202612031000ABCDEF00001"
                      className="field-input font-mono-code w-full px-3.5 py-2.5 text-xs"
                    />
                    {comprovantePix && !pixValido && (
                      <p className="mt-1 text-[11px]" style={{ color: "var(--amber)" }}>
                        O código precisa ter 32 caracteres (letras e números) e começar com "E".
                      </p>
                    )}
                  </div>

                  {/* Quick amount pills */}
                  <div className="flex flex-wrap gap-2">
                    {[50, 100, 200, 500].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setValorDoacao(String(preset))}
                        className="btn-ghost cursor-pointer rounded-md px-3 py-1 text-xs font-medium"
                      >
                        {formatBRL(preset)}
                      </button>
                    ))}
                  </div>

                  {!account ? (
                    <button
                      type="button"
                      onClick={onConnectWallet}
                      className="btn-ink flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold"
                    >
                      <Wallet className="h-4 w-4" />
                      <span>Conectar carteira para doar</span>
                    </button>
                  ) : !isCorrectNetwork ? (
                    <button
                      type="button"
                      onClick={onSwitchNetwork}
                      className="w-full cursor-pointer rounded-lg py-2.5 text-sm font-semibold"
                      style={{
                        backgroundColor: "var(--amber-soft)",
                        color: "var(--amber)",
                        border: "1px solid var(--amber-border)",
                      }}
                    >
                      Mudar para a rede local (31337)
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={busy || !pixValido}
                      className="btn-primary w-full cursor-pointer rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50"
                    >
                      {busy ? "Aguardando confirmação..." : "Registrar doação (pendente)"}
                    </button>
                  )}
                </form>
              )}

              {activeTab === "gastar" && canAdmin && (
                <form onSubmit={handleRegistrarGasto} className="space-y-4">
                  <div>
                    <h3 className="text-base font-semibold">Lançar gasto</h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      Só a conta da ONG pode lançar gastos. O valor não pode passar do saldo disponível ({formatBRL(campanha.saldo)}). Também dá para lançar gastos depois que a campanha fecha.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="gasto-valor" className="mb-1.5 block text-sm font-medium">
                        Valor (R$, sem centavos)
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
                        className="field-input tabular-nums w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="gasto-nf" className="mb-1.5 block text-sm font-medium">
                        Nota fiscal ou comprovante
                      </label>
                      <input
                        id="gasto-nf"
                        type="text"
                        required
                        value={comprovante}
                        onChange={(e) => setComprovante(e.target.value)}
                        placeholder="Ex.: NF-12345"
                        className="field-input font-mono-code w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gasto-desc" className="mb-1.5 block text-sm font-medium">
                      O que foi pago
                    </label>
                    <input
                      id="gasto-desc"
                      type="text"
                      required
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder="Ex.: Compra de cestas básicas"
                      className="field-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="gasto-dest" className="mb-1.5 block text-sm font-medium">
                      Carteira de quem recebeu
                    </label>
                    <input
                      id="gasto-dest"
                      type="text"
                      required
                      value={destinatario}
                      onChange={(e) => setDestinatario(e.target.value)}
                      placeholder="0x..."
                      className="field-input font-mono-code w-full px-3.5 py-2.5 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-ink w-full cursor-pointer rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50"
                  >
                    {busy ? "Aguardando confirmação..." : "Confirmar gasto"}
                  </button>
                </form>
              )}
            </div>

            {/* Footer: Encerrar campanha (ONG only when open) */}
            {campanha.aberta && canAdmin && (
              <div
                className="flex items-center justify-end gap-3 border-t px-6 py-4"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface-subtle)",
                }}
              >
                {!confirmClose ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClose(true)}
                    className="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold"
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
                      className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleEncerrar}
                      className="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--danger-solid)",
                        color: "#ffffff",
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
