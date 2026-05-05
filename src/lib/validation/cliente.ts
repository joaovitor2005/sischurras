import { z } from "zod";

const cpfSchema = z
  .string()
  .optional()
  .transform((v) => (v ? v.replace(/\D/g, "") : undefined))
  .refine((v) => !v || v.length === 11, "CPF deve ter 11 dígitos")
  .refine((v) => {
    if (!v) return true;
    // Valida dígitos verificadores do CPF
    if (/^(\d)\1+$/.test(v)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(v[i]) * (10 - i);
    let rest = (sum * 10) % 11;
    if (rest === 10 || rest === 11) rest = 0;
    if (rest !== parseInt(v[9])) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(v[i]) * (11 - i);
    rest = (sum * 10) % 11;
    if (rest === 10 || rest === 11) rest = 0;
    return rest === parseInt(v[10]);
  }, "CPF inválido");

export const clienteSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100),
  cpf: cpfSchema,
  telefone: z
    .string()
    .optional()
    .transform((v) => (v ? v.replace(/\D/g, "") : undefined))
    .refine((v) => !v || (v.length >= 10 && v.length <= 11), "Telefone inválido"),
  rua: z.string().max(200).optional().or(z.literal("")),
  numero: z.string().max(20).optional().or(z.literal("")),
  bairro: z.string().max(100).optional().or(z.literal("")),
  complemento: z.string().max(200).optional().or(z.literal("")),
  referencia: z.string().max(300).optional().or(z.literal("")),
  consentimento: z.boolean(),
});

export type ClienteInput = z.infer<typeof clienteSchema>;
