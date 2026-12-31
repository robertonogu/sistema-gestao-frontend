import { Component, Input } from '@angular/core';
import { BudgetItemCostBreakdown } from 'src/app/demo/api/budgetItemCostBreakdown';
import { CostTotals, fmtEUR } from '../../obra-format';

@Component({
  selector: 'app-obra-cost-table',
  templateUrl: './obra-cost-table.component.html',
  styleUrls: ['./obra-cost-table.component.scss']
})
export class ObraCostTableComponent {

  @Input() rows: BudgetItemCostBreakdown[] = [];
  @Input() totals!: CostTotals;

  sharePct(row: { subtotal: number }): number {
    const total = this.totals.subtotal;
    return total > 0 ? Math.min(100, Math.max(0, (row.subtotal / total) * 100)) : 0;
  }

  cell(value: number): string {
    return value ? fmtEUR(value) : '–';
  }
}
