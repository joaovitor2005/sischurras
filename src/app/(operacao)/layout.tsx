import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { OperacaoNav } from "@/components/shared/OperacaoNav";

export default async function OperacaoLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      <OperacaoNav user={session.user} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
