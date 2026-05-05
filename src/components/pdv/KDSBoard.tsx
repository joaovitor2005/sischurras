"use client";

import { useState, useEffect, useCallback, useRef, useTransition } from "react";
import useSWR from "swr";
import {
  ChefHat,
  CheckCircle2,
  PlayCircle,
  Truck,
  RefreshCw,
  Volume2,
  VolumeX,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { minutesSince, formatTime, orderTypeLabel } from "@/lib/utils";
import { avancarStatusPedido } from "@/server/actions/kds";
import type { OrderStatus, OrderType } from "@/types";

interface KDSItem {
  id: string;
  quantidade: number;
  observacao: string | null;
  produto: { nome: string };
}

interface KDSPedido {
  id: string;
  numero: number;
  tipo: OrderType;
  mesa: number | null;
  status: OrderStatus;
  observacao: string | null;
  createdAt: string;
  itens: KDSItem[];
}

interface KDSBoardProps {
  userName: string;
}

const POLL_INTERVAL = 5000;

const fetcher = (url: string): Promise<KDSPedido[]> =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error("Falha ao carregar pedidos");
    return res.json();
  });

function getCardBorderClass(minutes: number): string {
  if (minutes < 10) return "border-green-400";
  if (minutes < 20) return "border-yellow-400";
  return "border-red-500";
}

function getCardBgClass(minutes: number): string {
  if (minutes < 10) return "bg-white";
  if (minutes < 20) return "bg-yellow-50";
  return "bg-red-50";
}

function tipoLabel(pedido: KDSPedido): string {
  if (pedido.tipo === "MESA" && pedido.mesa) return `Mesa ${pedido.mesa}`;
  return orderTypeLabel(pedido.tipo);
}

const STATUS_COLUMNS: { status: OrderStatus; label: string; color: string }[] = [
  { status: "ABERTO", label: "Aguardando", color: "text-blue-600" },
  { status: "EM_PREPARO", label: "Em Preparo", color: "text-yellow-600" },
  { status: "PRONTO", label: "Prontos", color: "text-green-600" },
];

function playBeep(): void {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "square";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Audio API not available
  }
}

interface KDSCardProps {
  pedido: KDSPedido;
  onAdvance: (id: string) => void;
  isLoading: boolean;
}

function KDSCard({ pedido, onAdvance, isLoading }: KDSCardProps): React.JSX.Element {
  const minutes = minutesSince(pedido.createdAt);
  const borderClass = getCardBorderClass(minutes);
  const bgClass = getCardBgClass(minutes);

  const actionLabel =
    pedido.status === "ABERTO"
      ? "Iniciar preparo"
      : pedido.status === "EM_PREPARO"
      ? "Pronto"
      : "Entregue";

  const ActionIcon =
    pedido.status === "ABERTO"
      ? PlayCircle
      : pedido.status === "EM_PREPARO"
      ? CheckCircle2
      : Truck;

  const actionVariant =
    pedido.status === "ABERTO"
      ? "default"
      : pedido.status === "EM_PREPARO"
      ? "success" as any
      : "secondary";

  return (
    <div
      className={cn(
        "rounded-lg border-2 p-4 shadow-sm space-y-3 transition-colors",
        borderClass,
        bgClass
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-2xl font-black text-gray-900">
            #{String(pedido.numero).padStart(3, "0")}
          </span>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Badge variant="outline" className="text-xs">
              {tipoLabel(pedido)}
            </Badge>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Clock className="h-3 w-3" />
              {formatTime(pedido.createdAt)}
            </span>
          </div>
        </div>
        <span
          className={cn(
            "text-xs font-bold px-2 py-1 rounded-full",
            minutes < 10
              ? "bg-green-100 text-green-700"
              : minutes < 20
              ? "bg-yellow-100 text-yellow-700"
              : "bg-red-100 text-red-700"
          )}
        >
          {minutes}min
        </span>
      </div>

      {/* Itens */}
      <ul className="space-y-1">
        {pedido.itens.map((item) => (
          <li key={item.id}>
            <span className="font-semibold text-gray-800">
              {item.quantidade}x {item.produto.nome}
            </span>
            {item.observacao && (
              <p className="text-xs text-red-600 font-bold mt-0.5">
                &#9888; {item.observacao}
              </p>
            )}
          </li>
        ))}
      </ul>

      {/* Observação geral */}
      {pedido.observacao && (
        <p className="text-xs text-orange-600 bg-orange-50 border border-orange-100 rounded p-2">
          Obs: {pedido.observacao}
        </p>
      )}

      {/* Action button */}
      <Button
        variant={actionVariant}
        size="sm"
        className="w-full"
        onClick={() => onAdvance(pedido.id)}
        disabled={isLoading}
        aria-label={`${actionLabel} pedido #${pedido.numero}`}
      >
        <ActionIcon className="h-4 w-4 mr-2" />
        {actionLabel}
      </Button>
    </div>
  );
}

export function KDSBoard({ userName }: KDSBoardProps): React.JSX.Element {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isPending, startTransition] = useTransition();
  const prevCountRef = useRef<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: pedidos, mutate, isLoading } = useSWR<KDSPedido[]>(
    "/api/kds/events",
    fetcher,
    {
      refreshInterval: POLL_INTERVAL,
      revalidateOnFocus: true,
      onSuccess: (data) => {
        setIsRefreshing(false);
        const currentCount = data.filter((p) => p.status === "ABERTO").length;
        if (prevCountRef.current !== null && currentCount > prevCountRef.current && soundEnabled) {
          playBeep();
        }
        prevCountRef.current = currentCount;
      },
      onLoadingSlow: () => setIsRefreshing(true),
    }
  );

  // Visual refresh indicator
  useEffect(() => {
    const id = setInterval(() => setIsRefreshing(true), POLL_INTERVAL);
    return () => clearInterval(id);
  }, []);

  const handleAdvance = useCallback(
    (pedidoId: string) => {
      startTransition(async () => {
        const result = await avancarStatusPedido(pedidoId);
        if (!result.success) {
          // Show inline error without toast import to keep deps minimal
          console.error(result.error);
        }
        await mutate();
      });
    },
    [mutate]
  );

  const activePedidos = pedidos ?? [];
  const columns = STATUS_COLUMNS.map((col) => ({
    ...col,
    pedidos: activePedidos.filter((p) => p.status === col.status),
  }));

  return (
    <div className="flex flex-col h-full">
      {/* KDS Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 text-white shrink-0">
        <div className="flex items-center gap-2">
          <ChefHat className="h-5 w-5 text-orange-400" />
          <span className="font-semibold text-sm">Cozinha</span>
          {userName && (
            <span className="text-xs text-gray-400 hidden sm:inline">· {userName}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <RefreshCw
            className={cn(
              "h-4 w-4 text-gray-400 transition-transform",
              isLoading || isRefreshing ? "animate-spin" : ""
            )}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? "Desativar som" : "Ativar som"}
            className="text-gray-300 hover:text-white hover:bg-gray-700 h-8 px-2"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Columns */}
      <div className="flex-1 overflow-auto p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
          {columns.map((col) => (
            <div key={col.status} className="flex flex-col gap-3">
              {/* Column header */}
              <div className="flex items-center justify-between">
                <h2 className={cn("font-bold text-base", col.color)}>{col.label}</h2>
                <Badge variant="outline" className="text-xs">
                  {col.pedidos.length}
                </Badge>
              </div>

              {/* Cards */}
              <div className="space-y-3 flex-1">
                {col.pedidos.length === 0 ? (
                  <div className="flex items-center justify-center h-32 border-2 border-dashed border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-400">Nenhum pedido</p>
                  </div>
                ) : (
                  col.pedidos.map((pedido) => (
                    <KDSCard
                      key={pedido.id}
                      pedido={pedido}
                      onAdvance={handleAdvance}
                      isLoading={isPending}
                    />
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
