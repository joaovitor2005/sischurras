import { prisma } from "@/lib/prisma";
import { UsuariosList } from "@/components/admin/UsuariosList";

export const dynamic = "force-dynamic";

export default async function UsuariosPage(): Promise<React.JSX.Element> {
  const usuarios = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
        <p className="text-gray-500 text-sm mt-1">{usuarios.length} usuário(s)</p>
      </div>
      <UsuariosList usuarios={usuarios} />
    </div>
  );
}
