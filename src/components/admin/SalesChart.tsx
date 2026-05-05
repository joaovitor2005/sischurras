"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { fromCents } from "@/lib/money";

interface SalesChartProps {
  data: Array<{ date: string; totalCents: number; count: number }>;
}

export function SalesChart({ data }: SalesChartProps): React.JSX.Element {
  const chartData = data.map((d) => ({
    date: formatDate(d.date),
    total: fromCents(d.totalCents),
    pedidos: d.count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Vendas — últimos 7 dias</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis
              tick={{ fontSize: 11 }}
              tickFormatter={(v) =>
                new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(v as number)
              }
            />
            <Tooltip
              formatter={(value: number) =>
                new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value)
              }
            />
            <Bar dataKey="total" fill="#f97316" radius={[4, 4, 0, 0]} name="Vendas" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
