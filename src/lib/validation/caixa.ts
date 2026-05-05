import { z } from "zod";

export const abrirCaixaSchema = z.object({
  valorAberturaCentavos: z
    .number({ invalid_type_error: "Valor inválido" })
    .int()
    .nonnegative("O valor de abertura não pode ser negativo"),
  observacao: z.string().max(500).optional().or(z.literal("")),
});

export const fecharCaixaSchema = z.object({
  caixaId: z.string().cuid("ID de caixa inválido"),
  valorFechamentoCentavos: z
    .number({ invalid_type_error: "Valor inválido" })
    .int()
    .nonnegative("O valor de fechamento não pode ser negativo"),
  observacao: z.string().max(500).optional().or(z.literal("")),
});

export const movimentacaoSchema = z.object({
  caixaId: z.string().cuid("ID de caixa inválido"),
  tipo: z.enum(["SUPRIMENTO", "SANGRIA"], { errorMap: () => ({ message: "Tipo inválido" }) }),
  valorCentavos: z
    .number({ invalid_type_error: "Valor inválido" })
    .int()
    .positive("O valor deve ser maior que zero"),
  motivo: z.string().min(3, "Informe o motivo (mínimo 3 caracteres)").max(300),
});

export type AbrirCaixaInput = z.infer<typeof abrirCaixaSchema>;
export type FecharCaixaInput = z.infer<typeof fecharCaixaSchema>;
export type MovimentacaoInput = z.infer<typeof movimentacaoSchema>;
