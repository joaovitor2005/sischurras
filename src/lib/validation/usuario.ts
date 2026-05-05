import { z } from "zod";
import { Role } from "@prisma/client";

export const criarUsuarioSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100),
  email: z.string().email("E-mail inválido"),
  role: z.nativeEnum(Role, { errorMap: () => ({ message: "Perfil inválido" }) }),
});

export const editarUsuarioSchema = z.object({
  id: z.string().cuid("ID inválido"),
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100),
  email: z.string().email("E-mail inválido"),
  role: z.nativeEnum(Role, { errorMap: () => ({ message: "Perfil inválido" }) }),
  ativo: z.boolean(),
});

export const redefinirSenhaSchema = z.object({
  userId: z.string().cuid("ID inválido"),
});

export type CriarUsuarioInput = z.infer<typeof criarUsuarioSchema>;
export type EditarUsuarioInput = z.infer<typeof editarUsuarioSchema>;
