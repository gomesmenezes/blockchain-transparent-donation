export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, chars + 2)}…${address.slice(-chars)}`;
}

export function formatTimestamp(unixSeconds: number): string {
  if (!unixSeconds) return "—";
  const date = new Date(unixSeconds * 1000);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function parseContractError(err: unknown): string {
  if (!err) return "Erro desconhecido na transação.";

  const e = err as {
    code?: string | number;
    reason?: string;
    shortMessage?: string;
    message?: string;
    info?: { error?: { message?: string } };
  };

  if (e.code === "ACTION_REJECTED" || e.code === 4001) {
    return "Assinatura cancelada no MetaMask.";
  }

  if (e.reason && typeof e.reason === "string") {
    return e.reason;
  }

  const raw = e.shortMessage || e.info?.error?.message || e.message || "";
  const match = raw.match(/reverted with reason string '([^']+)'/);
  if (match?.[1]) {
    return match[1];
  }

  if (raw.includes("missing revert data") || raw.includes("could not decode result")) {
    return "Contrato não encontrado neste endereço. Verifique se o nó Hardhat está ativo e se o deploy foi feito.";
  }

  if (raw.includes("Failed to fetch") || raw.includes("ECONNREFUSED")) {
    return "Nó Hardhat inacessível em http://127.0.0.1:8545.";
  }

  return raw || "Falha ao executar operação na blockchain.";
}
