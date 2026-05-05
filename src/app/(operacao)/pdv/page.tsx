import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCaixaAberto } from "@/server/services/caixa";
import { PDVLayout } from "@/components/pdv/PDVLayout";

export const dynamic = "force-dynamic";

export default async function PDVPage(): Promise<React.JSX.Element> {
  const [session, categorias, caixaAberto] = await Promise.all([
    getServerSession(authOptions),
    prisma.categoria.findMany({
      where: { ativa: true },
      include: {
        produtos: {
          where: { disponivel: true },
          orderBy: { nome: "asc" },
        },
      },
      orderBy: { ordem: "asc" },
    }),
    getCaixaAberto(),
  ]);

  return (
    <PDVLayout
      categorias={categorias}
      atendenteId={session?.user.id ?? ""}
      caixaAberto={!!caixaAberto}
    />
  );
}
