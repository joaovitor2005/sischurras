import { gerarRelatorioVendas } from "@/server/services/relatorio";
import { RelatoriosClient } from "@/components/admin/RelatoriosClient";
import { subDays, startOfMonth } from "date-fns";

export const dynamic = "force-dynamic";

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams: { inicio?: string; fim?: string };
}): Promise<React.JSX.Element> {
  const hoje = new Date();
  const inicio = searchParams.inicio ? new Date(searchParams.inicio) : startOfMonth(hoje);
  const fim = searchParams.fim ? new Date(searchParams.fim) : hoje;

  const relatorio = await gerarRelatorioVendas(inicio, fim);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
        <p className="text-gray-500 text-sm mt-1">Análise de vendas por período</p>
      </div>
      <RelatoriosClient relatorio={relatorio} />
    </div>
  );
}
