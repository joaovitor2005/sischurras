import { prisma } from "@/lib/prisma";
import { getCaixaAberto } from "@/server/services/caixa";
import { CaixaManager } from "@/components/admin/CaixaManager";

export const dynamic = "force-dynamic";

export default async function CaixaPage(): Promise<React.JSX.Element> {
  const [caixaAberto, caixasRecentes] = await Promise.all([
    getCaixaAberto(),
    prisma.caixa.findMany({
      include: {
        abertoPor: { select: { id: true, nome: true } },
        fechadoPor: { select: { id: true, nome: true } },
        movimentacoes: { include: { usuario: { select: { id: true, nome: true } } } },
      },
      orderBy: { dataAbertura: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Caixa</h1>
        <p className="text-gray-500 text-sm mt-1">
          {caixaAberto ? "Caixa aberto" : "Caixa fechado"}
        </p>
      </div>
      <CaixaManager caixaAberto={caixaAberto} caixasRecentes={caixasRecentes as any} />
    </div>
  );
}
