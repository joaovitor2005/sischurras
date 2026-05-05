"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clienteSchema } from "@/lib/validation/cliente";
import { registrarAuditoria } from "@/server/services/audit";
import type { ActionResult } from "@/types";
import type { Cliente } from "@prisma/client";

async function assertAuth() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Não autenticado");
  return session;
}

export async function criarCliente(formData: FormData): Promise<ActionResult<Cliente>> {
  const session = await assertAuth();

  const raw = {
    nome: formData.get("nome"),
    cpf: formData.get("cpf") || undefined,
    telefone: formData.get("telefone") || undefined,
    rua: formData.get("rua") || undefined,
    numero: formData.get("numero") || undefined,
    bairro: formData.get("bairro") || undefined,
    complemento: formData.get("complemento") || undefined,
    referencia: formData.get("referencia") || undefined,
    consentimento: formData.get("consentimento") === "true",
  };

  const parsed = clienteSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  if (parsed.data.cpf) {
    const existing = await prisma.cliente.findUnique({ where: { cpf: parsed.data.cpf } });
    if (existing) return { success: false, error: "Já existe um cliente com este CPF" };
  }

  const cliente = await prisma.cliente.create({ data: parsed.data });
  revalidatePath("/admin/clientes");
  return { success: true, data: cliente };
}

export async function editarCliente(id: string, formData: FormData): Promise<ActionResult<Cliente>> {
  const session = await assertAuth();
  if (session.user.role !== "ADMIN") return { success: false, error: "Acesso negado" };

  const raw = {
    nome: formData.get("nome"),
    cpf: formData.get("cpf") || undefined,
    telefone: formData.get("telefone") || undefined,
    rua: formData.get("rua") || undefined,
    numero: formData.get("numero") || undefined,
    bairro: formData.get("bairro") || undefined,
    complemento: formData.get("complemento") || undefined,
    referencia: formData.get("referencia") || undefined,
    consentimento: formData.get("consentimento") === "true",
  };

  const parsed = clienteSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  if (parsed.data.cpf) {
    const existing = await prisma.cliente.findFirst({
      where: { cpf: parsed.data.cpf, id: { not: id } },
    });
    if (existing) return { success: false, error: "Já existe outro cliente com este CPF" };
  }

  const cliente = await prisma.cliente.update({ where: { id }, data: parsed.data });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "EDITAR_CLIENTE",
    entidade: "Cliente",
    entidadeId: id,
  });

  revalidatePath("/admin/clientes");
  return { success: true, data: cliente };
}

export async function anonimizarCliente(id: string): Promise<ActionResult> {
  const session = await assertAuth();
  if (session.user.role !== "ADMIN") return { success: false, error: "Acesso negado" };

  await prisma.cliente.update({
    where: { id },
    data: {
      nome: "Cliente Anonimizado",
      cpf: null,
      telefone: null,
      rua: null,
      numero: null,
      bairro: null,
      complemento: null,
      referencia: null,
      consentimento: false,
      anonimizado: true,
    },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "ANONIMIZAR_CLIENTE",
    entidade: "Cliente",
    entidadeId: id,
  });

  revalidatePath("/admin/clientes");
  return { success: true, data: undefined, message: "Dados do cliente anonimizados (LGPD)" };
}

export async function buscarClientes(query: string): Promise<Cliente[]> {
  await assertAuth();

  if (!query || query.length < 2) return [];

  const term = query.replace(/\D/g, "") || query;

  return prisma.cliente.findMany({
    where: {
      anonimizado: false,
      OR: [
        { nome: { contains: query, mode: "insensitive" } },
        { cpf: { contains: term } },
        { telefone: { contains: term } },
      ],
    },
    take: 10,
    orderBy: { nome: "asc" },
  });
}
