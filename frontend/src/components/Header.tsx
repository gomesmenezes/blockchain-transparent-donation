import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import {
  AlertTriangle,
  ChevronDown,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Wallet,
} from "lucide-react";
import { shortenAddress } from "../lib/format";
import type { WalletMode } from "../hooks/useDoacoesContract";

interface HeaderProps {
  account: string | null;
  metaMaskAccounts: string[];
  ongAddress: string;
  walletMode: WalletMode;
  walletBalanceEth: string | null;
  hasMetaMask: boolean;
  isOng: boolean;
  isCorrectNetwork: boolean;
  nodeOnline: boolean;
  contractDeployed: boolean;
  contractAddress: string;
  auditRecordsCount: number;
  onConnectWallet: () => void;
  onSelectMetaMaskAccount: (address: string) => void;
  onSelectLocalAccount: (role: "hardhat-ong" | "hardhat-doador") => void;
  onDisconnectWallet: () => void;
  onSwitchNetwork: () => void;
  onOpenInspector: () => void;
}

export function Header({
  account,
  metaMaskAccounts,
  ongAddress,
  walletMode,
  walletBalanceEth,
  hasMetaMask,
  isOng,
  isCorrectNetwork,
  nodeOnline,
  contractDeployed,
  contractAddress,
  auditRecordsCount,
  onConnectWallet,
  onSelectMetaMaskAccount,
  onSelectLocalAccount,
  onDisconnectWallet,
  onSwitchNetwork,
  onOpenInspector,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 24;
    if (next !== scrolled) setScrolled(next);
  });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleKey);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const networkReady = nodeOnline && contractDeployed;

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-4 z-30 mx-auto max-w-6xl px-4 sm:px-6"
    >
      <motion.div
        layout
        animate={{
          paddingTop: scrolled ? 8 : 11,
          paddingBottom: scrolled ? 8 : 11,
          scale: scrolled ? 0.992 : 1,
        }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        className="mx-auto flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 sm:px-5"
        style={{
          backgroundColor: scrolled
            ? "rgba(13, 19, 29, 0.88)"
            : "rgba(16, 23, 34, 0.72)",
          backdropFilter: scrolled
            ? "blur(26px) saturate(165%)"
            : "blur(18px) saturate(145%)",
          WebkitBackdropFilter: scrolled
            ? "blur(26px) saturate(165%)"
            : "blur(18px) saturate(145%)",
          border: `1px solid ${
            scrolled ? "rgba(16, 185, 129, 0.22)" : "var(--border-default)"
          }`,
          boxShadow: scrolled
            ? "var(--shadow-floating-bar)"
            : "var(--shadow-glass)",
          transition:
            "background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease",
        }}
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--accent-soft)",
              border: "1px solid var(--accent-border)",
              boxShadow: "0 0 18px -4px rgba(16, 185, 129, 0.35)",
            }}
            aria-hidden="true"
          >
            <svg width="17" height="17" viewBox="0 0 16 16" fill="none">
              <rect
                x="2"
                y="2"
                width="5.5"
                height="5.5"
                rx="1.3"
                fill="var(--accent-bright)"
              />
              <rect
                x="8.5"
                y="8.5"
                width="5.5"
                height="5.5"
                rx="1.3"
                fill="var(--accent)"
                fillOpacity="0.45"
              />
              <path
                d="M7.5 4.75H10.5C11.05 4.75 11.5 5.2 11.5 5.75V8.5"
                stroke="var(--accent-bright)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M4.75 7.5V10.5C4.75 11.05 5.2 11.5 5.75 11.5H8.5"
                stroke="var(--accent-bright)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
          <div className="leading-tight">
            <span
              className="block text-[15px] font-semibold tracking-[-0.015em]"
              style={{ color: "var(--text-primary)" }}
            >
              Doações Transparentes
            </span>
            <span
              className="hidden text-[11px] sm:block"
              style={{ color: "var(--text-muted)" }}
            >
              Contas abertas na blockchain
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Inspector trigger */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onOpenInspector}
            className="btn-ghost flex cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium"
            title={
              networkReady && contractAddress
                ? `Inspecionar contrato público (${contractAddress})`
                : "Ver detalhes da rede e do contrato"
            }
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              {networkReady && (
                <span
                  className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                />
              )}
              <span
                className="relative inline-flex h-2 w-2 rounded-full"
                style={{
                  backgroundColor: networkReady
                    ? "var(--accent)"
                    : "var(--amber)",
                }}
              />
            </span>
            <span className="hidden md:inline">
              {networkReady
                ? auditRecordsCount > 0
                  ? `Contrato público · ${auditRecordsCount} ${
                      auditRecordsCount === 1 ? "registro" : "registros"
                    }`
                  : "Contrato público ativo"
                : nodeOnline
                  ? "Sem contrato"
                  : "Rede offline"}
            </span>
            <SlidersHorizontal className="h-3.5 w-3.5 opacity-70" />
          </motion.button>

          {/* Network warning if MetaMask on wrong network */}
          {account && !isCorrectNetwork && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onSwitchNetwork}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: "var(--amber-soft)",
                color: "var(--amber)",
                border: "1px solid var(--amber-border)",
              }}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Mudar para rede local (31337)</span>
            </motion.button>
          )}

          {/* Wallet / Role Switcher Dropdown */}
          <div className="relative" ref={menuRef}>
            {!account ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="btn-ink flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Conectar carteira</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-75 transition-transform duration-200 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs transition-colors"
                style={{
                  backgroundColor: isOng
                    ? "var(--accent-soft)"
                    : "rgba(255, 255, 255, 0.05)",
                  border: `1px solid ${
                    isOng ? "var(--accent-border)" : "var(--border-default)"
                  }`,
                }}
              >
                {isOng ? (
                  <span
                    className="inline-flex items-center gap-1 font-semibold"
                    style={{ color: "var(--accent-bright)" }}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    ONG
                  </span>
                ) : (
                  <span
                    className="font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Doador
                  </span>
                )}
                <span
                  className="font-mono-code rounded-md px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--bg-chip)",
                    color: "var(--text-primary)",
                  }}
                >
                  {shortenAddress(account, 4)}
                </span>
                {walletBalanceEth && (
                  <span
                    className="font-mono-code hidden text-[11px] sm:inline"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {walletBalanceEth} ETH
                  </span>
                )}
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-60 transition-transform duration-200 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </motion.button>
            )}

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="obsidian-glass-strong absolute right-0 z-50 mt-2.5 w-72 rounded-2xl p-2"
                >
                  {/* MetaMask section */}
                  <div className="space-y-1 p-1">
                    <p
                      className="px-2 pb-1 text-[11px] font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Contas no MetaMask
                    </p>

                    {metaMaskAccounts.length > 0 && (
                      <div className="mb-1.5 space-y-1">
                        {metaMaskAccounts.map((addr) => {
                          const isSelected =
                            walletMode === "metamask" &&
                            account?.toLowerCase() === addr.toLowerCase();
                          const addrIsOng =
                            Boolean(ongAddress) &&
                            addr.toLowerCase() === ongAddress.toLowerCase();

                          return (
                            <button
                              key={addr}
                              type="button"
                              onClick={() => {
                                setMenuOpen(false);
                                onSelectMetaMaskAccount(addr);
                              }}
                              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-white/5"
                              style={{
                                backgroundColor: isSelected
                                  ? addrIsOng
                                    ? "var(--accent-soft)"
                                    : "var(--bg-elevated)"
                                  : undefined,
                                border: isSelected
                                  ? "1px solid var(--border-default)"
                                  : "1px solid transparent",
                                color: "var(--text-primary)",
                              }}
                            >
                              <span className="font-mono-code text-[11px] font-medium">
                                {shortenAddress(addr, 5)}
                              </span>
                              <span
                                className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                                style={
                                  addrIsOng
                                    ? {
                                        backgroundColor: "var(--accent-soft)",
                                        color: "var(--accent-bright)",
                                      }
                                    : {
                                        backgroundColor: "var(--bg-pill)",
                                        color: "var(--text-secondary)",
                                      }
                                }
                              >
                                {addrIsOng ? "ONG" : "Doador"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onConnectWallet();
                      }}
                      className="btn-ink flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wallet className="h-3.5 w-3.5" />
                        {metaMaskAccounts.length > 0
                          ? "Trocar conta no MetaMask"
                          : "Conectar MetaMask"}
                      </span>
                      {!hasMetaMask && (
                        <span className="text-[10px] opacity-75">
                          Não instalado
                        </span>
                      )}
                    </motion.button>
                  </div>

                  {/* Divider */}
                  <div
                    className="my-1.5 border-t"
                    style={{ borderColor: "var(--border-subtle)" }}
                  />

                  {/* Quick 1-click Hardhat local accounts */}
                  <div className="space-y-1 p-1">
                    <p
                      className="px-2 pb-1 text-[11px] font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Contas de teste (Hardhat)
                    </p>

                    <button
                      type="button"
                      disabled={!nodeOnline}
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectLocalAccount("hardhat-ong");
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-white/5 disabled:opacity-45"
                      style={{
                        backgroundColor:
                          walletMode === "hardhat-ong"
                            ? "var(--accent-soft)"
                            : undefined,
                        color: "var(--text-primary)",
                      }}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <ShieldCheck
                          className="h-3.5 w-3.5"
                          style={{ color: "var(--accent-bright)" }}
                        />
                        Entrar como ONG
                      </span>
                      <span
                        className="font-mono-code text-[10px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Conta #0
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!nodeOnline}
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectLocalAccount("hardhat-doador");
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-white/5 disabled:opacity-45"
                      style={{
                        backgroundColor:
                          walletMode === "hardhat-doador"
                            ? "var(--bg-elevated)"
                            : undefined,
                        color: "var(--text-primary)",
                      }}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <User className="h-3.5 w-3.5" />
                        Entrar como Doador
                      </span>
                      <span
                        className="font-mono-code text-[10px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Conta #1
                      </span>
                    </button>

                    {account && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onDisconnectWallet();
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors hover:bg-white/5"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sair (só visualizar)</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </motion.header>
  );
}
