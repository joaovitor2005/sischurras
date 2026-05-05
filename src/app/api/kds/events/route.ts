import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Polling endpoint para o KDS — retorna pedidos ativos
export async function GET(req: NextRequest): Promise<NextResponse> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const pedidos = await prisma.pedido.findMany({
    where: {
      status: { in: ["ABERTO", "EM_PREPARO", "PRONTO"] },
    },
    include: {
      itens: {
        include: { produto: { select: { nome: true } } },
        orderBy: { id: "asc" },
      },
      atendente: { select: { nome: true } },
      cliente: { select: { nome: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(pedidos, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
