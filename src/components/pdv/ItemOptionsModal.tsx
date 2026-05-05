"use client";

import { useState } from "react";
import type { Produto } from "@prisma/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { usePDVStore } from "@/stores/pdv";
import { formatCents } from "@/lib/money";
import { Minus, Plus } from "lucide-react";

interface ItemOptionsModalProps {
  produto: Produto;
  open: boolean;
  onClose: () => void;
}

export function ItemOptionsModal({ produto, open, onClose }: ItemOptionsModalProps): React.JSX.Element {
  const [quantity, setQuantity] = useState(1);
  const [observation, setObservation] = useState("");
  const addItemWithOptions = usePDVStore((s) => s.addItemWithOptions);

  function handleAdd(): void {
    addItemWithOptions(produto, quantity, observation || undefined);
    onClose();
    setQuantity(1);
    setObservation("");
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">{produto.nome}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Preço unitário</span>
            <span className="font-bold text-orange-600">
              {formatCents(produto.precoCentavos)}
            </span>
          </div>

          {/* Quantidade */}
          <div>
            <Label className="text-sm">Quantidade</Label>
            <div className="flex items-center gap-3 mt-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="text-xl font-bold w-8 text-center">{quantity}</span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setQuantity((q) => q + 1)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Observação */}
          <div>
            <Label htmlFor="obs-item" className="text-sm">
              Observação (opcional)
            </Label>
            <Textarea
              id="obs-item"
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="ex: sem cebola, bem passado..."
              className="mt-1 text-sm resize-none"
              rows={2}
              maxLength={200}
            />
          </div>

          <div className="flex justify-between text-sm font-medium">
            <span>Subtotal</span>
            <span className="text-orange-600">
              {formatCents(produto.precoCentavos * quantity)}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleAdd}>
            Adicionar à comanda
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
