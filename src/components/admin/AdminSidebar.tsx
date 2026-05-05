"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Flame, LayoutDashboard, Users, Tag, ShoppingBag, UserCircle,
  ClipboardList, Wallet, ChefHat, Monitor, LogOut, BarChart2,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import type { SessionUser } from "@/types";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/admin/caixa", label: "Caixa", icon: Wallet },
  { href: "/admin/produtos", label: "Produtos", icon: ShoppingBag },
  { href: "/admin/categorias", label: "Categorias", icon: Tag },
  { href: "/admin/clientes", label: "Clientes", icon: UserCircle },
  { href: "/admin/usuarios", label: "Usuários", icon: Users },
  { href: "/admin/relatorios", label: "Relatórios", icon: BarChart2 },
];

const operacaoItems = [
  { href: "/pdv", label: "PDV", icon: Monitor },
  { href: "/cozinha", label: "Cozinha (KDS)", icon: ChefHat },
];

interface AdminSidebarProps {
  user: SessionUser;
}

export function AdminSidebar({ user }: AdminSidebarProps): React.JSX.Element {
  const pathname = usePathname();

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col no-print">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-800">
        <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
          <Flame className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-bold text-sm">SisChurras</div>
          <div className="text-xs text-gray-400">Painel Admin</div>
        </div>
      </div>

      {/* Navegação */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
          Gestão
        </p>
        {navItems.map(({ href, label, icon: Icon, exact }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
              isActive(href, exact)
                ? "bg-orange-500 text-white"
                : "text-gray-300 hover:bg-gray-800 hover:text-white"
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </Link>
        ))}

        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mt-4 mb-2">
          Operação
        </p>
        {operacaoItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {/* Usuário */}
      <div className="p-3 border-t border-gray-800">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 bg-orange-600 rounded-full flex items-center justify-center text-xs font-bold">
            {getInitials(user.nome)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user.nome}</div>
            <div className="text-xs text-gray-400">Admin</div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-1.5 rounded hover:bg-gray-800 transition-colors"
            title="Sair"
            aria-label="Sair"
          >
            <LogOut className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>
    </aside>
  );
}
