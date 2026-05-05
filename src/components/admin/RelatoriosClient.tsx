"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, Legend, ResponsiveContainer,
} from "recharts";
import { Download, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCents } from "@/lib/money";
import { formatDate, paymentMethodLabel, orderTypeLabel } from "@/lib/utils";
import type { RelatorioVendas } from "@/server/services/relatorio";

const PIE_COLORS = ["#f97316", "#3b82f6", "#10b981", "#8b5cf6", "#ec4899"];

interface RelatoriosClientProps {
  relatorio: RelatorioVendas;
}

export function RelatoriosClient({ relatorio }: RelatoriosClientProps): React.JSX.Element {
  const router = useRouter();
  const [inicio, setInicio] = useState(
    relatorio.periodo.inicio.toISOString().slice(0, 10)
  );
  const [fim, setFim] = useState(
    relatorio.periodo.fim.toISOString().slice(0, 10)
  );

  function handleFilter(): void {
    router.push(`/admin/relatorios?inicio=${inicio}&fim=${fim}`);
  }

  function handlePrint(): void {
    window.print();
  }

  // Dados para o gráfico de barras (por dia)
  const barData = relatorio.porDia.map((d) => ({
    data: formatDate(d.data),
    total: d.total / 100,
    pedidos: d.quantidade,
  }));

  // Dados para o gráfico de pizza (por método de pagamento)
  const pieData = Object.entries(relatorio.porPagamento).map(([metodo, v]) => ({
    name: paymentMethodLabel(metodo),
    value: v.total,
  }));

  return (
    <div className="space-y-6">
      {/* Filtro de período */}
      <Card className="no-print">
        <CardContent className="pt-4">
          <div className="flex items-end gap-3 flex-wrap">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Data inicial</label>
              <input
                type="date"
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
                className="h-9 px-3 rounded-md border border-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Data final</label>
              <input
                type="date"
                value={fim}
                onChange={(e) => setFim(e.target.value)}
                className="h-9 px-3 rounded-md border border-input text-sm"
              />
            </div>
            <Button onClick={handleFilter} className="gap-2">
              <Search className="w-4 h-4" />
              Filtrar
            </Button>
            <Button variant="outline" onClick={handlePrint} className="gap-2 ml-auto">
              <Download className="w-4 h-4" />
              Imprimir relatório
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Período */}
      <div className="text-sm text-gray-500">
        Período: <strong>{formatDate(relatorio.periodo.inicio)}</strong> a{" "}
        <strong>{formatDate(relatorio.periodo.fim)}</strong>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard label="Vendas brutas" value={formatCents(relatorio.totalBruto)} />
        <SummaryCard label="Vendas líquidas" value={formatCents(relatorio.totalLiquido)} />
        <SummaryCard label="Pedidos concluídos" value={String(relatorio.quantidadePedidos)} />
        <SummaryCard label="Ticket médio" value={formatCents(relatorio.ticketMedio)} />
        <SummaryCard
          label="Pedidos cancelados"
          value={String(relatorio.pedidosCancelados)}
          variant="destructive"
        />
        <SummaryCard
          label="Valor cancelado"
          value={formatCents(relatorio.valorCancelado)}
          variant="destructive"
        />
        {Object.entries(relatorio.porTipo).map(([tipo, v]) => (
          <SummaryCard
            key={tipo}
            label={`Pedidos ${orderTypeLabel(tipo)}`}
            value={`${v.quantidade} — ${formatCents(v.total)}`}
          />
        ))}
      </div>

      {/* Gráfico de vendas por dia */}
      {barData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vendas por dia</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="data" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) =>
                    new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(v as number)
                  }
                />
                <Tooltip
                  formatter={(v: number) =>
                    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v)
                  }
                />
                <Bar dataKey="total" fill="#f97316" radius={[4, 4, 0, 0]} name="Vendas" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formas de pagamento */}
        {pieData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Formas de pagamento</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Top produtos */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Produtos mais vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            {relatorio.topProdutos.length === 0 ? (
              <p className="text-sm text-gray-400">Nenhum produto vendido no período.</p>
            ) : (
              <div className="space-y-2">
                {relatorio.topProdutos.map((p, i) => (
                  <div key={p.produtoId} className="flex items-center gap-3 text-sm">
                    <span className="w-5 text-center text-gray-400 font-bold">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{p.nome}</p>
                    </div>
                    <span className="text-gray-500">{p.quantidade}x</span>
                    <span className="font-semibold">{formatCents(p.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top atendentes */}
      {relatorio.topAtendentes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Desempenho por atendente</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left pb-2 font-medium text-gray-600">Atendente</th>
                  <th className="text-right pb-2 font-medium text-gray-600">Pedidos</th>
                  <th className="text-right pb-2 font-medium text-gray-600">Total vendido</th>
                  <th className="text-right pb-2 font-medium text-gray-600">Ticket médio</th>
                </tr>
              </thead>
              <tbody>
                {relatorio.topAtendentes.map((a) => (
                  <tr key={a.atendenteId} className="border-b last:border-0">
                    <td className="py-2 font-medium">{a.nome}</td>
                    <td className="py-2 text-right">{a.pedidos}</td>
                    <td className="py-2 text-right">{formatCents(a.total)}</td>
                    <td className="py-2 text-right">
                      {formatCents(a.pedidos > 0 ? Math.round(a.total / a.pedidos) : 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Detalhamento por forma de pagamento */}
      {Object.keys(relatorio.porPagamento).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fechamento por método de pagamento</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left pb-2 font-medium text-gray-600">Método</th>
                  <th className="text-right pb-2 font-medium text-gray-600">Transações</th>
                  <th className="text-right pb-2 font-medium text-gray-600">Total</th>
                  <th className="text-right pb-2 font-medium text-gray-600">%</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(relatorio.porPagamento).map(([metodo, v]) => (
                  <tr key={metodo} className="border-b last:border-0">
                    <td className="py-2">
                      <Badge variant="secondary">{paymentMethodLabel(metodo)}</Badge>
                    </td>
                    <td className="py-2 text-right">{v.quantidade}</td>
                    <td className="py-2 text-right font-semibold">{formatCents(v.total)}</td>
                    <td className="py-2 text-right text-gray-500">
                      {relatorio.totalLiquido > 0
                        ? ((v.total / relatorio.totalLiquido) * 100).toFixed(1) + "%"
                        : "—"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-bold">
                  <td className="py-2">Total</td>
                  <td className="py-2 text-right">
                    {Object.values(relatorio.porPagamento).reduce((s, v) => s + v.quantidade, 0)}
                  </td>
                  <td className="py-2 text-right">{formatCents(relatorio.totalLiquido)}</td>
                  <td className="py-2 text-right">100%</td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SummaryCard({
  label, value, variant,
}: {
  label: string;
  value: string;
  variant?: "destructive";
}): React.JSX.Element {
  return (
    <Card className={variant === "destructive" ? "border-red-100" : undefined}>
      <CardContent className="pt-4 pb-3">
        <p className="text-xs text-gray-500">{label}</p>
        <p className={`text-xl font-bold mt-0.5 ${variant === "destructive" ? "text-red-600" : "text-gray-900"}`}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
