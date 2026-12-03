import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ChevronDown,
  Link2,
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
  onConnectWallet,
  onSelectMetaMaskAccount,
  onSelectLocalAccount,
  onDisconnectWallet,
  onSwitchNetwork,
  onOpenInspector,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-4 z-30 mx-auto max-w-6xl px-4 sm:px-6"
    >
      <div
        className="liquid-glass-strong flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
        style={{ borderRadius: "var(--radius-pill)" }}
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--accent-soft)",
              border: "1px solid var(--accent-border)",
            }}
            aria-hidden="true"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3C12 3 6.5 9.2 6.5 14a5.5 5.5 0 1 0 11 0C17.5 9.2 12 3 12 3Z"
                stroke="var(--accent)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.8 14.5a2.2 2.2 0 0 0 2.2 2.2"
                stroke="var(--accent)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <span
              className="block text-[15px] font-semibold tracking-[-0.015em]"
              style={{ color: "var(--text-primary)" }}
            >
              Doações Transparentes
            </span>
            <span
              className="hidden text-xs sm:block"
              style={{ color: "var(--text-muted)" }}
            >
              Registro público em Solidity · Hardhat 3
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Inspector trigger */}
          <button
            type="button"
            onClick={onOpenInspector}
            className="flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium"
            style={{
              backgroundColor: "var(--bg-pill)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-hairline)",
              transition: "background-color 160ms ease, color 160ms ease",
            }}
            title="Inspecionar contrato, ABI, rede e eventos"
          >
            <Link2
              className="h-3.5 w-3.5"
              style={{
                color: nodeOnline && contractDeployed ? "var(--accent)" : "var(--amber)",
              }}
            />
            <span className="hidden md:inline">
              {nodeOnline && contractDeployed
                ? `Hardhat 31337 · ${shortenAddress(contractAddress, 3)}`
                : nodeOnline
                  ? "Aguardando deploy"
                  : "Nó local offline"}
            </span>
            <SlidersHorizontal className="h-3.5 w-3.5 opacity-70" />
          </button>

          {/* Network warning if MetaMask on wrong network */}
          {account && !isCorrectNetwork && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onSwitchNetwork}
              className="flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: "var(--amber-soft)",
                color: "var(--amber)",
                border: "1px solid var(--amber-border)",
              }}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Trocar para Hardhat (31337)</span>
            </motion.button>
          )}

          {/* Wallet / Role Switcher Dropdown */}
          <div className="relative" ref={menuRef}>
            {!account ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--bg-ink)",
                  color: "var(--text-inverse)",
                }}
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Conectar carteira</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
              </motion.button>
            ) : (
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex cursor-pointer items-center gap-2 rounded-full py-1.5 pr-2.5 pl-3 text-xs"
                style={{
                  backgroundColor: isOng ? "var(--accent-soft)" : "var(--bg-pill)",
                  border: `1px solid ${isOng ? "var(--accent-border)" : "var(--border-hairline)"}`,
                }}
              >
                {isOng ? (
                  <span
                    className="inline-flex items-center gap-1 font-semibold"
                    style={{ color: "var(--accent)" }}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    ONG
                  </span>
                ) : (
                  <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
                    Doador
                  </span>
                )}
                <span
                  className="font-mono-code rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "rgba(255, 255, 255, 0.86)",
                    color: "var(--text-primary)",
                  }}
                >
                  {shortenAddress(account, 4)}
                </span>
                {walletBalanceEth && (
                  <span
                    className="hidden font-mono-code text-[11px] sm:inline"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {walletBalanceEth} ETH
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 opacity-60" />
              </button>
            )}

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="liquid-glass-strong absolute right-0 mt-2 w-72 p-2"
                  style={{
                    borderRadius: "var(--radius-md)",
                    zIndex: 50,
                  }}
                >
                  {/* MetaMask section */}
                  <div className="space-y-1 p-1.5">
                    <p
                      className="px-2 pb-1 text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Contas conectadas no MetaMask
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
                              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs"
                              style={{
                                backgroundColor: isSelected
                                  ? addrIsOng
                                    ? "var(--accent-soft)"
                                    : "var(--bg-pill)"
                                  : "transparent",
                                border: isSelected
                                  ? "1px solid var(--border-hairline)"
                                  : "1px solid transparent",
                                color: "var(--text-primary)",
                              }}
                            >
                              <span className="font-mono-code text-[11px] font-medium">
                                {shortenAddress(addr, 5)}
                              </span>
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={
                                  addrIsOng
                                    ? {
                                        backgroundColor: "var(--accent-soft)",
                                        color: "var(--accent)",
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

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onConnectWallet();
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--bg-ink)",
                        color: "var(--text-inverse)",
                      }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wallet className="h-3.5 w-3.5" />
                        {metaMaskAccounts.length > 0
                          ? "Autorizar / trocar no MetaMask"
                          : "Conectar MetaMask"}
                      </span>
                      {!hasMetaMask && (
                        <span className="text-[10px] opacity-75">Não instalado</span>
                      )}
                    </button>
                  </div>

                  {/* Divider */}
                  <div
                    className="my-1.5 border-t"
                    style={{ borderColor: "var(--border-hairline)" }}
                  />

                  {/* Quick 1-click Hardhat local accounts */}
                  <div className="space-y-1 p-1.5">
                    <p
                      className="px-2 pb-1 text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Acesso rápido (contas locais Hardhat)
                    </p>

                    <button
                      type="button"
                      disabled={!nodeOnline}
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectLocalAccount("hardhat-ong");
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs disabled:opacity-45"
                      style={{
                        backgroundColor:
                          walletMode === "hardhat-ong"
                            ? "var(--accent-soft)"
                            : "transparent",
                        color: "var(--text-primary)",
                      }}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <ShieldCheck
                          className="h-3.5 w-3.5"
                          style={{ color: "var(--accent)" }}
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
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs disabled:opacity-45"
                      style={{
                        backgroundColor:
                          walletMode === "hardhat-doador"
                            ? "var(--bg-pill)"
                            : "transparent",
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
                        className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Voltar para Visitante (leitura)</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
