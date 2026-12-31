import { Component, Input, OnChanges } from '@angular/core';
import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { fmtEUR } from '../../obra-format';

@Component({
  selector: 'app-obra-financial-summary',
  templateUrl: './obra-financial-summary.component.html',
  styleUrls: ['./obra-financial-summary.component.scss']
})
export class ObraFinancialSummaryComponent implements OnChanges {

  @Input() details!: ConstructionDetails;
  @Input() constructionId!: number;

  readonly fmtEUR = fmtEUR;

  kpis: { label: string; icon: string; value: string; accent: string; sub: string }[] = [];
  execSegments: { label: string; value: number; color: string; pct: number }[] = [];
  execOver = 0;

  ngOnChanges(): void {
    const d = this.details;
    this.execOver = Math.max(0, d.invoicedNetValue - d.initialBudget);
    this.kpis = this.buildKpis(d);
    this.execSegments = this.buildSegments(d);
  }

  private buildKpis(d: ConstructionDetails) {
    const pctFaturado = Math.round((d.invoicedNetValue / d.initialBudget) * 100);
    const pctPago = d.invoicedNetValue ? Math.round((d.paymentValue / d.invoicedNetValue) * 100) : 0;
    return [
      { label: 'Orçamento',    icon: 'pi pi-wallet',        value: fmtEUR(d.initialBudget), accent: 'oklch(0.85 0.07 250)', sub: 'valor adjudicado' },
      { label: 'Faturado',     icon: 'pi pi-file',          value: fmtEUR(d.invoicedNetValue),  accent: 'oklch(0.65 0.13 250)', sub: `${pctFaturado}% do orçamentado` },
      { label: 'Pago',         icon: 'pi pi-check-circle',  value: fmtEUR(d.paymentValue),      accent: 'oklch(0.5 0.13 155)',  sub: `${pctPago}% do faturado` },
      { label: 'Custos reais', icon: 'pi pi-chart-bar',     value: fmtEUR(d.costValueWorks),    accent: 'oklch(0.62 0.18 25)',  sub: 'acumulado' },
      { label: 'Lucro',        icon: 'pi pi-euro',          value: fmtEUR(d.profit),       accent: 'oklch(0.55 0.15 75)',  sub: `margem ${((d.profit / d.initialBudget) * 100).toFixed(1)}%` },
    ];
  }

  private buildSegments(d: ConstructionDetails) {
    const paid = d.paymentValue;
    const unpaid = d.invoicedNetValue - d.paymentValue;
    const toInvoice = Math.max(0, d.initialBudget - d.invoicedNetValue);
    const max = Math.max(d.initialBudget, d.invoicedNetValue) || 1;
    return [
      { label: 'Pago', value: paid, color: 'oklch(0.5 0.13 155)', pct: (paid / max) * 100 },
      { label: 'Faturado não pago', value: unpaid, color: 'oklch(0.65 0.13 250)', pct: (unpaid / max) * 100 },
      { label: 'Por faturar', value: toInvoice, color: 'oklch(0.92 0.03 250)', pct: (toInvoice / max) * 100 },
    ];
  }
}
