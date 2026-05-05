"use client";

import Image from "next/image";
import type { Produto } from "@prisma/client";
import { usePDVStore } from "@/stores/pdv";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";

interface ProductCardProps {
  produto: Produto;
  onLongPressStart: () => void;
  onLongPressEnd: () => void;
}

export function ProductCard({
  produto,
  onLongPressStart,
  onLongPressEnd,
}: ProductCardProps): React.JSX.Element {
  const addItem = usePDVStore((s) => s.addItem);

  function handleClick(): void {
    addItem(produto);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseDown={onLongPressStart}
      onMouseUp={onLongPressEnd}
      onMouseLeave={onLongPressEnd}
      onTouchStart={onLongPressStart}
      onTouchEnd={onLongPressEnd}
      className={cn(
        "group relative bg-white rounded-xl border-2 border-transparent hover:border-orange-400 active:scale-95 transition-all duration-100 text-left overflow-hidden shadow-sm hover:shadow-md p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      )}
      aria-label={`Adicionar ${produto.nome} — ${formatCents(produto.precoCentavos)}`}
    >
      {/* Imagem ou placeholder */}
      <div className="relative h-24 bg-orange-50 flex items-center justify-center">
        {produto.imagemUrl ? (
          <Image
            src={produto.imagemUrl}
            alt={produto.nome}
            fill
            className="object-cover"
          />
        ) : (
          <span className="text-4xl">🍖</span>
        )}
        {/* Overlay "+" ao hover */}
        <div className="absolute inset-0 bg-orange-500/0 group-hover:bg-orange-500/10 transition-colors flex items-center justify-center">
          <Plus className="w-8 h-8 text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      {/* Info */}
      <div className="p-2">
        <p className="text-xs font-semibold text-gray-800 line-clamp-2 leading-tight">
          {produto.nome}
        </p>
        <p className="text-sm font-bold text-orange-600 mt-1">
          {formatCents(produto.precoCentavos)}
        </p>
      </div>
    </button>
  );
}
