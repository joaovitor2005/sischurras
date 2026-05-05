import { prisma } from "@/lib/prisma";

interface AuditParams {
  usuarioId: string;
  acao: string;
  entidade: string;
  entidadeId: string;
  dadosAntes?: unknown;
  dadosDepois?: unknown;
}

export async function registrarAuditoria(params: AuditParams): Promise<void> {
  await prisma.logAuditoria.create({
    data: {
      usuarioId: params.usuarioId,
      acao: params.acao,
      entidade: params.entidade,
      entidadeId: params.entidadeId,
      dadosAntes: params.dadosAntes ? JSON.parse(JSON.stringify(params.dadosAntes)) : undefined,
      dadosDepois: params.dadosDepois ? JSON.parse(JSON.stringify(params.dadosDepois)) : undefined,
    },
  });
}
