"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { categoriaSchema } from "@/lib/validation/produto";
import type { ActionResult } from "@/types";
import type { Categoria } from "@prisma/client";

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") throw new Error("Acesso negado");
  return session;
}

export async function criarCategoria(formData: FormData): Promise<ActionResult<Categoria>> {
  await assertAdmin();

  const raw = {
    nome: formData.get("nome"),
    ordem: Number(formData.get("ordem") ?? 0),
    ativa: formData.get("ativa") !== "false",
  };

  const parsed = categoriaSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const categoria = await prisma.categoria.create({ data: parsed.data });
  revalidatePath("/admin/categorias");
  revalidatePath("/pdv");
  return { success: true, data: categoria };
}

export async function editarCategoria(
  id: string,
  formData: FormData
): Promise<ActionResult<Categoria>> {
  await assertAdmin();

  const raw = {
    nome: formData.get("nome"),
    ordem: Number(formData.get("ordem") ?? 0),
    ativa: formData.get("ativa") !== "false",
  };

  const parsed = categoriaSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const categoria = await prisma.categoria.update({ where: { id }, data: parsed.data });
  revalidatePath("/admin/categorias");
  revalidatePath("/pdv");
  return { success: true, data: categoria };
}

export async function reordenarCategorias(
  ids: string[]
): Promise<ActionResult> {
  await assertAdmin();

  await prisma.$transaction(
    ids.map((id, index) => prisma.categoria.update({ where: { id }, data: { ordem: index } }))
  );

  revalidatePath("/admin/categorias");
  revalidatePath("/pdv");
  return { success: true, data: undefined };
}

export async function toggleCategoriaAtiva(id: string): Promise<ActionResult<Categoria>> {
  await assertAdmin();

  const cat = await prisma.categoria.findUniqueOrThrow({ where: { id } });
  const updated = await prisma.categoria.update({
    where: { id },
    data: { ativa: !cat.ativa },
  });

  revalidatePath("/admin/categorias");
  revalidatePath("/pdv");
  return { success: true, data: updated };
}
