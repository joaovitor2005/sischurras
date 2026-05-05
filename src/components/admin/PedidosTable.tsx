"use client";

import { useState, useTransition, useMemo } from "react";
import { toast } from "sonner";
import { Search, Eye, XCircle, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge, TypeBadge, PaymentBadge } from "@/components/shared/StatusBadge";
import { formatCents } from "@/lib/money";
import { formatDateTime, orderTypeLabel } from "@/lib/utils";
import { cancelarPedido } from "@/server/actions/pedido";
import type { OrderStatus, OrderType, PaymentMethod } from "@/types";

interface ItemPedido {
  id: string;
  produtoId: string;
  quantidade: number;
  precoUnitarioCentavos: number;
  subtotalCentavos: number;
  observacao: string | null;
  produto: { nome: string };
}

interface Pagamento {
  id: string;
  metodo: PaymentMethod;
  valorCentavos: number;
}

interface PedidoRow {
  id: string;
  numero: number;
  tipo: OrderType;
  mesa: number | null;
  status: OrderStatus;
  totalCentavos: number;
  taxaEntregaCentavos: number;
  observacao: string | null;
  motivoCancelamento: string | null;
  createdAt: Date | string;
  itens: ItemPedido[];
  pagamentos: Pagamento[];
  atendente: { id: string; nome: string };
  cliente: { id: string; nome: string } | null;
}

interface PedidosTableProps {
  pedidos: PedidoRow[];
  atendentes: { id: string; nome: string }[];
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "TODOS", label: "Todos os status" },
  { value: "ABERTO", label: "Aberto" },
  { value: "EM_PREPARO", label: "Em Preparo" },
  { value: "PRONTO", label: "Pronto" },
  { value: "ENTREGUE", label: "Entregue" },
  { value: "CANCELADO", label: "Cancelado" },
];

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "TODOS", label: "Todos os tipos" },
  { value: "BALCAO", label: "Balcão" },
  { value: "DELIVERY", label: "Delivery" },
  { value: "MESA", label: "Mesa" },
];

function OrderDetailModal({
  pedido,
  onClose,
}: {
  pedido: PedidoRow;
  onClose: () => void;
}): React.JSX.Element {
  const tipoLabel =
    pedido.tipo === "MESA" && pedido.mesa
      ? `Mesa ${pedido.mesa}`
      : orderTypeLabel(pedido.tipo);

  function handlePrint(): void {
    window.print();
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pedido #{String(pedido.numero).padStart(3, "0")}</DialogTitle>
          <DialogDescription>
            {formatDateTime(pedido.createdAt)} · {tipoLabel} · {pedido.atendente.nome}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={pedido.status} />
            <TypeBadge type={pedido.tipo} />
            {pedido.cliente && (
              <span className="text-sm text-gray-600">Cliente: {pedido.cliente.nome}</span>
            )}
          </div>

          {/* Itens */}
          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Itens</h4>
            <div className="space-y-2">
              {pedido.itens.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <div className="flex-1">
                    <span className="font-medium">
                      {item.quantidade}x {item.produto.nome}
                    </span>
                    {item.observacao && (
                      <p className="text-xs text-orange-600 mt-0.5">Obs: {item.observacao}</p>
                    )}
                  </div>
                  <span className="text-gray-700 ml-4 whitespace-nowrap">
                    {formatCents(item.subtotalCentavos)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Taxa de entrega */}
          {pedido.taxaEntregaCentavos > 0 && (
            <div className="flex justify-between text-sm text-gray-600">
              <span>Taxa de entrega</span>
              <span>{formatCents(pedido.taxaEntregaCentavos)}</span>
            </div>
          )}

          {/* Total */}
          <div className="flex justify-between font-bold border-t pt-2">
            <span>Total</span>
            <span>{formatCents(pedido.totalCentavos)}</span>
          </div>

          {/* Pagamentos */}
          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Pagamentos</h4>
            <div className="space-y-1">
              {pedido.pagamentos.map((pag) => (
                <div key={pag.id} className="flex items-center justify-between text-sm">
                  <PaymentBadge method={pag.metodo} />
                  <span className="text-gray-700">{formatCents(pag.valorCentavos)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Observação */}
          {pedido.observacao && (
            <div>
              <h4 className="font-semibold text-sm text-gray-700 mb-1">Observação</h4>
              <p className="text-sm text-gray-600 bg-gray-50 border rounded p-2">{pedido.observacao}</p>
            </div>
          )}

          {/* Motivo cancelamento */}
          {pedido.motivoCancelamento && (
            <div>
              <h4 className="font-semibold text-sm text-red-600 mb-1">Motivo do cancelamento</h4>
              <p className="text-sm text-gray-600 bg-red-50 border border-red-100 rounded p-2">
                {pedido.motivoCancelamento}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handlePrint} className="mr-auto">
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
          <Button onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PedidosTable({ pedidos, atendentes }: PedidosTableProps): React.JSX.Element {
  const [isPending, startTransition] = useTransition();

  // Filters
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("TODOS");
  const [filterType, setFilterType] = useState("TODOS");
  const [filterAtendente, setFilterAtendente] = useState("TODOS");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");

  // Detail modal
  const [detailPedido, setDetailPedido] = useState<PedidoRow | null>(null);

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState<PedidoRow | null>(null);
  const [cancelMotivo, setCancelMotivo] = useState("");

  const filtered = useMemo(() => {
    return pedidos.filter((p) => {
      if (filterStatus !== "TODOS" && p.status !== filterStatus) return false;
      if (filterType !== "TODOS" && p.tipo !== filterType) return false;
      if (filterAtendente !== "TODOS" && p.atendente.id !== filterAtendente) return false;
      if (filterStart) {
        const start = new Date(filterStart);
        start.setHours(0, 0, 0, 0);
        if (new Date(p.createdAt) < start) return false;
      }
      if (filterEnd) {
        const end = new Date(filterEnd);
        end.setHours(23, 59, 59, 999);
        if (new Date(p.createdAt) > end) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNum = String(p.numero).includes(q);
        const matchCliente = p.cliente?.nome.toLowerCase().includes(q) ?? false;
        const matchAtendente = p.atendente.nome.toLowerCase().includes(q);
        if (!matchNum && !matchCliente && !matchAtendente) return false;
      }
      return true;
    });
  }, [pedidos, filterStatus, filterType, filterAtendente, filterStart, filterEnd, search]);

  function handleCancel(): void {
    if (!cancelTarget) return;
    if (!cancelMotivo.trim()) {
      toast.error("Informe o motivo do cancelamento");
      return;
    }
    startTransition(async () => {
      const fd = new FormData();
      fd.set("pedidoId", cancelTarget.id);
      fd.set("motivo", cancelMotivo.trim());
      const result = await cancelarPedido(fd);
      if (!result.success) {
        toast.error(result.error);
      } else {
        toast.success(result.message ?? "Pedido cancelado");
        setCancelTarget(null);
        setCancelMotivo("");
      }
    });
  }

  function canCancel(status: OrderStatus): boolean {
    return status !== "CANCELADO" && status !== "ENTREGUE";
  }

  return (
    <>
      {/* Filter bar */}
      <div className="bg-white border rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Buscar #pedido, cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div>
            <Input
              type="date"
              value={filterStart}
              onChange={(e) => setFilterStart(e.target.value)}
              title="Data inicial"
            />
          </div>
          <div>
            <Input
              type="date"
              value={filterEnd}
              onChange={(e) => setFilterEnd(e.target.value)}
              title="Data final"
            />
          </div>
          <div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="max-w-xs">
            <Select value={filterAtendente} onValueChange={setFilterAtendente}>
              <SelectTrigger>
                <SelectValue placeholder="Atendente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os atendentes</SelectItem>
                {atendentes.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <span className="text-sm text-gray-500">
            {filtered.length} pedido{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">#</TableHead>
              <TableHead>Horário</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Atendente</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  Nenhum pedido encontrado
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((pedido) => (
                <TableRow
                  key={pedido.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => setDetailPedido(pedido)}
                >
                  <TableCell className="font-mono font-bold text-gray-700">
                    #{String(pedido.numero).padStart(3, "0")}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {formatDateTime(pedido.createdAt)}
                  </TableCell>
                  <TableCell>
                    <TypeBadge type={pedido.tipo} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={pedido.status} />
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {pedido.atendente.nome}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCents(pedido.totalCentavos)}
                  </TableCell>
                  <TableCell>
                    <div
                      className="flex items-center justify-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailPedido(pedido)}
                        aria-label="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.print()}
                        aria-label="Imprimir"
                      >
                        <Printer className="h-4 w-4" />
                      </Button>
                      {canCancel(pedido.status) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => { setCancelTarget(pedido); setCancelMotivo(""); }}
                          disabled={isPending}
                          aria-label="Cancelar pedido"
                          className="text-red-500 hover:text-red-600"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Order detail modal */}
      {detailPedido && (
        <OrderDetailModal
          pedido={detailPedido}
          onClose={() => setDetailPedido(null)}
        />
      )}

      {/* Cancel dialog */}
      <Dialog open={!!cancelTarget} onOpenChange={(open) => { if (!open) { setCancelTarget(null); setCancelMotivo(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Cancelar pedido #{cancelTarget ? String(cancelTarget.numero).padStart(3, "0") : ""}</DialogTitle>
            <DialogDescription>
              Informe o motivo do cancelamento. Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="motivo-cancel">Motivo *</Label>
              <Textarea
                id="motivo-cancel"
                value={cancelMotivo}
                onChange={(e) => setCancelMotivo(e.target.value)}
                placeholder="Descreva o motivo do cancelamento..."
                rows={3}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCancelTarget(null); setCancelMotivo(""); }} disabled={isPending}>
              <X className="h-4 w-4 mr-1" />
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={isPending || !cancelMotivo.trim()}
            >
              Cancelar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
