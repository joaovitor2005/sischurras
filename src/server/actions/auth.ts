"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { changePasswordSchema } from "@/lib/validation/auth";
import { registrarAuditoria } from "@/server/services/audit";
import type { ActionResult } from "@/types";

export async function trocarSenha(
  formData: FormData
): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Não autenticado" };

  const raw = {
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  };

  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: "Dados inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { currentPassword, newPassword } = parsed.data;
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });

  const valid = await bcrypt.compare(currentPassword, user.senhaHash);
  if (!valid) {
    return { success: false, error: "Senha atual incorreta" };
  }

  if (currentPassword === newPassword) {
    return { success: false, error: "A nova senha não pode ser igual à senha atual" };
  }

  const senhaHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { senhaHash, primeiroLogin: false },
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: "TROCA_SENHA",
    entidade: "User",
    entidadeId: user.id,
  });

  return { success: true, data: undefined, message: "Senha alterada com sucesso" };
}
