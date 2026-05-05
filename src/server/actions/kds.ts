"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/types";
import type { OrderStatus } from "@prisma/client";

async function assertAuth() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Não autenticado");
  return session;
}

const VALID_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus>> = {
  ABERTO: "EM_PREPARO",
  EM_PREPARO: "PRONTO",
  PRONTO: "ENTREGUE",
};

export async function avancarStatusPedido(pedidoId: string): Promise<ActionResult<{ status: OrderStatus }>> {
  await assertAuth();

  const pedido = await prisma.pedido.findUniqueOrThrow({ where: { id: pedidoId } });

  const novoStatus = VALID_TRANSITIONS[pedido.status];
  if (!novoStatus) {
    return { success: false, error: `Não é possível avançar o status "${pedido.status}"` };
  }

  const updated = await prisma.pedido.update({
    where: { id: pedidoId },
    data: { status: novoStatus },
  });

  revalidatePath("/cozinha");
  revalidatePath("/admin/pedidos");

  return { success: true, data: { status: updated.status } };
}
