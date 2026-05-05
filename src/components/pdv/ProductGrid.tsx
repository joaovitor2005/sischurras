"use client";

import { useState, useRef } from "react";
import type { Categoria, Produto } from "@prisma/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductCard } from "./ProductCard";
import { ItemOptionsModal } from "./ItemOptionsModal";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

type CategoriaComProdutos = Categoria & { produtos: Produto[] };

interface ProductGridProps {
  categorias: CategoriaComProdutos[];
}

export function ProductGrid({ categorias }: ProductGridProps): React.JSX.Element {
  const [search, setSearch] = useState("");
  const [optionsModal, setOptionsModal] = useState<Produto | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleLongPressStart(produto: Produto): void {
    longPressTimer.current = setTimeout(() => {
      setOptionsModal(produto);
    }, 600);
  }

  function handleLongPressEnd(): void {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }

  // Filtra produtos por busca em todas as categorias
  if (search.trim()) {
    const searchLower = search.toLowerCase();
    const allProducts = categorias.flatMap((c) => c.produtos).filter(
      (p) => p.nome.toLowerCase().includes(searchLower) || p.descricao?.toLowerCase().includes(searchLower)
    );

    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b bg-white">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto..."
              className="pl-9"
              autoFocus
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
            {allProducts.map((p) => (
              <ProductCard
                key={p.id}
                produto={p}
                onLongPressStart={() => handleLongPressStart(p)}
                onLongPressEnd={handleLongPressEnd}
              />
            ))}
            {allProducts.length === 0 && (
              <p className="col-span-4 text-center py-8 text-gray-400">Nenhum produto encontrado</p>
            )}
          </div>
        </div>
        {optionsModal && (
          <ItemOptionsModal
            produto={optionsModal}
            open
            onClose={() => setOptionsModal(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <Tabs defaultValue={categorias[0]?.id} className="flex flex-col h-full">
        {/* Barra de categorias + busca */}
        <div className="shrink-0 bg-white border-b">
          <div className="flex items-center gap-2 px-3 pt-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar produto..."
                className="pl-9 h-8 text-sm"
              />
            </div>
          </div>
          <TabsList className="w-full justify-start overflow-x-auto bg-transparent h-auto px-3 py-2 gap-1">
            {categorias.map((cat) => (
              <TabsTrigger
                key={cat.id}
                value={cat.id}
                className="text-xs shrink-0 data-[state=active]:bg-orange-500 data-[state=active]:text-white rounded-full px-3 py-1"
              >
                {cat.nome} ({cat.produtos.length})
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Grid de produtos por categoria */}
        {categorias.map((cat) => (
          <TabsContent key={cat.id} value={cat.id} className="flex-1 overflow-auto m-0 p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
              {cat.produtos.map((p) => (
                <ProductCard
                  key={p.id}
                  produto={p}
                  onLongPressStart={() => handleLongPressStart(p)}
                  onLongPressEnd={handleLongPressEnd}
                />
              ))}
              {cat.produtos.length === 0 && (
                <p className="col-span-4 text-center py-8 text-gray-400">
                  Nenhum produto disponível nesta categoria
                </p>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {optionsModal && (
        <ItemOptionsModal
          produto={optionsModal}
          open
          onClose={() => setOptionsModal(null)}
        />
      )}
    </div>
  );
}
