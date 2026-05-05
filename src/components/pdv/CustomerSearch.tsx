"use client";

import { useState, useTransition } from "react";
import { Search, Plus, UserCircle } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { usePDVStore } from "@/stores/pdv";
import { buscarClientes, criarCliente } from "@/server/actions/cliente";
import { formatPhone } from "@/lib/utils";
import type { Cliente } from "@prisma/client";
import { toast } from "sonner";

interface CustomerSearchProps {
  open: boolean;
  onClose: () => void;
}

export function CustomerSearch({ open, onClose }: CustomerSearchProps): React.JSX.Element {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Cliente[]>([]);
  const [searching, setSearching] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newNome, setNewNome] = useState("");
  const [newTelefone, setNewTelefone] = useState("");
  const [newConsentimento, setNewConsentimento] = useState(false);
  const [, startTransition] = useTransition();

  const setClient = usePDVStore((s) => s.setClient);

  async function handleSearch(q: string): Promise<void> {
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const data = await buscarClientes(q);
      setResults(data);
    } finally {
      setSearching(false);
    }
  }

  function handleSelect(cliente: Cliente): void {
    setClient(cliente.id, cliente.nome);
    onClose();
    setQuery("");
    setResults([]);
  }

  function handleCreateNew(): void {
    if (!newNome.trim()) { toast.error("Informe o nome do cliente"); return; }
    if (!newConsentimento) { toast.error("O cliente deve consentir com o armazenamento dos dados"); return; }

    startTransition(async () => {
      const fd = new FormData();
      fd.append("nome", newNome);
      fd.append("telefone", newTelefone);
      fd.append("consentimento", "true");

      const result = await criarCliente(fd);
      if (result.success) {
        handleSelect(result.data);
        toast.success("Cliente cadastrado!");
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Selecionar cliente</DialogTitle>
        </DialogHeader>

        {!showNew ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Buscar por nome, CPF ou telefone..."
                className="pl-9"
                autoFocus
              />
            </div>

            {searching && <p className="text-sm text-gray-400 text-center py-2">Buscando...</p>}

            <div className="space-y-1 max-h-48 overflow-auto">
              {results.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelect(c)}
                  className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-orange-50 transition-colors"
                >
                  <UserCircle className="w-5 h-5 text-gray-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{c.nome}</p>
                    {c.telefone && (
                      <p className="text-xs text-gray-500">{formatPhone(c.telefone)}</p>
                    )}
                    {c.bairro && (
                      <p className="text-xs text-gray-400">{c.bairro}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              className="w-full gap-2 text-sm"
              onClick={() => setShowNew(true)}
            >
              <Plus className="w-4 h-4" />
              Cadastrar novo cliente
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="cn-nome">Nome *</Label>
              <Input
                id="cn-nome"
                value={newNome}
                onChange={(e) => setNewNome(e.target.value)}
                className="mt-1"
                autoFocus
              />
            </div>
            <div>
              <Label htmlFor="cn-tel">Telefone</Label>
              <Input
                id="cn-tel"
                value={newTelefone}
                onChange={(e) => setNewTelefone(e.target.value)}
                placeholder="(92) 9 9999-9999"
                className="mt-1"
              />
            </div>
            <div className="flex items-start gap-2">
              <Checkbox
                id="cn-consent"
                checked={newConsentimento}
                onCheckedChange={(v) => setNewConsentimento(!!v)}
              />
              <Label htmlFor="cn-consent" className="text-xs leading-tight cursor-pointer">
                O cliente consente com o armazenamento de seus dados para fins de atendimento
                (LGPD)
              </Label>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowNew(false)} className="flex-1">
                Voltar
              </Button>
              <Button onClick={handleCreateNew} className="flex-1">
                Cadastrar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
