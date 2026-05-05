import type {
  User,
  Cliente,
  Categoria,
  Produto,
  Pedido,
  ItemPedido,
  Pagamento,
  Caixa,
  MovimentacaoCaixa,
  LogAuditoria,
  Role,
  OrderType,
  OrderStatus,
  PaymentMethod,
  CashMovementType,
} from "@prisma/client";

// Re-exporta os enums do Prisma para uso nos componentes
export { Role, OrderType, OrderStatus, PaymentMethod, CashMovementType };

// ─── Types compostos ──────────────────────────────────────────────────────────

export type PedidoComDetalhes = Pedido & {
  itens: (ItemPedido & { produto: Produto })[];
  pagamentos: Pagamento[];
  atendente: Pick<User, "id" | "nome">;
  cliente: Cliente | null;
};

export type ProdutoComCategoria = Produto & {
  categoria: Categoria;
};

export type CaixaComMovimentacoes = Caixa & {
  movimentacoes: (MovimentacaoCaixa & { usuario: Pick<User, "id" | "nome"> })[];
  abertoPor: Pick<User, "id" | "nome">;
  fechadoPor: Pick<User, "id" | "nome"> | null;
};

export type LogComUsuario = LogAuditoria & {
  usuario: Pick<User, "id" | "nome">;
};

// ─── Types do PDV (carrinho) ──────────────────────────────────────────────────

export interface CartItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
  observation?: string;
}

export interface CartState {
  items: CartItem[];
  orderType: OrderType;
  tableNumber?: number;
  clientId?: string;
  clientName?: string;
  deliveryFeeCents: number;
  generalObservation: string;
}

// ─── Types de resposta das Server Actions ─────────────────────────────────────

export type ActionResult<T = undefined> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

// ─── Types do Dashboard ───────────────────────────────────────────────────────

export interface DashboardMetrics {
  salesToday: {
    totalCents: number;
    count: number;
  };
  salesLast7Days: Array<{
    date: string;
    totalCents: number;
    count: number;
  }>;
  topProductsMonth: Array<{
    productId: string;
    productName: string;
    quantity: number;
    totalCents: number;
  }>;
  ordersByStatus: Record<OrderStatus, number>;
  averageTicketToday: number;
  topPaymentMethodToday: PaymentMethod | null;
}

// ─── Types de sessão ──────────────────────────────────────────────────────────

export interface SessionUser {
  id: string;
  nome: string;
  email: string;
  role: Role;
  primeiroLogin: boolean;
}

// ─── Types de filtros ─────────────────────────────────────────────────────────

export interface PedidoFilters {
  startDate?: Date;
  endDate?: Date;
  status?: OrderStatus;
  tipo?: OrderType;
  atendenteId?: string;
  clienteId?: string;
  search?: string;
}

export interface ProdutoFilters {
  categoriaId?: string;
  disponivel?: boolean;
  search?: string;
}

// ─── Types de relatório de caixa ─────────────────────────────────────────────

export interface CaixaReport {
  caixa: CaixaComMovimentacoes;
  vendas: {
    dinheiro: number;
    cartaoCredito: number;
    cartaoDebito: number;
    pix: number;
    total: number;
  };
  movimentacoes: {
    suprimentos: number;
    sangrias: number;
    saldo: number;
  };
  esperado: number;
  informado: number | null;
  diferenca: number | null;
}
