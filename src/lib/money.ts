// Todos os valores monetários são armazenados em centavos (Int).
// Nunca usar Float para dinheiro — evita erros de ponto flutuante.

const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
});

/** Formata centavos para exibição: 1050 → "R$ 10,50" */
export function formatCents(cents: number): string {
  return BRL.format(cents / 100);
}

/** Converte reais (string BR) para centavos: "10,50" → 1050 */
export function parseBRLToCents(value: string): number {
  const cleaned = value.replace(/[R$\s.]/g, "").replace(",", ".");
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) return 0;
  return Math.round(parsed * 100);
}

/** Converte número decimal para centavos: 10.5 → 1050 */
export function toCents(reais: number): number {
  return Math.round(reais * 100);
}

/** Converte centavos para decimal: 1050 → 10.5 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/** Soma segura de centavos (evita problemas com float) */
export function addCents(...values: number[]): number {
  return values.reduce((acc, v) => acc + Math.round(v), 0);
}

/** Multiplica centavos por quantidade inteira */
export function multiplyCents(cents: number, quantity: number): number {
  return Math.round(cents) * Math.round(quantity);
}

/** Calcula troco: recebido - total (retorna 0 se negativo) */
export function calculateChange(receivedCents: number, totalCents: number): number {
  const change = receivedCents - totalCents;
  return change > 0 ? change : 0;
}

/** Verifica se o valor recebido cobre o total */
export function coversTotal(receivedCents: number, totalCents: number): boolean {
  return receivedCents >= totalCents;
}

/** Formata centavos para input (sem símbolo): 1050 → "10,50" */
export function formatCentsInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
