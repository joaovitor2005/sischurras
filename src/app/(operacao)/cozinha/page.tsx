import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { KDSBoard } from "@/components/pdv/KDSBoard";

export default async function CozinhaPage(): Promise<React.JSX.Element> {
  const session = await getServerSession(authOptions);
  return <KDSBoard userName={session?.user.nome ?? ""} />;
}
