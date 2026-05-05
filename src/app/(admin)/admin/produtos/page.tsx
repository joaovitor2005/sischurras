import { prisma } from "@/lib/prisma";
import { ProdutosList } from "@/components/admin/ProdutosList";

export const dynamic = "force-dynamic";

export default async function ProdutosPage(): Promise<React.JSX.Element> {
  const [produtos, categorias] = await Promise.all([
    prisma.produto.findMany({
      include: { categoria: true },
      orderBy: [{ categoria: { ordem: "asc" } }, { nome: "asc" }],
    }),
    prisma.categoria.findMany({
      where: { ativa: true },
      orderBy: { ordem: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Produtos</h1>
        <p className="text-gray-500 text-sm mt-1">{produtos.length} produto(s) cadastrado(s)</p>
      </div>
      <ProdutosList produtos={produtos} categorias={categorias} />
    </div>
  );
}
