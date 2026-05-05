import { prisma } from "@/lib/prisma";
import { subDays, startOfDay, endOfDay, format } from "date-fns";
import type { DashboardMetrics } from "@/types";
import type { OrderStatus } from "@prisma/client";

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [pedidosHoje, pedidos7dias, topProdutos, pedidosPorStatus, pagamentosHoje] =
    await Promise.all([
      // Vendas hoje
      prisma.pedido.aggregate({
        where: {
          status: { not: "CANCELADO" },
          createdAt: { gte: todayStart, lte: todayEnd },
        },
        _sum: { totalCentavos: true },
        _count: { id: true },
      }),

      // Pedidos 7 dias (para gráfico)
      prisma.pedido.findMany({
        where: {
          status: { not: "CANCELADO" },
          createdAt: { gte: subDays(todayStart, 6) },
        },
        select: { totalCentavos: true, createdAt: true },
      }),

      // Top 5 produtos do mês
      prisma.itemPedido.groupBy({
        by: ["produtoId"],
        where: {
          pedido: {
            status: { not: "CANCELADO" },
            createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) },
          },
        },
        _sum: { quantidade: true, subtotalCentavos: true },
        orderBy: { _sum: { quantidade: "desc" } },
        take: 5,
      }),

      // Pedidos por status (ativos agora)
      prisma.pedido.groupBy({
        by: ["status"],
        where: {
          status: { in: ["ABERTO", "EM_PREPARO", "PRONTO"] },
        },
        _count: { id: true },
      }),

      // Pagamentos de hoje por método
      prisma.pagamento.groupBy({
        by: ["metodo"],
        where: {
          pedido: {
            status: { not: "CANCELADO" },
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        },
        _sum: { valorCentavos: true },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 1,
      }),
    ]);

  // Busca nomes dos produtos top
  const produtoIds = topProdutos.map((p) => p.produtoId);
  const produtosNomes = await prisma.produto.findMany({
    where: { id: { in: produtoIds } },
    select: { id: true, nome: true },
  });
  const nomesMap = Object.fromEntries(produtosNomes.map((p) => [p.id, p.nome]));

  // Agrupa pedidos 7 dias por data
  const salesByDay = new Map<string, { totalCents: number; count: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = format(subDays(now, i), "yyyy-MM-dd");
    salesByDay.set(d, { totalCents: 0, count: 0 });
  }
  for (const p of pedidos7dias) {
    const d = format(p.createdAt, "yyyy-MM-dd");
    if (salesByDay.has(d)) {
      const entry = salesByDay.get(d)!;
      entry.totalCents += p.totalCentavos;
      entry.count += 1;
    }
  }

  // Status de todos os tipos
  const statusMap: Record<OrderStatus, number> = {
    ABERTO: 0,
    EM_PREPARO: 0,
    PRONTO: 0,
    ENTREGUE: 0,
    CANCELADO: 0,
  };
  for (const s of pedidosPorStatus) {
    statusMap[s.status] = s._count.id;
  }

  const totalHoje = pedidosHoje._sum.totalCentavos ?? 0;
  const countHoje = pedidosHoje._count.id;

  return {
    salesToday: { totalCents: totalHoje, count: countHoje },
    salesLast7Days: Array.from(salesByDay.entries()).map(([date, v]) => ({
      date,
      totalCents: v.totalCents,
      count: v.count,
    })),
    topProductsMonth: topProdutos.map((p) => ({
      productId: p.produtoId,
      productName: nomesMap[p.produtoId] ?? "Produto removido",
      quantity: p._sum.quantidade ?? 0,
      totalCents: p._sum.subtotalCentavos ?? 0,
    })),
    ordersByStatus: statusMap,
    averageTicketToday: countHoje > 0 ? Math.round(totalHoje / countHoje) : 0,
    topPaymentMethodToday: pagamentosHoje[0]?.metodo ?? null,
  };
}
