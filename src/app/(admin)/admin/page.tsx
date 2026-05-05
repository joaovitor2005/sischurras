import { getDashboardMetrics } from "@/server/services/dashboard";
import { DashboardCards } from "@/components/admin/DashboardCards";
import { SalesChart } from "@/components/admin/SalesChart";
import { TopProducts } from "@/components/admin/TopProducts";

export const dynamic = "force-dynamic";

export default async function DashboardPage(): Promise<React.JSX.Element> {
  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral do estabelecimento</p>
      </div>

      <DashboardCards metrics={metrics} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SalesChart data={metrics.salesLast7Days} />
        </div>
        <div>
          <TopProducts products={metrics.topProductsMonth} />
        </div>
      </div>
    </div>
  );
}
