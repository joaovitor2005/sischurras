"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Plus, Pencil, ToggleLeft, ToggleRight, Search } from "lucide-react";
import { toast } from "sonner";
import type { Produto, Categoria } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProdutoFormDialog } from "./ProdutoFormDialog";
import { toggleProdutoDisponivel } from "@/server/actions/produto";
import { formatCents } from "@/lib/money";

type ProdutoComCategoria = Produto & { categoria: Categoria };

interface ProdutosListProps {
  produtos: ProdutoComCategoria[];
  categorias: Categoria[];
}

export function ProdutosList({ produtos, categorias }: ProdutosListProps): React.JSX.Element {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ProdutoComCategoria | null>(null);
  const [, startTransition] = useTransition();

  const filtered = produtos.filter(
    (p) =>
      p.nome.toLowerCase().includes(search.toLowerCase()) ||
      p.categoria.nome.toLowerCase().includes(search.toLowerCase())
  );

  function handleEdit(produto: ProdutoComCategoria): void {
    setEditTarget(produto);
    setDialogOpen(true);
  }

  function handleNew(): void {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function handleToggle(id: string): void {
    startTransition(async () => {
      const result = await toggleProdutoDisponivel(id);
      if (result.success) {
        toast.success("Disponibilidade atualizada");
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar produto..."
            className="pl-9"
          />
        </div>
        <Button onClick={handleNew} className="gap-2">
          <Plus className="w-4 h-4" />
          Novo produto
        </Button>
      </div>

      <div className="bg-white rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Produto</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Categoria</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Preço</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((produto) => (
              <tr key={produto.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {produto.imagemUrl ? (
                      <Image
                        src={produto.imagemUrl}
                        alt={produto.nome}
                        width={36}
                        height={36}
                        className="w-9 h-9 rounded object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 bg-orange-100 rounded flex items-center justify-center text-orange-500 text-lg">
                        🍖
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{produto.nome}</p>
                      {produto.descricao && (
                        <p className="text-xs text-gray-400 truncate max-w-xs">{produto.descricao}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-500">{produto.categoria.nome}</td>
                <td className="px-4 py-3 text-right font-semibold">
                  {formatCents(produto.precoCentavos)}
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={produto.disponivel ? "success" : "secondary"}>
                    {produto.disponivel ? "Disponível" : "Indisponível"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleEdit(produto)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleToggle(produto.id)}
                      title={produto.disponivel ? "Marcar indisponível" : "Marcar disponível"}
                    >
                      {produto.disponivel ? (
                        <ToggleRight className="w-5 h-5 text-green-500" />
                      ) : (
                        <ToggleLeft className="w-5 h-5 text-gray-400" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-400">
                  Nenhum produto encontrado
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ProdutoFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        produto={editTarget}
        categorias={categorias}
      />
    </div>
  );
}
