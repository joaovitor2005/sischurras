"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { criarUsuarioSchema, editarUsuarioSchema } from "@/lib/validation/usuario";
import { registrarAuditoria } from "@/server/services/audit";
import type { ActionResult } from "@/types";
import type { User } from "@prisma/client";

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Acesso negado");
  }
  return session;
}

export async function criarUsuario(formData: FormData): Promise<ActionResult<User>> {
  const session = await assertAdmin();

  const raw = {
    nome: formData.get("nome"),
    email: formData.get("email"),
    role: formData.get("role"),
  };

  const parsed = criarUsuarioSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: "Dados inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { success: false, error: "Já existe um usuário com este e-mail" };
  }

  // Gera senha temporária
  const tempPassword = crypto.randomBytes(8).toString("base64url").slice(0, 12);
  const senhaHash = await bcrypt.hash(tempPassword, 12);

  const user = await prisma.user.create({
    data: {
      ...parsed.data,
      senhaHash,
      primeiroLogin: true,
    },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "CRIAR_USUARIO",
    entidade: "User",
    entidadeId: user.id,
    dadosDepois: { nome: user.nome, email: user.email, role: user.role },
  });

  revalidatePath("/admin/usuarios");

  // Retorna a senha temporária junto para o admin comunicar ao atendente
  return {
    success: true,
    data: { ...user, senhaHash: tempPassword }, // senhaHash aqui contém a senha em texto (só para exibição)
    message: `Usuário criado. Senha temporária: ${tempPassword}`,
  };
}

export async function editarUsuario(formData: FormData): Promise<ActionResult<User>> {
  const session = await assertAdmin();

  const raw = {
    id: formData.get("id"),
    nome: formData.get("nome"),
    email: formData.get("email"),
    role: formData.get("role"),
    ativo: formData.get("ativo") === "true",
  };

  const parsed = editarUsuarioSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: "Dados inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  // Impede desativar a si mesmo
  if (parsed.data.id === session.user.id && !parsed.data.ativo) {
    return { success: false, error: "Você não pode desativar sua própria conta" };
  }

  const anterior = await prisma.user.findUniqueOrThrow({ where: { id: parsed.data.id } });

  const user = await prisma.user.update({
    where: { id: parsed.data.id },
    data: {
      nome: parsed.data.nome,
      email: parsed.data.email,
      role: parsed.data.role,
      ativo: parsed.data.ativo,
    },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "EDITAR_USUARIO",
    entidade: "User",
    entidadeId: user.id,
    dadosAntes: { nome: anterior.nome, email: anterior.email, role: anterior.role, ativo: anterior.ativo },
    dadosDepois: { nome: user.nome, email: user.email, role: user.role, ativo: user.ativo },
  });

  revalidatePath("/admin/usuarios");
  return { success: true, data: user };
}

export async function redefinirSenhaUsuario(userId: string): Promise<ActionResult<{ senha: string }>> {
  const session = await assertAdmin();

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const tempPassword = crypto.randomBytes(8).toString("base64url").slice(0, 12);
  const senhaHash = await bcrypt.hash(tempPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { senhaHash, primeiroLogin: true, tentativasFalhas: 0, bloqueadoAte: null },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "REDEFINIR_SENHA",
    entidade: "User",
    entidadeId: user.id,
  });

  return { success: true, data: { senha: tempPassword }, message: `Senha redefinida: ${tempPassword}` };
}
