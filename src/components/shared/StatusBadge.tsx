import { Badge } from "@/components/ui/badge";
import { orderStatusLabel, paymentMethodLabel, orderTypeLabel } from "@/lib/utils";
import type { OrderStatus, PaymentMethod, OrderType } from "@/types";

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusVariant: Record<OrderStatus, "default" | "warning" | "success" | "destructive" | "info" | "secondary"> = {
  ABERTO: "info",
  EM_PREPARO: "warning",
  PRONTO: "success",
  ENTREGUE: "secondary",
  CANCELADO: "destructive",
};

export function StatusBadge({ status }: StatusBadgeProps): React.JSX.Element {
  return (
    <Badge variant={statusVariant[status]}>{orderStatusLabel(status)}</Badge>
  );
}

export function PaymentBadge({ method }: { method: PaymentMethod }): React.JSX.Element {
  const variants: Record<PaymentMethod, "default" | "success" | "info" | "secondary"> = {
    DINHEIRO: "success",
    PIX: "info",
    CARTAO_CREDITO: "default",
    CARTAO_DEBITO: "secondary",
  };
  return <Badge variant={variants[method]}>{paymentMethodLabel(method)}</Badge>;
}

export function TypeBadge({ type }: { type: OrderType }): React.JSX.Element {
  const variants: Record<OrderType, "default" | "warning" | "info"> = {
    BALCAO: "default",
    DELIVERY: "warning",
    MESA: "info",
  };
  return <Badge variant={variants[type]}>{orderTypeLabel(type)}</Badge>;
}
