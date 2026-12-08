import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  Flame,
  HeartHandshake,
  Lock,
  Plus,
} from "lucide-react";
import type { Campanha } from "../types/blockchain";
import { formatBRL, formatTimestamp } from "../lib/format";

interface CampaignCardProps {
  campanha: Campanha;
  index: number;
  featured?: boolean;
  onInspect: (
    campanha: Campanha,
    initialTab?: "doacoes" | "gastos" | "doar" | "gastar"
  ) => void;
}

export function CampaignCard({
  campanha,
  index,
  featured = false,
  onInspect,
}: CampaignCardProps) {
  const progress =
    campanha.meta > 0
      ? Math.min(100, Math.round((campanha.totalArrecadado / campanha.meta) * 100))
      : 0;
  const remaining = Math.max(0, campanha.meta - campanha.totalArrecadado);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        duration: 0.38,
        delay: Math.min(index * 0.05, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onInspect(campanha, "doacoes")}
      className="campaign-card group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-6"
      style={
        featured
          ? {
              borderColor: "var(--accent-border)",
              boxShadow:
                "0 0 0 1px rgba(16, 185, 129, 0.24), 0 22px 46px -16px rgba(16, 185, 129, 0.22)",
            }
          : undefined
      }
    >
      {/* Top emerald highlight for featured or goal-reached campaigns */}
      {(featured || campanha.metaAtingida) && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.9) 50%, transparent 100%)",
          }}
          aria-hidden="true"
        />
      )}

      <div>
        {/* Top row: ID + status badges */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className="font-mono-code text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            Campanha #{campanha.id}
          </span>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {featured && remaining > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent-bright)",
                  border: "1px solid var(--accent-border)",
                }}
              >
                <Flame className="h-3 w-3" />
                Faltam {formatBRL(remaining)}
              </span>
            )}
            {campanha.metaAtingida && (
              <span
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent-bright)",
                  border: "1px solid var(--accent-border)",
                }}
              >
                <CheckCircle2 className="h-3 w-3" />
                Meta atingida
              </span>
            )}
            <span
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium"
              style={
                campanha.aberta
                  ? {
                      backgroundColor: "var(--bg-chip)",
                      color: "var(--text-secondary)",
                      border: "1px solid var(--border-subtle)",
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
        <p className="mb-3 text-xs" style={{ color: "var(--text-muted)" }}>
          Criada em {formatTimestamp(campanha.dataCriacao)}
        </p>

        {/* Verifiable on-chain proof strip (precise numbers) */}
        <div
          className="mb-4 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs"
          style={{ color: "var(--text-secondary)" }}
        >
          <span className="inline-flex items-center gap-1.5">
            <HeartHandshake
              className="h-3.5 w-3.5"
              style={{ color: "var(--accent-bright)" }}
            />
            <span className="tabular-nums font-medium">
              {campanha.doacoesCount}{" "}
              {campanha.doacoesCount === 1 ? "doação" : "doações"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileCheck2
              className="h-3.5 w-3.5"
              style={{ color: "var(--text-muted)" }}
            />
            <span className="tabular-nums font-medium">
              {campanha.gastosCount}{" "}
              {campanha.gastosCount === 1 ? "comprovante" : "comprovantes"}
            </span>
          </span>
          {campanha.totalPendente > 0 && (
            <span
              className="tabular-nums inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium"
              style={{ backgroundColor: "var(--amber-soft)", color: "var(--amber)" }}
            >
              {formatBRL(campanha.totalPendente)} pendente
            </span>
          )}
        </div>

        {/* Animated emerald progress bar */}
        <div className="mb-5">
          <div className="mb-2 flex items-baseline justify-between text-xs">
            <span style={{ color: "var(--text-secondary)" }}>
              Meta ({formatBRL(campanha.meta)})
            </span>
            <span
              className="tabular-nums font-mono-code font-semibold"
              style={{
                color: campanha.metaAtingida
                  ? "var(--accent-bright)"
                  : "var(--text-primary)",
              }}
            >
              {progress}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.45)",
            }}
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progress / 100 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="emerald-progress-fill h-full w-full origin-left rounded-full"
            />
          </div>
        </div>

        {/* 3-column accounting strip */}
        <div
          className="grid grid-cols-3 gap-2 border-t pt-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <span
              className="block text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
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
            <span
              className="block text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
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
            <span
              className="block text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
              Saldo
            </span>
            <span
              className="tabular-nums text-sm font-semibold"
              style={{ color: "var(--accent-bright)" }}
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
            onInspect(campanha, campanha.gastosCount > 0 ? "gastos" : "doacoes");
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium transition-colors group-hover:text-[var(--text-primary)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <span>Ver comprovantes</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>

        {campanha.aberta && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(campanha, "doar");
            }}
            className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Doar agora</span>
          </motion.button>
        )}
      </div>
    </motion.article>
  );
}
