export interface Campanha {
  id: number;
  nome: string;
  meta: number;
  totalArrecadado: number;
  totalGasto: number;
  saldo: number;
  aberta: boolean;
  metaAtingida: boolean;
  dataCriacao: number;
  doacoesCount: number;
  gastosCount: number;
}

export interface Doacao {
  doador: string;
  valor: number;
  data: number;
}

export interface Gasto {
  valor: number;
  descricao: string;
  destinatario: string;
  referenciaComprovante: string;
  data: number;
}

export type OnChainEventType =
  | "CampanhaCriada"
  | "DoacaoRegistrada"
  | "GastoRegistrado"
  | "CampanhaEncerrada";

export interface OnChainEvent {
  id: string;
  type: OnChainEventType;
  blockNumber: number;
  transactionHash: string;
  summary: string;
  detail: string;
}

export type TxPhase = "idle" | "signing" | "pending" | "confirmed" | "error";

export interface TxFeedback {
  phase: TxPhase;
  action: string;
  message: string;
  hash?: string;
  blockNumber?: number;
}

export type FilterMode = "todas" | "abertas" | "encerradas" | "meta";
