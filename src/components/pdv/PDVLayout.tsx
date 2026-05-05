"use client";

import { useEffect, useCallback, useState } from "react";
import { toast } from "sonner";
import type { Categoria, Produto } from "@prisma/client";
import { usePDVStore } from "@/stores/pdv";
import { ProductGrid } from "./ProductGrid";
import { OrderSummary } from "./OrderSummary";
import { PaymentModal } from "./PaymentModal";
import { AlertTriangle } from "lucide-react";

type CategoriaComProdutos = Categoria & { produtos: Produto[] };

interface PDVLayoutProps {
  categorias: CategoriaComProdutos[];
  atendenteId: string;
  caixaAberto: boolean;
}

export function PDVLayout({ categorias, atendenteId, caixaAberto }: PDVLayoutProps): React.JSX.Element {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const { clearCart, items } = usePDVStore();

  // Atalhos de teclado: F2 = finalizar, F4 = limpar
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        if (items.length > 0) setPaymentOpen(true);
        else toast.warning("Adicione itens ao pedido primeiro.");
      }
      if (e.key === "F4") {
        e.preventDefault();
        clearCart();
        toast.info("Pedido limpo.");
      }
    },
    [items.length, clearCart]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex h-full">
      {/* Aviso caixa fechado */}
      {!caixaAberto && (
        <div className="absolute top-12 inset-x-0 z-20 bg-yellow-100 border-b border-yellow-300 px-4 py-2 flex items-center gap-2 text-yellow-800 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Caixa fechado.</strong> Os pedidos não poderão ser finalizados até que um
            administrador abra o caixa em{" "}
            <a href="/admin/caixa" className="underline font-medium">
              /admin/caixa
            </a>
            .
          </span>
        </div>
      )}

      {/* Cardápio — coluna esquerda */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <ProductGrid categorias={categorias} />
      </div>

      {/* Comanda — coluna direita */}
      <div className="w-96 shrink-0 bg-white border-l shadow-lg flex flex-col">
        <OrderSummary
          onFinalize={() => setPaymentOpen(true)}
          caixaAberto={caixaAberto}
        />
      </div>

      {/* Modal de pagamento */}
      <PaymentModal
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        atendenteId={atendenteId}
      />
    </div>
  );
}
