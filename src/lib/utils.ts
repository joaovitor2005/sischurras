import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Formata data no padrão BR: "01/01/2024 14:30" */
export function formatDateTime(date: Date | string): string {
  return format(new Date(date), "dd/MM/yyyy HH:mm", { locale: ptBR });
}

/** Formata só a data: "01/01/2024" */
export function formatDate(date: Date | string): string {
  return format(new Date(date), "dd/MM/yyyy", { locale: ptBR });
}

/** Formata só o horário: "14:30" */
export function formatTime(date: Date | string): string {
  return format(new Date(date), "HH:mm", { locale: ptBR });
}

/** Tempo relativo: "há 5 minutos" */
export function timeAgo(date: Date | string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: ptBR });
}

/** Minutos desde uma data */
export function minutesSince(date: Date | string): number {
  return Math.floor((Date.now() - new Date(date).getTime()) / 60000);
}

/** Formata CPF: "12345678901" → "123.456.789-01" */
export function formatCPF(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

/** Remove formatação do CPF */
export function unformatCPF(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

/** Formata telefone: "92999999999" → "(92) 99999-9999" */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11) {
    return digits.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  }
  return digits.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
}

/** Gera número sequencial do pedido baseado na data de hoje */
export async function getNextOrderNumber(prisma: {
  pedido: {
    count: (args: { where: { createdAt: { gte: Date; lt: Date } } }) => Promise<number>;
  };
}): Promise<number> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const count = await prisma.pedido.count({
    where: {
      createdAt: {
        gte: today,
        lt: tomorrow,
      },
    },
  });

  return count + 1;
}

/** Trunca texto com reticências */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

/** Iniciais do nome para avatar */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

/** Label do tipo de pedido em PT-BR */
export function orderTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    BALCAO: "Balcão",
    DELIVERY: "Delivery",
    MESA: "Mesa",
  };
  return labels[type] ?? type;
}

/** Label do status do pedido em PT-BR */
export function orderStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    ABERTO: "Aberto",
    EM_PREPARO: "Em Preparo",
    PRONTO: "Pronto",
    ENTREGUE: "Entregue",
    CANCELADO: "Cancelado",
  };
  return labels[status] ?? status;
}

/** Label do método de pagamento em PT-BR */
export function paymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    DINHEIRO: "Dinheiro",
    CARTAO_CREDITO: "Cartão de Crédito",
    CARTAO_DEBITO: "Cartão de Débito",
    PIX: "PIX",
  };
  return labels[method] ?? method;
}
