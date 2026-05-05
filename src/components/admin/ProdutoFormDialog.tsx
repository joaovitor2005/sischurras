"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { Produto, Categoria } from "@prisma/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { produtoSchema, type ProdutoInput } from "@/lib/validation/produto";
import { criarProduto, editarProduto } from "@/server/actions/produto";

interface ProdutoFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  produto: (Produto & { categoria: Categoria }) | null;
  categorias: Categoria[];
}

export function ProdutoFormDialog({
  open, onOpenChange, produto, categorias,
}: ProdutoFormDialogProps): React.JSX.Element {
  const [preco, setPreco] = useState(0);
  const [isPending, startTransition] = useTransition();

  const {
    register, handleSubmit, setValue, reset, formState: { errors },
  } = useForm<ProdutoInput>({
    resolver: zodResolver(produtoSchema),
    defaultValues: { disponivel: true, precoCentavos: 0 },
  });

  useEffect(() => {
    if (produto) {
      reset({
        nome: produto.nome,
        descricao: produto.descricao ?? "",
        categoriaId: produto.categoriaId,
        precoCentavos: produto.precoCentavos,
        disponivel: produto.disponivel,
        imagemUrl: produto.imagemUrl ?? "",
      });
      setPreco(produto.precoCentavos);
    } else {
      reset({ disponivel: true, precoCentavos: 0 });
      setPreco(0);
    }
  }, [produto, reset, open]);

  function onSubmit(data: ProdutoInput): void {
    startTransition(async () => {
      const fd = new FormData();
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined) fd.append(k, String(v));
      });

      const result = produto
        ? await editarProduto(produto.id, fd)
        : await criarProduto(fd);

      if (result.success) {
        toast.success(produto ? "Produto atualizado" : "Produto criado");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{produto ? "Editar produto" : "Novo produto"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="nome">Nome *</Label>
            <Input id="nome" {...register("nome")} className="mt-1" />
            {errors.nome && <p className="text-red-500 text-xs mt-1">{errors.nome.message}</p>}
          </div>

          <div>
            <Label htmlFor="descricao">Descrição</Label>
            <Textarea id="descricao" {...register("descricao")} className="mt-1" rows={2} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="categoria">Categoria *</Label>
              <Select
                defaultValue={produto?.categoriaId}
                onValueChange={(v) => setValue("categoriaId", v)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.categoriaId && (
                <p className="text-red-500 text-xs mt-1">{errors.categoriaId.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="preco">Preço *</Label>
              <MoneyInput
                id="preco"
                value={preco}
                onChange={(cents) => {
                  setPreco(cents);
                  setValue("precoCentavos", cents);
                }}
                className="mt-1"
              />
              {errors.precoCentavos && (
                <p className="text-red-500 text-xs mt-1">{errors.precoCentavos.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="disponivel"
              defaultChecked={produto?.disponivel ?? true}
              onCheckedChange={(v) => setValue("disponivel", !!v)}
            />
            <Label htmlFor="disponivel" className="cursor-pointer">Disponível no PDV</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {produto ? "Salvar" : "Criar produto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
