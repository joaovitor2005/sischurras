"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Flame, LogOut, ChefHat, ShoppingCart, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types";

interface OperacaoNavProps {
  user: SessionUser;
}

export function OperacaoNav({ user }: OperacaoNavProps): React.JSX.Element {
  const pathname = usePathname();

  const links = [
    { href: "/pdv", label: "PDV", icon: ShoppingCart },
    { href: "/cozinha", label: "Cozinha", icon: ChefHat },
    ...(user.role === "ADMIN"
      ? [{ href: "/admin", label: "Admin", icon: Settings }]
      : []),
  ];

  return (
    <nav className="no-print flex items-center h-12 px-4 bg-gray-900 text-white shrink-0 gap-4">
      {/* Brand */}
      <Link href="/pdv" className="flex items-center gap-1.5 font-bold text-sm shrink-0">
        <Flame className="h-5 w-5 text-orange-400" />
        <span>SisChurras</span>
      </Link>

      {/* Separator */}
      <span className="text-gray-700 select-none">|</span>

      {/* Nav links */}
      <div className="flex items-center gap-1">
        {links.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors",
                isActive
                  ? "bg-gray-700 text-white"
                  : "text-gray-300 hover:bg-gray-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* User + logout */}
      <div className="flex items-center gap-3 text-sm text-gray-300">
        <span className="hidden sm:inline truncate max-w-[120px]">{user.nome}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="text-gray-300 hover:text-white hover:bg-gray-800 h-8 px-2"
          aria-label="Sair"
        >
          <LogOut className="h-4 w-4" />
          <span className="sr-only">Sair</span>
        </Button>
      </div>
    </nav>
  );
}
