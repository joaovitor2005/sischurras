"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Printer, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { PrintLayout, triggerPrint } from "@/components/shared/PrintLayout";
import { usePDVStore } from "@/stores/pdv";
import { criarPedido } from "@/server/actions/pedido";
import { formatCents, calculateChange, coversTotal } from "@/lib/money";
import { paymentMethodLabel } from "@/lib/utils";
import type { PedidoComDetalhes, PaymentMethod } from "@/types";
import { OrderType } from "@prisma/client";

const PAYMENT_METHODS: PaymentMethod[] = ["DINHEIRO", "PIX", "CARTAO_DEBITO", "CARTAO_CREDITO"];

interface PaymentEntry {
  metodo: PaymentMethod;
  valorCentavos: number;
}

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  atendenteId: string;
}

export function PaymentModal({ open, onOpenChange, atendenteId }: PaymentModalProps): React.JSX.Element {
  const [payments, setPayments] = useState<PaymentEntry[]>([{ metodo: "DINHEIRO", valorCentavos: 0 }]);
  const [completedOrder, setCompletedOrder] = useState<PedidoComDetalhes | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    items, orderType, tableNumber, clientId, deliveryFeeCents, generalObservation,
    totalCents, clearCart,
  } = usePDVStore();

  const total = totalCents();
  const totalPaid = payments.reduce((sum, p) => sum + p.valorCentavos, 0);
  const remaining = total - totalPaid;
  const isFullyPaid = totalPaid >= total;

  // Troco para dinheiro
  const cashPayment = payments.find((p) => p.metodo === "DINHEIRO");
  const change = cashPayment ? calculateChange(cashPayment.valorCentavos, total - (totalPaid - cashPayment.valorCentavos)) : 0;

  function addPayment(): void {
    setPayments((prev) => [...prev, { metodo: "PIX", valorCentavos: 0 }]);
  }

  function removePayment(index: number): void {
    setPayments((prev) => prev.filter((_, i) => i !== index));
  }

  function updatePayment(index: number, field: keyof PaymentEntry, value: unknown): void {
    setPayments((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  }

  function handleSetExactAmount(): void {
    setPayments([{ metodo: payments[0]?.metodo ?? "DINHEIRO", valorCentavos: total }]);
  }

  function handleConfirm(): void {
    if (!isFullyPaid) {
      toast.error("O valor pago não cobre o total do pedido.");
      return;
    }

    if (orderType === OrderType.DELIVERY && !clientId) {
      toast.error("Selecione o cliente para pedidos delivery.");
      return;
    }

    if (orderType === OrderType.MESA && !tableNumber) {
      toast.error("Informe o número da mesa.");
      return;
    }

    const payload = {
      tipo: orderType,
      mesa: tableNumber,
      clienteId: clientId,
      taxaEntregaCentavos: deliveryFeeCents,
      observacao: generalObservation,
      itens: items.map((i) => ({
        produtoId: i.productId,
        quantidade: i.quantity,
        precoUnitarioCentavos: i.unitPriceCents,
        observacao: i.observation,
      })),
      pagamentos: payments.map((p) => ({
        metodo: p.metodo,
        valorCentavos: p.valorCentavos,
        trocoCentavos: p.metodo === "DINHEIRO" && change > 0 ? change : 0,
      })),
    };

    startTransition(async () => {
      const result = await criarPedido(payload);
      if (result.success) {
        setCompletedOrder(result.data);
        clearCart();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleClose(): void {
    setCompletedOrder(null);
    setPayments([{ metodo: "DINHEIRO", valorCentavos: 0 }]);
    onOpenChange(false);
  }

  // Tela de sucesso (comprovante)
  if (completedOrder) {
    return (
      <Dialog open={open} onOpenChange={() => handleClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <Check className="w-5 h-5" />
              Pedido #{String(completedOrder.numero).padStart(3, "0")} confirmado!
            </DialogTitle>
          </DialogHeader>

          <div className="py-2 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Total</span>
              <span className="font-bold">{formatCents(completedOrder.totalCentavos)}</span>
            </div>
            {completedOrder.pagamentos.map((p) => (
              <div key={p.id}>
                <div className="flex justify-between">
                  <span className="text-gray-500">{paymentMethodLabel(p.metodo)}</span>
                  <span>{formatCents(p.valorCentavos)}</span>
                </div>
                {p.trocoCentavos > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Troco</span>
                    <span>{formatCents(p.trocoCentavos)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Layout de impressão oculto na tela, visível apenas no print */}
          <PrintLayout pedido={completedOrder} />

          <DialogFooter className="gap-2">
            <Button variant="outline" className="gap-2" onClick={triggerPrint}>
              <Printer className="w-4 h-4" />
              Imprimir comprovante
            </Button>
            <Button onClick={handleClose} className="bg-orange-500 hover:bg-orange-600">
              Novo pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Pagamento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Resumo */}
          <div className="bg-gray-50 rounded-lg p-3 flex justify-between items-center">
            <span className="text-gray-600">Total a pagar</span>
            <span className="text-2xl font-black text-gray-900">{formatCents(total)}</span>
          </div>

          {/* Formas de pagamento */}
          <div className="space-y-2">
            {payments.map((pmt, i) => (
              <div key={i} className="flex gap-2 items-start">
                <Select
                  value={pmt.metodo}
                  onValueChange={(v) => updatePayment(i, "metodo", v as PaymentMethod)}
                >
                  <SelectTrigger className="w-44 shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>{paymentMethodLabel(m)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <MoneyInput
                  value={pmt.valorCentavos}
                  onChange={(c) => updatePayment(i, "valorCentavos", c)}
                />

                {payments.length > 1 && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removePayment(i)}
                    className="shrink-0"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </Button>
                )}
              </div>
            ))}

            <Button variant="outline" size="sm" onClick={addPayment} className="gap-1 text-xs">
              <Plus className="w-3 h-3" /> Dividir pagamento
            </Button>
          </div>

          {/* Status do pagamento */}
          <div className="space-y-1">
            {cashPayment && change > 0 && (
              <div className="flex justify-between text-green-600 font-medium text-sm">
                <span>Troco</span>
                <span>{formatCents(change)}</span>
              </div>
            )}

            {remaining > 0 ? (
              <div className="flex justify-between text-red-500 text-sm">
                <span>Falta</span>
                <span>{formatCents(remaining)}</span>
              </div>
            ) : remaining < 0 ? null : null}

            <Button
              variant="ghost"
              size="sm"
              onClick={handleSetExactAmount}
              className="w-full text-xs text-gray-400 hover:text-gray-600 h-7"
            >
              Usar valor exato ({formatCents(total)})
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancelar</Button>
          <Button
            onClick={handleConfirm}
            disabled={!isFullyPaid || isPending}
            className="bg-green-600 hover:bg-green-700 min-w-32"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Confirmar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
