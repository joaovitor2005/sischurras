"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Plus, Pencil, KeyRound, UserCheck, UserX } from "lucide-react";
import type { User } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { formatDateTime } from "@/lib/utils";
import { criarUsuario, editarUsuario, redefinirSenhaUsuario } from "@/server/actions/usuario";

interface UsuariosListProps {
  usuarios: User[];
}

const roleLabels: Record<string, string> = {
  ADMIN: "Administrador",
  ATENDENTE: "Atendente",
};

interface UserFormState {
  nome: string;
  email: string;
  role: string;
  ativo: boolean;
}

const defaultForm: UserFormState = {
  nome: "",
  email: "",
  role: "ATENDENTE",
  ativo: true,
};

export function UsuariosList({ usuarios: initialUsuarios }: UsuariosListProps): React.JSX.Element {
  const { data: session } = useSession();
  const [usuarios, setUsuarios] = useState<User[]>(initialUsuarios);
  const [isPending, startTransition] = useTransition();

  // Form dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UserFormState>(defaultForm);

  // Deactivate confirm
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);

  // Temp password dialog
  const [tempPassword, setTempPassword] = useState<{ nome: string; senha: string } | null>(null);

  function openCreate(): void {
    setEditingId(null);
    setForm(defaultForm);
    setFormOpen(true);
  }

  function openEdit(user: User): void {
    setEditingId(user.id);
    setForm({
      nome: user.nome,
      email: user.email,
      role: user.role,
      ativo: user.ativo,
    });
    setFormOpen(true);
  }

  function handleFormSubmit(): void {
    if (!form.nome.trim() || !form.email.trim()) {
      toast.error("Nome e e-mail são obrigatórios");
      return;
    }

    // If trying to deactivate self
    if (editingId && editingId === session?.user.id && !form.ativo) {
      toast.error("Você não pode desativar sua própria conta");
      return;
    }

    startTransition(async () => {
      const fd = new FormData();
      fd.set("nome", form.nome.trim());
      fd.set("email", form.email.trim());
      fd.set("role", form.role);

      if (editingId) {
        fd.set("id", editingId);
        fd.set("ativo", String(form.ativo));
        const result = await editarUsuario(fd);
        if (!result.success) {
          toast.error(result.error);
        } else {
          setUsuarios((prev) =>
            prev.map((u) => (u.id === editingId ? result.data : u))
          );
          toast.success("Usuário atualizado");
          setFormOpen(false);
        }
      } else {
        const result = await criarUsuario(fd);
        if (!result.success) {
          toast.error(result.error);
        } else {
          // result.data.senhaHash aqui contém a senha temporária em texto
          const senha = result.data.senhaHash;
          setUsuarios((prev) => [...prev, result.data]);
          setTempPassword({ nome: result.data.nome, senha });
          toast.success("Usuário criado");
          setFormOpen(false);
        }
      }
    });
  }

  function handleResetPassword(user: User): void {
    startTransition(async () => {
      const result = await redefinirSenhaUsuario(user.id);
      if (!result.success) {
        toast.error(result.error);
      } else {
        setTempPassword({ nome: user.nome, senha: result.data.senha });
      }
    });
  }

  function handleToggleActive(user: User): void {
    if (user.id === session?.user.id && user.ativo) {
      setDeactivateTarget(user);
      return;
    }
    performToggle(user);
  }

  function performToggle(user: User): void {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", user.id);
      fd.set("nome", user.nome);
      fd.set("email", user.email);
      fd.set("role", user.role);
      fd.set("ativo", String(!user.ativo));
      const result = await editarUsuario(fd);
      if (!result.success) {
        toast.error(result.error);
      } else {
        setUsuarios((prev) => prev.map((u) => (u.id === user.id ? result.data : u)));
        toast.success(result.data.ativo ? "Usuário ativado" : "Usuário desativado");
        setDeactivateTarget(null);
      }
    });
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate} disabled={isPending}>
          <Plus className="h-4 w-4 mr-2" />
          Novo usuário
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Perfil</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Criado em</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usuarios.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  Nenhum usuário cadastrado
                </TableCell>
              </TableRow>
            ) : (
              usuarios.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.nome}
                    {user.id === session?.user.id && (
                      <span className="ml-2 text-xs text-gray-400">(você)</span>
                    )}
                  </TableCell>
                  <TableCell className="text-gray-600">{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
                      {roleLabels[user.role] ?? user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.ativo ? "success" : "destructive"}>
                      {user.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {formatDateTime(user.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(user)}
                        disabled={isPending}
                        aria-label="Editar usuário"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleResetPassword(user)}
                        disabled={isPending}
                        aria-label="Redefinir senha"
                      >
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleActive(user)}
                        disabled={isPending}
                        aria-label={user.ativo ? "Desativar usuário" : "Ativar usuário"}
                        className={user.ativo ? "text-green-600 hover:text-green-700" : "text-gray-400 hover:text-gray-600"}
                      >
                        {user.ativo ? <UserCheck className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog: criar/editar usuário */}
      <Dialog open={formOpen} onOpenChange={(open) => { if (!open) setFormOpen(false); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar usuário" : "Novo usuário"}</DialogTitle>
            {!editingId && (
              <DialogDescription>
                Uma senha temporária será gerada e exibida após a criação.
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="u-nome">Nome completo</Label>
              <Input
                id="u-nome"
                value={form.nome}
                onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
                placeholder="Ex: João Silva"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="u-email">E-mail</Label>
              <Input
                id="u-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="joao@exemplo.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="u-role">Perfil</Label>
              <Select
                value={form.role}
                onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}
              >
                <SelectTrigger id="u-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Administrador</SelectItem>
                  <SelectItem value="ATENDENTE">Atendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editingId && (
              <div className="space-y-2">
                <Label htmlFor="u-ativo">Status</Label>
                <Select
                  value={form.ativo ? "true" : "false"}
                  onValueChange={(v) => setForm((f) => ({ ...f, ativo: v === "true" }))}
                >
                  <SelectTrigger id="u-ativo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Ativo</SelectItem>
                    <SelectItem value="false">Inativo</SelectItem>
                  </SelectContent>
                </Select>
                {editingId === session?.user.id && !form.ativo && (
                  <p className="text-sm text-yellow-600 bg-yellow-50 border border-yellow-200 rounded p-2">
                    Atenção: você está desativando sua própria conta.
                  </p>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={isPending}>
              Cancelar
            </Button>
            <Button onClick={handleFormSubmit} disabled={isPending}>
              {editingId ? "Salvar" : "Criar usuário"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: senha temporária */}
      <Dialog open={!!tempPassword} onOpenChange={(open) => { if (!open) setTempPassword(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Senha temporária</DialogTitle>
            <DialogDescription>
              Anote esta senha e repasse ao usuário. Ela não será exibida novamente.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <p className="text-sm text-gray-600">
              Usuário: <span className="font-medium">{tempPassword?.nome}</span>
            </p>
            <div className="bg-gray-100 border rounded-lg p-4 text-center">
              <span className="font-mono text-xl font-bold tracking-widest text-gray-900">
                {tempPassword?.senha}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              O usuário deverá trocar a senha no primeiro login.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setTempPassword(null)} className="w-full">
              Entendi, fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog: confirmar desativar si mesmo */}
      <AlertDialog open={!!deactivateTarget} onOpenChange={(open) => { if (!open) setDeactivateTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar sua própria conta?</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a desativar sua própria conta. Você não conseguirá mais fazer login
              até que outro administrador reative sua conta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeactivateTarget(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deactivateTarget && performToggle(deactivateTarget)}
            >
              Sim, desativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
