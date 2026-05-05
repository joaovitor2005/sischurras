"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Flame, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validation/auth";
import { trocarSenha } from "@/server/actions/auth";

export default function PrimeiroAcessoPage(): React.JSX.Element {
  const router = useRouter();
  const { update } = useSession();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema) });

  async function onSubmit(data: ChangePasswordInput): Promise<void> {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("currentPassword", data.currentPassword);
      fd.append("newPassword", data.newPassword);
      fd.append("confirmPassword", data.confirmPassword);

      const result = await trocarSenha(fd);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Senha alterada com sucesso! Redirecionando...");
      await update({ primeiroLogin: false });
      router.push("/");
    } catch {
      toast.error("Erro ao alterar senha. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-red-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center mb-3">
            <Lock className="w-7 h-7 text-orange-500" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Troca de senha obrigatória</h1>
          <p className="text-sm text-gray-500 mt-1 text-center">
            Por segurança, defina uma nova senha para continuar.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {(["currentPassword", "newPassword", "confirmPassword"] as const).map((field) => {
            const labels: Record<typeof field, string> = {
              currentPassword: "Senha atual",
              newPassword: "Nova senha",
              confirmPassword: "Confirme a nova senha",
            };
            return (
              <div key={field}>
                <label htmlFor={field} className="block text-sm font-medium text-gray-700 mb-1">
                  {labels[field]}
                </label>
                <input
                  id={field}
                  type="password"
                  {...register(field)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                  disabled={loading}
                />
                {errors[field] && (
                  <p className="text-red-500 text-xs mt-1">{errors[field]?.message}</p>
                )}
              </div>
            );
          })}

          <p className="text-xs text-gray-500">
            A senha deve ter mínimo 8 caracteres, uma letra maiúscula e um número.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Salvando..." : "Definir nova senha"}
          </button>
        </form>
      </div>
    </div>
  );
}
