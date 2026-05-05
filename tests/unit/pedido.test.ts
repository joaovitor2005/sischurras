import { describe, it, expect } from "vitest";
import { multiplyCents, addCents, coversTotal, calculateChange } from "@/lib/money";

// Simula a lógica de criação de pedido do servidor

interface CartItem {
  productId: string;
  quantity: number;
  unitPriceCents: number;
}

function calculateOrderTotal(items: CartItem[], deliveryFeeCents: number): number {
  const itemsTotal = addCents(...items.map((i) => multiplyCents(i.unitPriceCents, i.quantity)));
  return itemsTotal + deliveryFeeCents;
}

function validatePayments(
  payments: Array<{ valorCentavos: number }>,
  totalCents: number
): boolean {
  const totalPaid = addCents(...payments.map((p) => p.valorCentavos));
  return coversTotal(totalPaid, totalCents);
}

describe("Cálculo de total do pedido", () => {
  it("calcula total simples sem taxa de entrega", () => {
    const items: CartItem[] = [
      { productId: "1", quantity: 3, unitPriceCents: 500 },
      { productId: "2", quantity: 1, unitPriceCents: 1200 },
    ];
    expect(calculateOrderTotal(items, 0)).toBe(2700);
  });

  it("inclui taxa de entrega no total", () => {
    const items: CartItem[] = [
      { productId: "1", quantity: 2, unitPriceCents: 500 },
    ];
    expect(calculateOrderTotal(items, 500)).toBe(1500);
  });

  it("calcula combo do Paulinho corretamente", () => {
    const items: CartItem[] = [
      { productId: "combo", quantity: 1, unitPriceCents: 3500 },
    ];
    expect(calculateOrderTotal(items, 0)).toBe(3500);
  });

  it("retorna 0 para pedido vazio", () => {
    expect(calculateOrderTotal([], 0)).toBe(0);
  });
});

describe("Validação de pagamento", () => {
  it("aceita pagamento exato", () => {
    const payments = [{ valorCentavos: 2700 }];
    expect(validatePayments(payments, 2700)).toBe(true);
  });

  it("aceita pagamento em excesso (troco)", () => {
    const payments = [{ valorCentavos: 5000 }];
    expect(validatePayments(payments, 2700)).toBe(true);
  });

  it("rejeita pagamento insuficiente", () => {
    const payments = [{ valorCentavos: 2000 }];
    expect(validatePayments(payments, 2700)).toBe(false);
  });

  it("aceita pagamento dividido que cobre o total", () => {
    const payments = [
      { valorCentavos: 1500 },
      { valorCentavos: 1200 },
    ];
    expect(validatePayments(payments, 2700)).toBe(true);
  });

  it("rejeita pagamento dividido insuficiente", () => {
    const payments = [
      { valorCentavos: 1000 },
      { valorCentavos: 1000 },
    ];
    expect(validatePayments(payments, 2700)).toBe(false);
  });
});

describe("Cálculo de troco", () => {
  it("calcula troco corretamente", () => {
    expect(calculateChange(5000, 2700)).toBe(2300);
  });

  it("troco zero para pagamento exato", () => {
    expect(calculateChange(2700, 2700)).toBe(0);
  });

  it("troco correto para notas redondas", () => {
    // Paga R$ 50,00 para uma conta de R$ 27,00
    expect(calculateChange(5000, 2700)).toBe(2300);
  });
});
