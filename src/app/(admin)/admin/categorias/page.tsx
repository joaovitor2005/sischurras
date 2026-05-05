import { prisma } from "@/lib/prisma";
import { CategoriasManager } from "@/components/admin/CategoriasManager";

export const dynamic = "force-dynamic";

export default async function CategoriasPage(): Promise<React.JSX.Element> {
  const categorias = await prisma.categoria.findMany({
    include: { _count: { select: { produtos: true } } },
    orderBy: { ordem: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Categorias</h1>
        <p className="text-gray-500 text-sm mt-1">Arraste para reordenar</p>
      </div>
      <CategoriasManager categorias={categorias} />
    </div>
  );
}
