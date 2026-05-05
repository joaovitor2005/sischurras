import { z } from "zod";

export const produtoSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100),
  descricao: z.string().max(500).optional().or(z.literal("")),
  categoriaId: z.string().cuid("Categoria inválida"),
  precoCentavos: z
    .number({ invalid_type_error: "Preço inválido" })
    .int("Preço deve ser inteiro (em centavos)")
    .positive("Preço deve ser maior que zero"),
  disponivel: z.boolean().default(true),
  imagemUrl: z.string().url("URL inválida").optional().or(z.literal("")),
});

export const categoriaSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(50),
  ordem: z.number().int().nonnegative().default(0),
  ativa: z.boolean().default(true),
});

export type ProdutoInput = z.infer<typeof produtoSchema>;
export type CategoriaInput = z.infer<typeof categoriaSchema>;
