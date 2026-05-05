import { TrendingUp, ShoppingCart, Clock, CreditCard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents } from "@/lib/money";
import { paymentMethodLabel, orderStatusLabel } from "@/lib/utils";
import type { DashboardMetrics } from "@/types";

interface DashboardCardsProps {
  metrics: DashboardMetrics;
}

export function DashboardCards({ metrics }: DashboardCardsProps): React.JSX.Element {
  const activeOrders =
    (metrics.ordersByStatus.ABERTO ?? 0) +
    (metrics.ordersByStatus.EM_PREPARO ?? 0) +
    (metrics.ordersByStatus.PRONTO ?? 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <MetricCard
        label="Vendas hoje"
        value={formatCents(metrics.salesToday.totalCents)}
        sub={`${metrics.salesToday.count} pedido${metrics.salesToday.count !== 1 ? "s" : ""}`}
        icon={<TrendingUp className="w-5 h-5 text-green-600" />}
        color="bg-green-50"
      />
      <MetricCard
        label="Ticket médio hoje"
        value={formatCents(metrics.averageTicketToday)}
        sub="por pedido"
        icon={<ShoppingCart className="w-5 h-5 text-blue-600" />}
        color="bg-blue-50"
      />
      <MetricCard
        label="Pedidos ativos"
        value={String(activeOrders)}
        sub={activeOrders === 0 ? "Tudo tranquilo" : "em andamento"}
        icon={<Clock className="w-5 h-5 text-orange-600" />}
        color="bg-orange-50"
      />
      <MetricCard
        label="Pagamento mais usado"
        value={metrics.topPaymentMethodToday ? paymentMethodLabel(metrics.topPaymentMethodToday) : "—"}
        sub="hoje"
        icon={<CreditCard className="w-5 h-5 text-purple-600" />}
        color="bg-purple-50"
      />
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  icon,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  color: string;
}): React.JSX.Element {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
          </div>
          <div className={`p-2.5 rounded-xl ${color}`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}
