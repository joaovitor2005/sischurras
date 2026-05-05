"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { abrirCaixaSchema, fecharCaixaSchema, movimentacaoSchema } from "@/lib/validation/caixa";
import { getCaixaAberto } from "@/server/services/caixa";
import { registrarAuditoria } from "@/server/services/audit";
import type { ActionResult } from "@/types";
import type { Caixa, MovimentacaoCaixa } from "@prisma/client";

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") throw new Error("Acesso negado");
  return session;
}

export async function abrirCaixa(formData: FormData): Promise<ActionResult<Caixa>> {
  const session = await assertAdmin();

  const existing = await getCaixaAberto();
  if (existing) return { success: false, error: "Já existe um caixa aberto" };

  const raw = {
    valorAberturaCentavos: Number(formData.get("valorAberturaCentavos") ?? 0),
    observacao: formData.get("observacao") || undefined,
  };

  const parsed = abrirCaixaSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const caixa = await prisma.caixa.create({
    data: {
      abertoPorId: session.user.id,
      valorAberturaCentavos: parsed.data.valorAberturaCentavos,
      observacao: parsed.data.observacao || null,
    },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "ABRIR_CAIXA",
    entidade: "Caixa",
    entidadeId: caixa.id,
    dadosDepois: { valorAbertura: caixa.valorAberturaCentavos },
  });

  revalidatePath("/admin/caixa");
  return { success: true, data: caixa, message: "Caixa aberto com sucesso" };
}

export async function fecharCaixa(formData: FormData): Promise<ActionResult<Caixa>> {
  const session = await assertAdmin();

  const raw = {
    caixaId: formData.get("caixaId"),
    valorFechamentoCentavos: Number(formData.get("valorFechamentoCentavos") ?? 0),
    observacao: formData.get("observacao") || undefined,
  };

  const parsed = fecharCaixaSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const caixa = await prisma.caixa.update({
    where: { id: parsed.data.caixaId },
    data: {
      fechadoPorId: session.user.id,
      valorFechamentoCentavos: parsed.data.valorFechamentoCentavos,
      dataFechamento: new Date(),
      observacao: parsed.data.observacao || null,
    },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "FECHAR_CAIXA",
    entidade: "Caixa",
    entidadeId: caixa.id,
    dadosDepois: { valorFechamento: caixa.valorFechamentoCentavos },
  });

  revalidatePath("/admin/caixa");
  return { success: true, data: caixa, message: "Caixa fechado com sucesso" };
}

export async function registrarMovimentacao(formData: FormData): Promise<ActionResult<MovimentacaoCaixa>> {
  const session = await assertAdmin();

  const raw = {
    caixaId: formData.get("caixaId"),
    tipo: formData.get("tipo"),
    valorCentavos: Number(formData.get("valorCentavos") ?? 0),
    motivo: formData.get("motivo"),
  };

  const parsed = movimentacaoSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const mov = await prisma.movimentacaoCaixa.create({
    data: {
      ...parsed.data,
      usuarioId: session.user.id,
    },
  });

  revalidatePath("/admin/caixa");
  return { success: true, data: mov };
}
