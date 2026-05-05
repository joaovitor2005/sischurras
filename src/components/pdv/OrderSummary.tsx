"use client";

import { useState } from "react";
import { Minus, Plus, Trash2, ChevronDown, ChevronUp, Bike, Store, UtensilsCrossed } from "lucide-react";
import { usePDVStore } from "@/stores/pdv";
import { formatCents } from "@/lib/money";
import { OrderType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { CustomerSearch } from "./CustomerSearch";
import { cn } from "@/lib/utils";

interface OrderSummaryProps {
  onFinalize: () => void;
  caixaAberto: boolean;
}

export function OrderSummary({ onFinalize, caixaAberto }: OrderSummaryProps): React.JSX.Element {
  const {
    items, orderType, tableNumber, clientName, deliveryFeeCents, generalObservation,
    removeItem, updateQuantity, updateItemObservation, setOrderType, setTableNumber,
    setDeliveryFee, setGeneralObservation, clearCart, totalCents, itemCount,
  } = usePDVStore();

  const [obsExpanded, setObsExpanded] = useState<Record<string, boolean>>({});
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [tableInput, setTableInput] = useState("");

  function toggleItemObs(id: string): void {
    setObsExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b bg-gray-900 text-white">
        <div className="flex items-center justify-between">
          <span className="font-bold text-base">Comanda</span>
          <span className="text-orange-400 font-semibold text-sm">
            {itemCount()} item{itemCount() !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Tipo de pedido */}
        <div className="flex gap-1 mt-2">
          {(
            [
              { type: OrderType.BALCAO, label: "Balcão", icon: Store },
              { type: OrderType.MESA, label: "Mesa", icon: UtensilsCrossed },
              { type: OrderType.DELIVERY, label: "Delivery", icon: Bike },
            ] as const
          ).map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => setOrderType(type)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1 py-1 rounded text-xs transition-colors",
                orderType === type
                  ? "bg-orange-500 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              )}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>

        {/* Número da mesa */}
        {orderType === OrderType.MESA && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-gray-300">Mesa nº</span>
            <input
              type="number"
              min={1}
              value={tableInput}
              onChange={(e) => {
                setTableInput(e.target.value);
                const n = parseInt(e.target.value);
                setTableNumber(isNaN(n) ? undefined : n);
              }}
              className="w-16 px-2 py-1 rounded text-xs bg-gray-700 text-white border border-gray-600 focus:outline-none focus:border-orange-400"
              placeholder="0"
            />
          </div>
        )}

        {/* Cliente (delivery) */}
        {orderType === OrderType.DELIVERY && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setCustomerSearchOpen(true)}
              className="w-full text-left text-xs py-1.5 px-2 bg-gray-700 text-gray-200 rounded border border-gray-600 hover:border-orange-400 transition-colors"
            >
              {clientName ? (
                <span className="text-orange-300">👤 {clientName}</span>
              ) : (
                <span className="text-gray-400">Selecionar cliente...</span>
              )}
            </button>
            {orderType === OrderType.DELIVERY && (
              <div className="mt-1 flex items-center gap-2">
                <span className="text-xs text-gray-300 whitespace-nowrap">Taxa entrega</span>
                <MoneyInput
                  value={deliveryFeeCents}
                  onChange={setDeliveryFee}
                  className="h-7 text-xs bg-gray-700 border-gray-600 text-white"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Itens da comanda */}
      <div className="flex-1 overflow-auto px-3 py-2 space-y-1">
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <UtensilsCrossed className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">Clique nos produtos para adicionar</p>
            <p className="text-xs mt-1 opacity-60">Segure para definir quantidade e observação</p>
          </div>
        )}

        {items.map((item) => (
          <div key={item.productId} className="bg-gray-50 rounded-lg p-2">
            <div className="flex items-start gap-2">
              {/* Controles quantidade */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                  className="w-6 h-6 rounded bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                  aria-label="Diminuir"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-sm font-bold w-5 text-center">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                  className="w-6 h-6 rounded bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                  aria-label="Aumentar"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Nome e preço */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{item.productName}</p>
                <p className="text-xs text-gray-500">{formatCents(item.unitPriceCents)} cada</p>
                {item.observation && (
                  <p className="text-xs text-orange-600 italic mt-0.5">{item.observation}</p>
                )}
              </div>

              {/* Subtotal e remover */}
              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-gray-800">{formatCents(item.subtotalCents)}</p>
                <div className="flex gap-1 mt-1 justify-end">
                  <button
                    type="button"
                    onClick={() => toggleItemObs(item.productId)}
                    className="text-xs text-blue-500 hover:text-blue-700"
                    aria-label="Observação"
                    title="Adicionar observação"
                  >
                    {obsExpanded[item.productId] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="text-red-400 hover:text-red-600"
                    aria-label="Remover item"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Campo de observação expandível */}
            {obsExpanded[item.productId] && (
              <div className="mt-1.5">
                <input
                  type="text"
                  value={item.observation ?? ""}
                  onChange={(e) => updateItemObservation(item.productId, e.target.value)}
                  placeholder="ex: sem cebola, bem passado..."
                  className="w-full text-xs px-2 py-1 border border-gray-200 rounded focus:outline-none focus:border-orange-400"
                  maxLength={200}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Observação geral */}
      <div className="px-3 pb-2">
        <Textarea
          value={generalObservation}
          onChange={(e) => setGeneralObservation(e.target.value)}
          placeholder="Observação geral do pedido..."
          className="text-xs resize-none h-12"
          maxLength={500}
        />
      </div>

      {/* Rodapé: total + botões */}
      <div className="px-4 pb-4 border-t pt-3 space-y-2 bg-white">
        {deliveryFeeCents > 0 && (
          <div className="flex justify-between text-xs text-gray-500">
            <span>Taxa de entrega</span>
            <span>{formatCents(deliveryFeeCents)}</span>
          </div>
        )}
        <div className="flex justify-between items-center">
          <span className="text-gray-600 font-medium">Total</span>
          <span className="text-2xl font-black text-gray-900">{formatCents(totalCents())}</span>
        </div>

        <Button
          className="w-full h-12 text-base font-bold bg-orange-500 hover:bg-orange-600"
          disabled={items.length === 0 || !caixaAberto}
          onClick={onFinalize}
          title="F2 — Finalizar pedido"
        >
          Finalizar pedido (F2)
        </Button>

        <Button
          variant="outline"
          className="w-full h-8 text-xs text-gray-500"
          disabled={items.length === 0}
          onClick={clearCart}
          title="F4 — Limpar comanda"
        >
          Limpar comanda (F4)
        </Button>
      </div>

      <CustomerSearch
        open={customerSearchOpen}
        onClose={() => setCustomerSearchOpen(false)}
      />
    </div>
  );
}
