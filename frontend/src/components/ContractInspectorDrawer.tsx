import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Radio, ShieldAlert, X } from "lucide-react";
import type { OnChainEvent } from "../types/blockchain";
import { shortenAddress } from "../lib/format";

interface ContractInspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  contractAddress: string;
  ongAddress: string;
  rpcUrl: string;
  expectedChainId: number;
  nodeOnline: boolean;
  contractDeployed: boolean;
  account: string | null;
  isOng: boolean;
  isCorrectNetwork: boolean;
  events: OnChainEvent[];
  onUpdateContractAddress: (address: string) => void;
  onTestUnauthorizedCreate: () => Promise<boolean>;
}

export function ContractInspectorDrawer({
  open,
  onClose,
  contractAddress,
  ongAddress,
  rpcUrl,
  expectedChainId,
  nodeOnline,
  contractDeployed,
  account,
  isOng,
  isCorrectNetwork,
  events,
  onUpdateContractAddress,
  onTestUnauthorizedCreate,
}: ContractInspectorDrawerProps) {
  const [addressInput, setAddressInput] = useState(contractAddress);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function copyText(key: string, text: string) {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  }

  function handleSaveAddress(e: FormEvent) {
    e.preventDefault();
    onUpdateContractAddress(addressInput);
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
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
            aria-label="Detalhes da rede e do contrato"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-glass-strong relative z-10 flex h-full w-full max-w-lg flex-col overflow-hidden"
            style={{
              boxShadow: "var(--shadow-drawer)",
              borderLeft: "1px solid var(--border-default)",
            }}
          >
            <div
              className="flex items-center justify-between border-b px-6 py-5"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div>
                <h2 className="text-lg font-semibold tracking-[-0.02em]">
                  Detalhes da rede
                </h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Hardhat 3 · Ignition · ethers.js v6
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar inspetor"
                className="btn-ghost flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Connection status */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Conexão</h3>
                <div
                  className="space-y-2.5 rounded-xl p-4 text-xs"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span style={{ color: "var(--text-muted)" }}>Rede local</span>
                    <span
                      className="font-medium"
                      style={{ color: nodeOnline ? "var(--accent)" : "var(--danger)" }}
                    >
                      {nodeOnline ? "Conectada (localhost)" : "Fora do ar"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span style={{ color: "var(--text-muted)" }}>Endereço RPC</span>
                    <button
                      type="button"
                      onClick={() => copyText("rpc", rpcUrl)}
                      className="font-mono-code inline-flex cursor-pointer items-center gap-1.5"
                    >
                      <span>{rpcUrl}</span>
                      {copiedKey === "rpc" ? (
                        <Check className="h-3 w-3" style={{ color: "var(--accent)" }} />
                      ) : (
                        <Copy className="h-3 w-3 opacity-60" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span style={{ color: "var(--text-muted)" }}>Chain ID</span>
                    <span className="font-mono-code font-medium">{expectedChainId}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span style={{ color: "var(--text-muted)" }}>Contrato ativo</span>
                    <span
                      className="font-medium"
                      style={{ color: contractDeployed ? "var(--accent)" : "var(--amber)" }}
                    >
                      {contractDeployed ? "Sim" : "Não encontrado"}
                    </span>
                  </div>

                  {ongAddress && (
                    <div className="flex items-center justify-between gap-2">
                      <span style={{ color: "var(--text-muted)" }}>Conta da ONG</span>
                      <button
                        type="button"
                        onClick={() => copyText("ong", ongAddress)}
                        className="font-mono-code inline-flex cursor-pointer items-center gap-1.5"
                        title={ongAddress}
                      >
                        <span>{shortenAddress(ongAddress, 6)}</span>
                        {copiedKey === "ong" ? (
                          <Check className="h-3 w-3" style={{ color: "var(--accent)" }} />
                        ) : (
                          <Copy className="h-3 w-3 opacity-60" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Contract address editor */}
                <form onSubmit={handleSaveAddress} className="space-y-2">
                  <label
                    htmlFor="contract-addr"
                    className="block text-xs font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Endereço do contrato
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="contract-addr"
                      type="text"
                      value={addressInput}
                      onChange={(e) => setAddressInput(e.target.value)}
                      placeholder="0x..."
                      className="field-input font-mono-code flex-1 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="btn-ink cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold"
                    >
                      Aplicar
                    </button>
                  </div>
                </form>

                {/* Optional on-chain security demonstration for academic presentation */}
                {account && !isOng && isCorrectNetwork && contractDeployed && (
                  <div
                    className="rounded-2xl p-4 text-xs"
                    style={{
                      backgroundColor: "var(--amber-soft)",
                      border: "1px solid var(--amber-border)",
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: "var(--amber)" }}
                      />
                      <div className="space-y-2">
                        <p className="font-semibold" style={{ color: "var(--amber)" }}>
                          Testar bloqueio de permissão (somenteONG)
                        </p>
                        <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          Na tela principal, os botões da ONG não aparecem para quem é doador. Clique abaixo para ver o próprio contrato recusar a ação.
                        </p>
                        <button
                          type="button"
                          onClick={onTestUnauthorizedCreate}
                          className="btn-ink cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                        >
                          Tentar criar campanha sem permissão
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* On-chain event log */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Radio className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                    Histórico de registros na rede ({events.length})
                  </h3>
                </div>

                {events.length === 0 ? (
                  <p
                    className="rounded-2xl border border-dashed p-6 text-center text-xs"
                    style={{
                      borderColor: "var(--border-strong)",
                      color: "var(--text-muted)",
                    }}
                  >
                    Nenhum registro por enquanto. Crie uma campanha ou faça uma doação para acompanhar tudo por aqui.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {events.map((ev) => (
                      <li
                        key={ev.id}
                        className="rounded-xl p-3.5"
                        style={{
                          backgroundColor: "var(--bg-surface-subtle)",
                          border: "1px solid var(--border-subtle)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono-code text-[11px] font-medium"
                            style={{ color: "var(--accent)" }}
                          >
                            {ev.type}
                          </span>
                          <span
                            className="font-mono-code text-[11px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Bloco #{ev.blockNumber}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold">{ev.summary}</p>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                          {ev.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
