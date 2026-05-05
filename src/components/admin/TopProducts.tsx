import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCents } from "@/lib/money";

interface TopProductsProps {
  products: Array<{ productId: string; productName: string; quantity: number; totalCents: number }>;
}

export function TopProducts({ products }: TopProductsProps): React.JSX.Element {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Top produtos do mês</CardTitle>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <p className="text-sm text-gray-400">Nenhuma venda registrada este mês.</p>
        ) : (
          <div className="space-y-3">
            {products.map((p, i) => (
              <div key={p.productId} className="flex items-center gap-3">
                <span className="text-lg font-bold text-gray-300 w-5 text-center">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.productName}</p>
                  <p className="text-xs text-gray-500">{p.quantity} unidades</p>
                </div>
                <span className="text-sm font-semibold text-gray-700">
                  {formatCents(p.totalCents)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
