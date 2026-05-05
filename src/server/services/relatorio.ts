import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";
import type { PaymentMethod, OrderType, OrderStatus } from "@prisma/client";

export interface RelatorioVendas {
  periodo: { inicio: Date; fim: Date };
  totalBruto: number;
  totalLiquido: number;
  quantidadePedidos: number;
  ticketMedio: number;
  pedidosCancelados: number;
  valorCancelado: number;
  porTipo: Record<OrderType, { quantidade: number; total: number }>;
  porPagamento: Record<PaymentMethod, { quantidade: number; total: number }>;
  porStatus: Record<OrderStatus, number>;
  porDia: Array<{ data: string; quantidade: number; total: number }>;
  topProdutos: Array<{
    produtoId: string;
    nome: string;
    quantidade: number;
    total: number;
  }>;
  topAtendentes: Array<{
    atendenteId: string;
    nome: string;
    pedidos: number;
    total: number;
  }>;
}

export async function gerarRelatorioVendas(
  inicio: Date,
  fim: Date
): Promise<RelatorioVendas> {
  const [pedidos, itens] = await Promise.all([
    prisma.pedido.findMany({
      where: { createdAt: { gte: startOfDay(inicio), lte: endOfDay(fim) } },
      include: {
        pagamentos: true,
        atendente: { select: { id: true, nome: true } },
      },
    }),
    prisma.itemPedido.findMany({
      where: {
        pedido: {
          status: { not: "CANCELADO" },
          createdAt: { gte: startOfDay(inicio), lte: endOfDay(fim) },
        },
      },
      include: { produto: { select: { id: true, nome: true } } },
    }),
  ]);

  const pedidosAtivos = pedidos.filter((p) => p.status !== "CANCELADO");
  const pedidosCancelados = pedidos.filter((p) => p.status === "CANCELADO");

  const totalBruto = pedidos.reduce((s, p) => s + p.totalCentavos, 0);
  const totalLiquido = pedidosAtivos.reduce((s, p) => s + p.totalCentavos, 0);
  const valorCancelado = pedidosCancelados.reduce((s, p) => s + p.totalCentavos, 0);
  const ticketMedio = pedidosAtivos.length > 0 ? Math.round(totalLiquido / pedidosAtivos.length) : 0;

  // Por tipo
  const porTipo = {} as Record<OrderType, { quantidade: number; total: number }>;
  for (const p of pedidosAtivos) {
    if (!porTipo[p.tipo]) porTipo[p.tipo] = { quantidade: 0, total: 0 };
    porTipo[p.tipo].quantidade++;
    porTipo[p.tipo].total += p.totalCentavos;
  }

  // Por pagamento
  const porPagamento = {} as Record<PaymentMethod, { quantidade: number; total: number }>;
  for (const p of pedidosAtivos) {
    for (const pag of p.pagamentos) {
      if (!porPagamento[pag.metodo]) porPagamento[pag.metodo] = { quantidade: 0, total: 0 };
      porPagamento[pag.metodo].quantidade++;
      porPagamento[pag.metodo].total += pag.valorCentavos;
    }
  }

  // Por status
  const porStatus = {} as Record<OrderStatus, number>;
  for (const p of pedidos) {
    porStatus[p.status] = (porStatus[p.status] ?? 0) + 1;
  }

  // Por dia
  const diaMap = new Map<string, { quantidade: number; total: number }>();
  for (const p of pedidosAtivos) {
    const d = p.createdAt.toISOString().slice(0, 10);
    if (!diaMap.has(d)) diaMap.set(d, { quantidade: 0, total: 0 });
    const entry = diaMap.get(d)!;
    entry.quantidade++;
    entry.total += p.totalCentavos;
  }
  const porDia = Array.from(diaMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, v]) => ({ data, ...v }));

  // Top produtos
  const produtoMap = new Map<string, { nome: string; quantidade: number; total: number }>();
  for (const item of itens) {
    if (!produtoMap.has(item.produtoId)) {
      produtoMap.set(item.produtoId, { nome: item.produto.nome, quantidade: 0, total: 0 });
    }
    const entry = produtoMap.get(item.produtoId)!;
    entry.quantidade += item.quantidade;
    entry.total += item.subtotalCentavos;
  }
  const topProdutos = Array.from(produtoMap.entries())
    .map(([produtoId, v]) => ({ produtoId, ...v }))
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 10);

  // Top atendentes
  const atendenteMap = new Map<string, { nome: string; pedidos: number; total: number }>();
  for (const p of pedidosAtivos) {
    if (!atendenteMap.has(p.atendenteId)) {
      atendenteMap.set(p.atendenteId, { nome: p.atendente.nome, pedidos: 0, total: 0 });
    }
    const entry = atendenteMap.get(p.atendenteId)!;
    entry.pedidos++;
    entry.total += p.totalCentavos;
  }
  const topAtendentes = Array.from(atendenteMap.entries())
    .map(([atendenteId, v]) => ({ atendenteId, ...v }))
    .sort((a, b) => b.total - a.total);

  return {
    periodo: { inicio, fim },
    totalBruto,
    totalLiquido,
    quantidadePedidos: pedidosAtivos.length,
    ticketMedio,
    pedidosCancelados: pedidosCancelados.length,
    valorCancelado,
    porTipo,
    porPagamento,
    porStatus,
    porDia,
    topProdutos,
    topAtendentes,
  };
}
