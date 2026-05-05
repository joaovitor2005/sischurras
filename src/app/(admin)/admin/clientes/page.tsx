import { prisma } from "@/lib/prisma";
import { ClientesList } from "@/components/admin/ClientesList";

export const dynamic = "force-dynamic";

export default async function ClientesPage(): Promise<React.JSX.Element> {
  const clientes = await prisma.cliente.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
        <p className="text-gray-500 text-sm mt-1">{clientes.length} cliente(s)</p>
      </div>
      <ClientesList clientes={clientes} />
    </div>
  );
}
