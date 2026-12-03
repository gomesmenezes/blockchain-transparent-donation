import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldAlert, X } from "lucide-react";

interface CreateCampaignModalProps {
  open: boolean;
  isOng: boolean;
  account: string | null;
  onClose: () => void;
  onSubmit: (nome: string, meta: number) => Promise<boolean>;
}

export function CreateCampaignModal({
  open,
  isOng,
  account,
  onClose,
  onSubmit,
}: CreateCampaignModalProps) {
  const [nome, setNome] = useState("");
  const [meta, setMeta] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const metaNum = Number(meta);
    if (!nome.trim() || !Number.isInteger(metaNum) || metaNum <= 0) return;

    setSubmitting(true);
    const ok = await onSubmit(nome, metaNum);
    setSubmitting(false);

    if (ok) {
      setNome("");
      setMeta("");
      onClose();
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0"
            style={{
              backgroundColor: "rgba(17, 20, 24, 0.28)",
              backdropFilter: "blur(6px)",
            }}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-campaign-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-strong relative z-10 w-full max-w-md p-6 sm:p-7"
            style={{ borderRadius: "var(--radius-lg)" }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="create-campaign-title"
                  className="text-xl font-semibold tracking-[-0.02em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  Nova campanha
                </h2>
                <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                  Registra uma nova campanha pública no contrato inteligente.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
                style={{
                  backgroundColor: "var(--bg-pill)",
                  color: "var(--text-secondary)",
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {account && !isOng && (
              <div
                className="mb-4 flex items-start gap-2.5 rounded-2xl p-3.5 text-xs"
                style={{
                  backgroundColor: "var(--amber-soft)",
                  border: "1px solid var(--amber-border)",
                  color: "var(--amber)",
                }}
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  A carteira conectada não é a ONG administradora. Se enviar esta transação, o contrato irá revertê-la com{" "}
                  <strong className="font-semibold">“Apenas a ONG pode executar esta funcao”</strong>.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="campaign-name"
                  className="mb-1.5 block text-sm font-medium"
                  style={{ color: "var(--text-primary)" }}
                >
                  Nome da campanha
                </label>
                <input
                  id="campaign-name"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Cestas básicas"
                  className="liquid-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="campaign-meta"
                  className="mb-1.5 block text-sm font-medium"
                  style={{ color: "var(--text-primary)" }}
                >
                  Meta de arrecadação (R$ inteiros)
                </label>
                <input
                  id="campaign-meta"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={meta}
                  onChange={(e) => setMeta(e.target.value)}
                  placeholder="Ex.: 1000"
                  className="liquid-input tabular-nums w-full px-3.5 py-2.5 text-sm"
                />
                <p className="mt-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                  Os valores no contrato são armazenados em reais inteiros.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full px-4 py-2 text-sm font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Cancelar
                </button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--bg-ink)",
                    color: "var(--text-inverse)",
                  }}
                >
                  {submitting ? "Assinando…" : "Criar campanha"}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
