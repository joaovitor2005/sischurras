"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { produtoSchema } from "@/lib/validation/produto";
import { registrarAuditoria } from "@/server/services/audit";
import type { ActionResult } from "@/types";
import type { Produto } from "@prisma/client";

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") throw new Error("Acesso negado");
  return session;
}

export async function criarProduto(formData: FormData): Promise<ActionResult<Produto>> {
  const session = await assertAdmin();

  const raw = {
    nome: formData.get("nome"),
    descricao: formData.get("descricao") || undefined,
    categoriaId: formData.get("categoriaId"),
    precoCentavos: Number(formData.get("precoCentavos")),
    disponivel: formData.get("disponivel") !== "false",
    imagemUrl: formData.get("imagemUrl") || undefined,
  };

  const parsed = produtoSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const produto = await prisma.produto.create({ data: parsed.data });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "CRIAR_PRODUTO",
    entidade: "Produto",
    entidadeId: produto.id,
    dadosDepois: { nome: produto.nome, precoCentavos: produto.precoCentavos },
  });

  revalidatePath("/admin/produtos");
  revalidatePath("/pdv");
  return { success: true, data: produto };
}

export async function editarProduto(
  id: string,
  formData: FormData
): Promise<ActionResult<Produto>> {
  const session = await assertAdmin();

  const anterior = await prisma.produto.findUniqueOrThrow({ where: { id } });

  const raw = {
    nome: formData.get("nome"),
    descricao: formData.get("descricao") || undefined,
    categoriaId: formData.get("categoriaId"),
    precoCentavos: Number(formData.get("precoCentavos")),
    disponivel: formData.get("disponivel") !== "false",
    imagemUrl: formData.get("imagemUrl") || undefined,
  };

  const parsed = produtoSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const produto = await prisma.produto.update({ where: { id }, data: parsed.data });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "EDITAR_PRODUTO",
    entidade: "Produto",
    entidadeId: produto.id,
    dadosAntes: { nome: anterior.nome, precoCentavos: anterior.precoCentavos },
    dadosDepois: { nome: produto.nome, precoCentavos: produto.precoCentavos },
  });

  revalidatePath("/admin/produtos");
  revalidatePath("/pdv");
  return { success: true, data: produto };
}

export async function toggleProdutoDisponivel(id: string): Promise<ActionResult<Produto>> {
  const session = await assertAdmin();

  const produto = await prisma.produto.findUniqueOrThrow({ where: { id } });
  const updated = await prisma.produto.update({
    where: { id },
    data: { disponivel: !produto.disponivel },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: updated.disponivel ? "HABILITAR_PRODUTO" : "DESABILITAR_PRODUTO",
    entidade: "Produto",
    entidadeId: id,
  });

  revalidatePath("/admin/produtos");
  revalidatePath("/pdv");
  return { success: true, data: updated };
}
