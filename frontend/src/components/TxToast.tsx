import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import type { TxFeedback } from "../types/blockchain";
import { shortenAddress } from "../lib/format";

interface TxToastProps {
  feedback: TxFeedback;
  onDismiss: () => void;
}

export function TxToast({ feedback, onDismiss }: TxToastProps) {
  const visible = feedback.phase !== "idle";

  const icon =
    feedback.phase === "confirmed" ? (
      <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--accent)" }} />
    ) : feedback.phase === "error" ? (
      <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "var(--danger)" }} />
    ) : (
      <Loader2 className="h-5 w-5 shrink-0 animate-spin" style={{ color: "var(--text-primary)" }} />
    );

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass-strong fixed right-4 bottom-4 z-50 w-[calc(100vw-2rem)] max-w-sm p-4 sm:right-6 sm:bottom-6"
          style={{
            borderRadius: "var(--radius-md)",
            borderColor:
              feedback.phase === "error"
                ? "var(--danger-border)"
                : feedback.phase === "confirmed"
                  ? "var(--accent-border)"
                  : "var(--border-glass)",
          }}
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{icon}</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {feedback.action}
                </p>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Fechar notificação"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p
                className="mt-0.5 text-xs leading-relaxed"
                style={{
                  color:
                    feedback.phase === "error"
                      ? "var(--danger)"
                      : "var(--text-secondary)",
                }}
              >
                {feedback.message}
              </p>
              {feedback.hash && (
                <p
                  className="font-mono-code mt-2 text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  Tx {shortenAddress(feedback.hash, 6)}
                  {feedback.blockNumber ? ` · Bloco #${feedback.blockNumber}` : ""}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
