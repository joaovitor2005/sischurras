import { prisma } from "@/lib/prisma";
import type { Caixa } from "@prisma/client";
import type { CaixaReport } from "@/types";

/** Retorna o caixa aberto atual, ou null */
export async function getCaixaAberto(): Promise<Caixa | null> {
  return prisma.caixa.findFirst({
    where: { dataFechamento: null },
    orderBy: { dataAbertura: "desc" },
  });
}

/** Verifica se há caixa aberto (lança erro se não houver) */
export async function assertCaixaAberto(): Promise<Caixa> {
  const caixa = await getCaixaAberto();
  if (!caixa) {
    throw new Error("Nenhum caixa aberto. Abra o caixa antes de registrar pedidos.");
  }
  return caixa;
}

/** Gera relatório completo de um caixa */
export async function gerarRelatorioCaixa(caixaId: string): Promise<CaixaReport> {
  const caixa = await prisma.caixa.findUniqueOrThrow({
    where: { id: caixaId },
    include: {
      movimentacoes: {
        include: { usuario: { select: { id: true, nome: true } } },
        orderBy: { createdAt: "asc" },
      },
      abertoPor: { select: { id: true, nome: true } },
      fechadoPor: { select: { id: true, nome: true } },
    },
  });

  const pedidos = await prisma.pedido.findMany({
    where: {
      status: { not: "CANCELADO" },
      createdAt: {
        gte: caixa.dataAbertura,
        ...(caixa.dataFechamento ? { lte: caixa.dataFechamento } : {}),
      },
    },
    include: { pagamentos: true },
  });

  const vendas = { dinheiro: 0, cartaoCredito: 0, cartaoDebito: 0, pix: 0, total: 0 };

  for (const pedido of pedidos) {
    for (const pag of pedido.pagamentos) {
      vendas.total += pag.valorCentavos;
      switch (pag.metodo) {
        case "DINHEIRO":
          vendas.dinheiro += pag.valorCentavos;
          break;
        case "CARTAO_CREDITO":
          vendas.cartaoCredito += pag.valorCentavos;
          break;
        case "CARTAO_DEBITO":
          vendas.cartaoDebito += pag.valorCentavos;
          break;
        case "PIX":
          vendas.pix += pag.valorCentavos;
          break;
      }
    }
  }

  const movimentacoes = { suprimentos: 0, sangrias: 0, saldo: 0 };
  for (const mov of caixa.movimentacoes) {
    if (mov.tipo === "SUPRIMENTO") movimentacoes.suprimentos += mov.valorCentavos;
    else movimentacoes.sangrias += mov.valorCentavos;
  }
  movimentacoes.saldo = movimentacoes.suprimentos - movimentacoes.sangrias;

  const esperado =
    caixa.valorAberturaCentavos + vendas.dinheiro + movimentacoes.saldo;

  return {
    caixa,
    vendas,
    movimentacoes,
    esperado,
    informado: caixa.valorFechamentoCentavos ?? null,
    diferenca:
      caixa.valorFechamentoCentavos != null
        ? caixa.valorFechamentoCentavos - esperado
        : null,
  };
}
