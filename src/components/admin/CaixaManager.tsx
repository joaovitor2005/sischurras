"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  LockKeyhole,
  Unlock,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";
import type { Caixa, MovimentacaoCaixa, User as PrismaUser } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { formatCents } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import { abrirCaixa, fecharCaixa, registrarMovimentacao } from "@/server/actions/caixa";

type CaixaComRelacoes = Caixa & {
  abertoPor: Pick<PrismaUser, "id" | "nome">;
  fechadoPor: Pick<PrismaUser, "id" | "nome"> | null;
  movimentacoes: (MovimentacaoCaixa & {
    usuario: Pick<PrismaUser, "id" | "nome">;
  })[];
};

interface CaixaManagerProps {
  caixaAberto: Caixa | null;
  caixasRecentes: CaixaComRelacoes[];
}

export function CaixaManager({ caixaAberto, caixasRecentes }: CaixaManagerProps): React.JSX.Element {
  const [aberturaValor, setAberturaValor] = useState(0);
  const [aberturaObs, setAberturaObs] = useState("");
  const [fechamentoValor, setFechamentoValor] = useState(0);
  const [fechamentoObs, setFechamentoObs] = useState("");
  const [movValor, setMovValor] = useState(0);
  const [movMotivo, setMovMotivo] = useState("");
  const [movTipo, setMovTipo] = useState<"SUPRIMENTO" | "SANGRIA">("SUPRIMENTO");
  const [showMovDialog, setShowMovDialog] = useState(false);
  const [showFecharDialog, setShowFecharDialog] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAbrir(): void {
    startTransition(async () => {
      const fd = new FormData();
      fd.append("valorAberturaCentavos", String(aberturaValor));
      fd.append("observacao", aberturaObs);
      const result = await abrirCaixa(fd);
      if (result.success) {
        toast.success("Caixa aberto com sucesso!");
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleFechar(): void {
    if (!caixaAberto) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.append("caixaId", caixaAberto.id);
      fd.append("valorFechamentoCentavos", String(fechamentoValor));
      fd.append("observacao", fechamentoObs);
      const result = await fecharCaixa(fd);
      if (result.success) {
        toast.success("Caixa fechado com sucesso!");
        setShowFecharDialog(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleMovimentacao(): void {
    if (!caixaAberto) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.append("caixaId", caixaAberto.id);
      fd.append("tipo", movTipo);
      fd.append("valorCentavos", String(movValor));
      fd.append("motivo", movMotivo);
      const result = await registrarMovimentacao(fd);
      if (result.success) {
        toast.success(`${movTipo === "SUPRIMENTO" ? "Suprimento" : "Sangria"} registrado!`);
        setShowMovDialog(false);
        setMovValor(0);
        setMovMotivo("");
      } else {
        toast.error(result.error);
      }
    });
  }

  // ─── Caixa fechado ──────────────────────────────────────────────────────────
  if (!caixaAberto) {
    return (
      <div className="space-y-6">
        <Card className="border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <LockKeyhole className="w-5 h-5 text-orange-500" />
              Abrir Caixa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="valor-abertura">Valor inicial em dinheiro</Label>
              <MoneyInput
                id="valor-abertura"
                value={aberturaValor}
                onChange={setAberturaValor}
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Informe o valor de troco/fundo de caixa que está na gaveta.
              </p>
            </div>
            <div>
              <Label htmlFor="obs-abertura">Observação (opcional)</Label>
              <Textarea
                id="obs-abertura"
                value={aberturaObs}
                onChange={(e) => setAberturaObs(e.target.value)}
                className="mt-1 resize-none"
                rows={2}
              />
            </div>
            <Button onClick={handleAbrir} disabled={isPending} className="w-full gap-2">
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
              Abrir caixa
            </Button>
          </CardContent>
        </Card>

        <HistoricoCaixas caixas={caixasRecentes} />
      </div>
    );
  }

  // ─── Caixa aberto ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Status atual */}
      <Card className="border-green-200 bg-green-50">
        <CardContent className="pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Unlock className="w-5 h-5 text-green-600" />
              <span className="font-semibold text-green-800">Caixa aberto</span>
              <Badge variant="success">Ativo</Badge>
            </div>
            <span className="text-sm text-gray-500">{formatDateTime(caixaAberto.dataAbertura)}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-1.5 text-gray-600">
              <User className="w-4 h-4" />
              Aberto pelo sistema
            </div>
            <div className="flex items-center gap-1.5 text-gray-600">
              <Clock className="w-4 h-4" />
              Fundo inicial: {formatCents(caixaAberto.valorAberturaCentavos)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ações */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1 gap-2 border-green-300 hover:bg-green-50"
          onClick={() => { setMovTipo("SUPRIMENTO"); setShowMovDialog(true); }}
        >
          <ArrowUpCircle className="w-4 h-4 text-green-600" />
          Suprimento
        </Button>
        <Button
          variant="outline"
          className="flex-1 gap-2 border-red-300 hover:bg-red-50"
          onClick={() => { setMovTipo("SANGRIA"); setShowMovDialog(true); }}
        >
          <ArrowDownCircle className="w-4 h-4 text-red-500" />
          Sangria
        </Button>
        <Button
          variant="destructive"
          className="flex-1 gap-2"
          onClick={() => setShowFecharDialog(true)}
        >
          <LockKeyhole className="w-4 h-4" />
          Fechar caixa
        </Button>
      </div>

      {/* Movimentações do caixa atual */}
      <MovimentacoesList caixaId={caixaAberto.id} />

      <HistoricoCaixas caixas={caixasRecentes} />

      {/* Dialog: Suprimento / Sangria */}
      <Dialog open={showMovDialog} onOpenChange={setShowMovDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {movTipo === "SUPRIMENTO" ? (
                <ArrowUpCircle className="w-5 h-5 text-green-600" />
              ) : (
                <ArrowDownCircle className="w-5 h-5 text-red-500" />
              )}
              {movTipo === "SUPRIMENTO" ? "Suprimento de caixa" : "Sangria de caixa"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Valor</Label>
              <MoneyInput value={movValor} onChange={setMovValor} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="mov-motivo">Motivo *</Label>
              <Textarea
                id="mov-motivo"
                value={movMotivo}
                onChange={(e) => setMovMotivo(e.target.value)}
                className="mt-1 resize-none"
                rows={2}
                placeholder={movTipo === "SUPRIMENTO" ? "ex: reforço de troco" : "ex: pagamento de fornecedor"}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMovDialog(false)}>Cancelar</Button>
            <Button onClick={handleMovimentacao} disabled={isPending || movValor === 0 || !movMotivo.trim()}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Fechar caixa */}
      <Dialog open={showFecharDialog} onOpenChange={setShowFecharDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LockKeyhole className="w-5 h-5" />
              Fechar caixa
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-500">
              Informe o valor físico contado na gaveta no momento do fechamento.
            </p>
            <div>
              <Label>Valor contado em dinheiro</Label>
              <MoneyInput value={fechamentoValor} onChange={setFechamentoValor} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="obs-fechamento">Observação (opcional)</Label>
              <Textarea
                id="obs-fechamento"
                value={fechamentoObs}
                onChange={(e) => setFechamentoObs(e.target.value)}
                className="mt-1 resize-none"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFecharDialog(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleFechar} disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Fechar caixa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MovimentacoesList({ caixaId }: { caixaId: string }): React.JSX.Element {
  // Busca via revalidation automática do Next.js — dados já vêm do servidor
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Movimentações do turno</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-gray-400 italic">
          As movimentações aparecerão aqui após suprimentos ou sangrias.
        </p>
      </CardContent>
    </Card>
  );
}

function HistoricoCaixas({ caixas }: { caixas: CaixaComRelacoes[] }): React.JSX.Element {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (caixas.length === 0) return <></>;

  const fechados = caixas.filter((c) => c.dataFechamento);
  if (fechados.length === 0) return <></>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Histórico de caixas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {fechados.map((caixa) => (
          <div key={caixa.id} className="border rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandedId(expandedId === caixa.id ? null : caixa.id)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors"
            >
              <div>
                <p className="text-sm font-medium">
                  {formatDateTime(caixa.dataAbertura)}
                </p>
                <p className="text-xs text-gray-500">
                  {caixa.abertoPor.nome} — Fechamento:{" "}
                  {caixa.valorFechamentoCentavos != null
                    ? formatCents(caixa.valorFechamentoCentavos)
                    : "—"}
                </p>
              </div>
              {expandedId === caixa.id ? (
                <ChevronUp className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              )}
            </button>

            {expandedId === caixa.id && (
              <div className="px-4 pb-3 border-t bg-gray-50 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Abertura</span>
                  <span>{formatCents(caixa.valorAberturaCentavos)}</span>
                </div>
                {caixa.movimentacoes.map((mov) => (
                  <div key={mov.id} className="flex justify-between">
                    <span className={mov.tipo === "SUPRIMENTO" ? "text-green-600" : "text-red-500"}>
                      {mov.tipo === "SUPRIMENTO" ? "+" : "-"} {mov.motivo}
                    </span>
                    <span>{formatCents(mov.valorCentavos)}</span>
                  </div>
                ))}
                {caixa.dataFechamento && (
                  <div className="flex justify-between font-medium border-t pt-1 mt-1">
                    <span>Fechado em</span>
                    <span>{formatDateTime(caixa.dataFechamento)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
