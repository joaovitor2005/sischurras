"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { criarPedidoSchema, cancelarPedidoSchema } from "@/lib/validation/pedido";
import { assertCaixaAberto } from "@/server/services/caixa";
import { registrarAuditoria } from "@/server/services/audit";
import { multiplyCents, addCents } from "@/lib/money";
import { getNextOrderNumber } from "@/lib/utils";
import type { ActionResult, PedidoComDetalhes } from "@/types";

async function assertAuth() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Não autenticado");
  return session;
}

export async function criarPedido(data: unknown): Promise<ActionResult<PedidoComDetalhes>> {
  const session = await assertAuth();

  const parsed = criarPedidoSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: "Dados inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  // Verifica caixa aberto
  try {
    await assertCaixaAberto();
  } catch {
    return { success: false, error: "Caixa fechado. Abra o caixa antes de registrar pedidos." };
  }

  const { tipo, mesa, clienteId, taxaEntregaCentavos, observacao, itens, pagamentos } = parsed.data;

  // Busca preços atuais dos produtos para snapshot
  const produtoIds = itens.map((i) => i.produtoId);
  const produtos = await prisma.produto.findMany({
    where: { id: { in: produtoIds }, disponivel: true },
  });

  if (produtos.length !== produtoIds.length) {
    return { success: false, error: "Um ou mais produtos não estão disponíveis" };
  }

  const produtoMap = new Map(produtos.map((p) => [p.id, p]));

  // Calcula total dos itens
  const itensPrepared = itens.map((item) => {
    const produto = produtoMap.get(item.produtoId)!;
    const subtotal = multiplyCents(produto.precoCentavos, item.quantidade);
    return {
      produtoId: item.produtoId,
      quantidade: item.quantidade,
      precoUnitarioCentavos: produto.precoCentavos,
      observacao: item.observacao || null,
      subtotalCentavos: subtotal,
    };
  });

  const subtotalItens = addCents(...itensPrepared.map((i) => i.subtotalCentavos));
  const totalCentavos = subtotalItens + (taxaEntregaCentavos ?? 0);

  // Valida total dos pagamentos
  const totalPago = addCents(...pagamentos.map((p) => p.valorCentavos));
  if (totalPago < totalCentavos) {
    return {
      success: false,
      error: `Valor pago (${totalPago / 100}) é inferior ao total do pedido (${totalCentavos / 100})`,
    };
  }

  const numero = await getNextOrderNumber(prisma);

  const pedido = await prisma.pedido.create({
    data: {
      numero,
      tipo,
      mesa: mesa ?? null,
      clienteId: clienteId ?? null,
      atendenteId: session.user.id,
      status: "ABERTO",
      totalCentavos,
      taxaEntregaCentavos: taxaEntregaCentavos ?? 0,
      observacao: observacao || null,
      itens: { create: itensPrepared },
      pagamentos: { create: pagamentos },
    },
    include: {
      itens: { include: { produto: true } },
      pagamentos: true,
      atendente: { select: { id: true, nome: true } },
      cliente: true,
    },
  });

  revalidatePath("/cozinha");
  revalidatePath("/admin/pedidos");

  return { success: true, data: pedido };
}

export async function cancelarPedido(formData: FormData): Promise<ActionResult> {
  const session = await assertAuth();
  if (session.user.role !== "ADMIN") return { success: false, error: "Apenas admins podem cancelar pedidos" };

  const raw = {
    pedidoId: formData.get("pedidoId"),
    motivo: formData.get("motivo"),
  };

  const parsed = cancelarPedidoSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const pedido = await prisma.pedido.findUniqueOrThrow({ where: { id: parsed.data.pedidoId } });

  if (pedido.status === "CANCELADO") {
    return { success: false, error: "Pedido já está cancelado" };
  }
  if (pedido.status === "ENTREGUE") {
    return { success: false, error: "Não é possível cancelar um pedido já entregue" };
  }

  await prisma.pedido.update({
    where: { id: pedido.id },
    data: { status: "CANCELADO", motivoCancelamento: parsed.data.motivo },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "CANCELAR_PEDIDO",
    entidade: "Pedido",
    entidadeId: pedido.id,
    dadosAntes: { status: pedido.status, total: pedido.totalCentavos },
    dadosDepois: { status: "CANCELADO", motivo: parsed.data.motivo },
  });

  revalidatePath("/cozinha");
  revalidatePath("/admin/pedidos");

  return { success: true, data: undefined, message: "Pedido cancelado" };
}
