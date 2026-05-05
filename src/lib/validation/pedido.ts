import { z } from "zod";
import { OrderType, PaymentMethod } from "@prisma/client";

export const itemPedidoSchema = z.object({
  produtoId: z.string().cuid("Produto inválido"),
  quantidade: z.number().int().positive("Quantidade deve ser maior que zero"),
  precoUnitarioCentavos: z.number().int().positive("Preço inválido"),
  observacao: z.string().max(200).optional().or(z.literal("")),
});

export const pagamentoSchema = z.object({
  metodo: z.nativeEnum(PaymentMethod, { errorMap: () => ({ message: "Método inválido" }) }),
  valorCentavos: z.number().int().positive("Valor deve ser maior que zero"),
  trocoCentavos: z.number().int().nonnegative().default(0),
});

export const criarPedidoSchema = z
  .object({
    tipo: z.nativeEnum(OrderType, { errorMap: () => ({ message: "Tipo de pedido inválido" }) }),
    mesa: z.number().int().positive().optional(),
    clienteId: z.string().cuid().optional(),
    taxaEntregaCentavos: z.number().int().nonnegative().default(0),
    observacao: z.string().max(500).optional().or(z.literal("")),
    itens: z.array(itemPedidoSchema).min(1, "O pedido deve ter pelo menos 1 item"),
    pagamentos: z.array(pagamentoSchema).min(1, "Informe ao menos uma forma de pagamento"),
  })
  .refine(
    (data) => {
      if (data.tipo === OrderType.MESA && !data.mesa) return false;
      return true;
    },
    { message: "Número da mesa é obrigatório para pedidos do tipo Mesa", path: ["mesa"] }
  )
  .refine(
    (data) => {
      if (data.tipo === OrderType.DELIVERY && !data.clienteId) return false;
      return true;
    },
    { message: "Cliente é obrigatório para pedidos delivery", path: ["clienteId"] }
  );

export const cancelarPedidoSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido"),
  motivo: z.string().min(5, "Informe o motivo do cancelamento (mínimo 5 caracteres)").max(300),
});

export type CriarPedidoInput = z.infer<typeof criarPedidoSchema>;
export type CancelarPedidoInput = z.infer<typeof cancelarPedidoSchema>;
export type PagamentoInput = z.infer<typeof pagamentoSchema>;
export type ItemPedidoInput = z.infer<typeof itemPedidoSchema>;
