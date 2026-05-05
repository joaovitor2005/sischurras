"use client";

import { useState, useTransition, useMemo } from "react";
import { toast } from "sonner";
import { Search, Pencil, ShieldOff } from "lucide-react";
import type { Cliente } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatCPF, formatPhone, formatDate } from "@/lib/utils";
import { anonimizarCliente, editarCliente } from "@/server/actions/cliente";

interface ClientesListProps {
  clientes: Cliente[];
}

interface ClienteFormState {
  nome: string;
  cpf: string;
  telefone: string;
  rua: string;
  numero: string;
  bairro: string;
  complemento: string;
  referencia: string;
  consentimento: boolean;
}

function defaultForm(cliente?: Cliente): ClienteFormState {
  return {
    nome: cliente?.nome ?? "",
    cpf: cliente?.cpf ?? "",
    telefone: cliente?.telefone ?? "",
    rua: cliente?.rua ?? "",
    numero: cliente?.numero ?? "",
    bairro: cliente?.bairro ?? "",
    complemento: cliente?.complemento ?? "",
    referencia: cliente?.referencia ?? "",
    consentimento: cliente?.consentimento ?? false,
  };
}

interface ClienteFormDialogProps {
  open: boolean;
  onClose: () => void;
  cliente: Cliente;
  onSave: (updated: Cliente) => void;
  isPending: boolean;
}

function ClienteFormDialog({ open, onClose, cliente, onSave, isPending }: ClienteFormDialogProps): React.JSX.Element {
  const [form, setForm] = useState<ClienteFormState>(() => defaultForm(cliente));
  const [transition, startTransition] = useTransition();

  function set(field: keyof ClienteFormState, value: string | boolean): void {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit(): void {
    if (!form.nome.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }
    startTransition(async () => {
      const fd = new FormData();
      fd.set("nome", form.nome.trim());
      if (form.cpf) fd.set("cpf", form.cpf.replace(/\D/g, ""));
      if (form.telefone) fd.set("telefone", form.telefone.replace(/\D/g, ""));
      if (form.rua) fd.set("rua", form.rua);
      if (form.numero) fd.set("numero", form.numero);
      if (form.bairro) fd.set("bairro", form.bairro);
      if (form.complemento) fd.set("complemento", form.complemento);
      if (form.referencia) fd.set("referencia", form.referencia);
      fd.set("consentimento", String(form.consentimento));

      const result = await editarCliente(cliente.id, fd);
      if (!result.success) {
        toast.error(result.error);
      } else {
        onSave(result.data);
        toast.success("Cliente atualizado");
        onClose();
      }
    });
  }

  const loading = isPending || transition;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar cliente</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="c-nome">Nome *</Label>
              <Input id="c-nome" value={form.nome} onChange={(e) => set("nome", e.target.value)} placeholder="Nome completo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-cpf">CPF</Label>
              <Input id="c-cpf" value={form.cpf} onChange={(e) => set("cpf", e.target.value)} placeholder="000.000.000-00" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-tel">Telefone</Label>
              <Input id="c-tel" value={form.telefone} onChange={(e) => set("telefone", e.target.value)} placeholder="(92) 99999-9999" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-rua">Rua</Label>
              <Input id="c-rua" value={form.rua} onChange={(e) => set("rua", e.target.value)} placeholder="Rua/Avenida" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-numero">Número</Label>
              <Input id="c-numero" value={form.numero} onChange={(e) => set("numero", e.target.value)} placeholder="Nº" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-bairro">Bairro</Label>
              <Input id="c-bairro" value={form.bairro} onChange={(e) => set("bairro", e.target.value)} placeholder="Bairro" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-comp">Complemento</Label>
              <Input id="c-comp" value={form.complemento} onChange={(e) => set("complemento", e.target.value)} placeholder="Apto, bloco..." />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="c-ref">Referência</Label>
              <Input id="c-ref" value={form.referencia} onChange={(e) => set("referencia", e.target.value)} placeholder="Perto de..." />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="c-consent"
                type="checkbox"
                checked={form.consentimento}
                onChange={(e) => set("consentimento", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="c-consent" className="font-normal">
                Cliente consentiu com uso dos dados (LGPD)
              </Label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={loading}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ClientesList({ clientes: initialClientes }: ClientesListProps): React.JSX.Element {
  const [clientes, setClientes] = useState<Cliente[]>(initialClientes);
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [editTarget, setEditTarget] = useState<Cliente | null>(null);
  const [anonTarget, setAnonTarget] = useState<Cliente | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return clientes;
    const q = search.toLowerCase().replace(/\D/g, "") || search.toLowerCase();
    return clientes.filter((c) => {
      const nameMatch = c.nome.toLowerCase().includes(search.toLowerCase());
      const cpfMatch = c.cpf ? c.cpf.replace(/\D/g, "").includes(q) : false;
      const telMatch = c.telefone ? c.telefone.replace(/\D/g, "").includes(q) : false;
      return nameMatch || cpfMatch || telMatch;
    });
  }, [clientes, search]);

  function handleSave(updated: Cliente): void {
    setClientes((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function handleAnonimizar(): void {
    if (!anonTarget) return;
    const id = anonTarget.id;
    startTransition(async () => {
      const result = await anonimizarCliente(id);
      if (!result.success) {
        toast.error(result.error);
      } else {
        setClientes((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  nome: "Cliente Anonimizado",
                  cpf: null,
                  telefone: null,
                  rua: null,
                  numero: null,
                  bairro: null,
                  complemento: null,
                  referencia: null,
                  consentimento: false,
                  anonimizado: true,
                }
              : c
          )
        );
        toast.success(result.message ?? "Cliente anonimizado");
        setAnonTarget(null);
      }
    });
  }

  return (
    <>
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="Buscar por nome, CPF ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Cidade / Bairro</TableHead>
              <TableHead>Cadastro</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  {search ? "Nenhum cliente encontrado para a busca" : "Nenhum cliente cadastrado"}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((cliente) => (
                <TableRow key={cliente.id}>
                  <TableCell className="font-medium">
                    {cliente.anonimizado ? (
                      <span className="text-gray-400 italic">{cliente.nome}</span>
                    ) : (
                      cliente.nome
                    )}
                  </TableCell>
                  <TableCell className="text-gray-600 text-sm">
                    {cliente.cpf ? formatCPF(cliente.cpf) : <span className="text-gray-300">—</span>}
                  </TableCell>
                  <TableCell className="text-gray-600 text-sm">
                    {cliente.telefone ? formatPhone(cliente.telefone) : <span className="text-gray-300">—</span>}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {cliente.bairro ? (
                      <span>Manaus / {cliente.bairro}</span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {formatDate(cliente.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {!cliente.anonimizado && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditTarget(cliente)}
                            disabled={isPending}
                            aria-label="Editar cliente"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setAnonTarget(cliente)}
                            disabled={isPending}
                            aria-label="Anonimizar dados (LGPD)"
                            className="text-orange-500 hover:text-orange-600"
                          >
                            <ShieldOff className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog: editar cliente */}
      {editTarget && (
        <ClienteFormDialog
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          cliente={editTarget}
          onSave={handleSave}
          isPending={isPending}
        />
      )}

      {/* AlertDialog: confirmar anonimização */}
      <AlertDialog open={!!anonTarget} onOpenChange={(open) => { if (!open) setAnonTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Anonimizar dados (LGPD)?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação irá apagar permanentemente todos os dados pessoais de{" "}
              <strong>{anonTarget?.nome}</strong> (CPF, telefone, endereço), em conformidade com a
              LGPD. O histórico de pedidos é mantido de forma anonimizada.
              <br />
              <br />
              <span className="text-red-600 font-medium">Esta ação não pode ser desfeita.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setAnonTarget(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-orange-500 text-white hover:bg-orange-600"
              onClick={handleAnonimizar}
            >
              Anonimizar dados
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
