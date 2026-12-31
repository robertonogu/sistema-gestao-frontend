export interface CostTotals {
  materials: number;
  labor: number;
  externalServices: number;
  indirect: number;
  subtotal: number;
}

export function fmtEUR(n: number): string {
  const value = n || 0;
  const abs = Math.abs(value).toLocaleString('pt-PT', { maximumFractionDigits: 0 });
  return (value < 0 ? '-' : '') + abs + ' €';
}
