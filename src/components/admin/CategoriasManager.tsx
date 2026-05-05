"use client";

import { useState, useTransition } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { GripVertical, Plus, Pencil, Check, X, Power, PowerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  reordenarCategorias,
  toggleCategoriaAtiva,
  criarCategoria,
  editarCategoria,
} from "@/server/actions/categoria";

interface CategoriaComCount {
  id: string;
  nome: string;
  ordem: number;
  ativa: boolean;
  _count: { produtos: number };
}

interface CategoriasManagerProps {
  categorias: CategoriaComCount[];
}

interface SortableItemProps {
  categoria: CategoriaComCount;
  onToggle: (id: string) => void;
  onEdit: (categoria: CategoriaComCount) => void;
  isLoading: boolean;
}

function SortableItem({ categoria, onToggle, onEdit, isLoading }: SortableItemProps): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: categoria.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 p-4 bg-white border rounded-lg shadow-sm",
        isDragging && "opacity-50 shadow-lg z-50",
        !categoria.ativa && "opacity-60"
      )}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 touch-none"
        aria-label="Arrastar para reordenar"
      >
        <GripVertical className="h-5 w-5" />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={cn("font-medium text-gray-900", !categoria.ativa && "line-through text-gray-400")}>
            {categoria.nome}
          </span>
          {!categoria.ativa && (
            <Badge variant="secondary" className="text-xs">
              Inativa
            </Badge>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-0.5">
          {categoria._count.produtos} produto{categoria._count.produtos !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(categoria)}
          disabled={isLoading}
          aria-label={`Editar categoria ${categoria.nome}`}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onToggle(categoria.id)}
          disabled={isLoading}
          aria-label={categoria.ativa ? "Desativar categoria" : "Ativar categoria"}
          className={categoria.ativa ? "text-green-600 hover:text-green-700" : "text-gray-400 hover:text-gray-600"}
        >
          {categoria.ativa ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}

export function CategoriasManager({ categorias: initialCategorias }: CategoriasManagerProps): React.JSX.Element {
  const [items, setItems] = useState<CategoriaComCount[]>(initialCategorias);
  const [isPending, startTransition] = useTransition();
  const [editTarget, setEditTarget] = useState<CategoriaComCount | null>(null);
  const [editName, setEditName] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent): void {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    const reordered = arrayMove(items, oldIndex, newIndex);
    setItems(reordered);

    startTransition(async () => {
      const result = await reordenarCategorias(reordered.map((i) => i.id));
      if (!result.success) {
        toast.error(result.error);
        setItems(items);
      } else {
        toast.success("Ordem atualizada");
      }
    });
  }

  function handleToggle(id: string): void {
    startTransition(async () => {
      const result = await toggleCategoriaAtiva(id);
      if (!result.success) {
        toast.error(result.error);
      } else {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ativa: result.data.ativa } : item
          )
        );
        toast.success(result.data.ativa ? "Categoria ativada" : "Categoria desativada");
      }
    });
  }

  function openEdit(categoria: CategoriaComCount): void {
    setEditTarget(categoria);
    setEditName(categoria.nome);
  }

  function handleEditSubmit(): void {
    if (!editTarget) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error("Nome é obrigatório");
      return;
    }

    startTransition(async () => {
      const fd = new FormData();
      fd.set("nome", trimmed);
      fd.set("ordem", String(editTarget.ordem));
      fd.set("ativa", String(editTarget.ativa));
      const result = await editarCategoria(editTarget.id, fd);
      if (!result.success) {
        toast.error(result.error);
      } else {
        setItems((prev) =>
          prev.map((item) =>
            item.id === editTarget.id ? { ...item, nome: result.data.nome } : item
          )
        );
        toast.success("Categoria atualizada");
        setEditTarget(null);
      }
    });
  }

  function handleCreateSubmit(): void {
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.error("Nome é obrigatório");
      return;
    }

    startTransition(async () => {
      const fd = new FormData();
      fd.set("nome", trimmed);
      fd.set("ordem", String(items.length));
      fd.set("ativa", "true");
      const result = await criarCategoria(fd);
      if (!result.success) {
        toast.error(result.error);
      } else {
        setItems((prev) => [
          ...prev,
          { ...result.data, _count: { produtos: 0 } },
        ]);
        toast.success("Categoria criada");
        setNewName("");
        setIsCreateOpen(false);
      }
    });
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setIsCreateOpen(true)} disabled={isPending}>
          <Plus className="h-4 w-4 mr-2" />
          Nova categoria
        </Button>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            Nenhuma categoria cadastrada. Crie uma para começar.
          </CardContent>
        </Card>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {items.map((categoria) => (
                <SortableItem
                  key={categoria.id}
                  categoria={categoria}
                  onToggle={handleToggle}
                  onEdit={openEdit}
                  isLoading={isPending}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Dialog: editar categoria */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar categoria</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-nome">Nome</Label>
              <Input
                id="edit-nome"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleEditSubmit(); }}
                placeholder="Nome da categoria"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)} disabled={isPending}>
              <X className="h-4 w-4 mr-1" />
              Cancelar
            </Button>
            <Button onClick={handleEditSubmit} disabled={isPending}>
              <Check className="h-4 w-4 mr-1" />
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: nova categoria */}
      <Dialog open={isCreateOpen} onOpenChange={(open) => { if (!open) { setIsCreateOpen(false); setNewName(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nova categoria</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="new-nome">Nome</Label>
              <Input
                id="new-nome"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleCreateSubmit(); }}
                placeholder="Ex: Carnes, Bebidas..."
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); setNewName(""); }} disabled={isPending}>
              Cancelar
            </Button>
            <Button onClick={handleCreateSubmit} disabled={isPending}>
              <Plus className="h-4 w-4 mr-1" />
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
