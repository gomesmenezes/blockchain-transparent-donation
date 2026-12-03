import { motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Lock, Plus } from "lucide-react";
import type { Campanha } from "../types/blockchain";
import { formatBRL, formatTimestamp } from "../lib/format";

interface CampaignCardProps {
  campanha: Campanha;
  index: number;
  onInspect: (campanha: Campanha, initialTab?: "doacoes" | "gastos" | "doar" | "gastar") => void;
}

export function CampaignCard({ campanha, index, onInspect }: CampaignCardProps) {
  const progress =
    campanha.meta > 0
      ? Math.min(100, Math.round((campanha.totalArrecadado / campanha.meta) * 100))
      : 0;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index * 0.05, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onInspect(campanha, "doacoes")}
      className="liquid-card group flex cursor-pointer flex-col justify-between p-6"
      style={{ borderRadius: "var(--radius-lg)" }}
    >
      <div>
        {/* Top row: ID + status pills */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className="font-mono-code text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            Campanha #{campanha.id}
          </span>

          <div className="flex items-center gap-1.5">
            {campanha.metaAtingida && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                  border: "1px solid var(--accent-border)",
                }}
              >
                <CheckCircle2 className="h-3 w-3" />
                Meta atingida
              </span>
            )}
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={
                campanha.aberta
                  ? {
                      backgroundColor: "rgba(255, 255, 255, 0.78)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-hairline)",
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
          </div>
        </div>

        {/* Title */}
        <h3
          className="mb-1.5 text-xl font-semibold leading-snug tracking-[-0.02em]"
          style={{ color: "var(--text-primary)", overflowWrap: "break-word" }}
        >
          {campanha.nome}
        </h3>
        <p className="mb-5 text-xs" style={{ color: "var(--text-muted)" }}>
          Criada em {formatTimestamp(campanha.dataCriacao)}
        </p>

        {/* Liquid progress bar */}
        <div className="mb-5">
          <div className="mb-2 flex items-baseline justify-between text-xs">
            <span style={{ color: "var(--text-secondary)" }}>
              Progresso da meta ({formatBRL(campanha.meta)})
            </span>
            <span
              className="tabular-nums font-semibold"
              style={{ color: campanha.metaAtingida ? "var(--accent)" : "var(--text-primary)" }}
            >
              {progress}%
            </span>
          </div>
          <div
            className="h-2.5 w-full overflow-hidden rounded-full"
            style={{
              backgroundColor: "var(--bg-pill)",
              boxShadow: "inset 0 1px 2px rgba(17, 20, 24, 0.08)",
            }}
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progress / 100 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full origin-left rounded-full"
              style={{
                backgroundColor: campanha.metaAtingida ? "var(--accent)" : "var(--bg-ink)",
              }}
            />
          </div>
        </div>

        {/* Clean 3-column accounting strip */}
        <div
          className="grid grid-cols-3 gap-2 border-t pt-4"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Arrecadado
            </span>
            <span
              className="tabular-nums text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              {formatBRL(campanha.totalArrecadado)}
            </span>
          </div>
          <div>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Gasto
            </span>
            <span
              className="tabular-nums text-sm font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              {formatBRL(campanha.totalGasto)}
            </span>
          </div>
          <div>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              Saldo
            </span>
            <span
              className="tabular-nums text-sm font-semibold"
              style={{ color: "var(--accent)" }}
            >
              {formatBRL(campanha.saldo)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div className="mt-5 flex items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInspect(campanha, "doacoes");
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          <span>Auditar lançamentos</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>

        {campanha.aberta && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(campanha, "doar");
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--text-inverse)",
              transition: "background-color 160ms ease",
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Doar</span>
          </motion.button>
        )}
      </div>
    </motion.article>
  );
}
