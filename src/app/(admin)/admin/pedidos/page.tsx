import { prisma } from "@/lib/prisma";
import { PedidosTable } from "@/components/admin/PedidosTable";

export const dynamic = "force-dynamic";

export default async function PedidosPage(): Promise<React.JSX.Element> {
  const [pedidos, atendentes] = await Promise.all([
    prisma.pedido.findMany({
      include: {
        itens: { include: { produto: { select: { nome: true } } } },
        pagamentos: true,
        atendente: { select: { id: true, nome: true } },
        cliente: { select: { id: true, nome: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.user.findMany({
      where: { ativo: true },
      select: { id: true, nome: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
        <p className="text-gray-500 text-sm mt-1">Histórico completo</p>
      </div>
      <PedidosTable pedidos={pedidos as any} atendentes={atendentes} />
    </div>
  );
}
