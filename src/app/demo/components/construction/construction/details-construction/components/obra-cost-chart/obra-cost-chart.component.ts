import { Component, HostListener, Input, OnChanges } from '@angular/core';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { CostTotals } from '../../obra-format';

@Component({
  selector: 'app-obra-cost-chart',
  templateUrl: './obra-cost-chart.component.html',
  styleUrls: ['./obra-cost-chart.component.scss']
})
export class ObraCostChartComponent implements OnChanges {

  @Input() totals!: CostTotals;

  costCategoryData: any;
  costCategoryOptions: any;
  costCategoryPlugins = [ChartDataLabels];

  private compactChart = false;

  ngOnChanges(): void {
    try {
      this.buildCostCategoryChart();
    } catch (e) {
      console.error('Erro ao montar o gráfico de custos', e);
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    const compact = this.isCompactViewport();
    if (compact !== this.compactChart) this.buildCostCategoryChart();
  }

  private isCompactViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  private buildCostCategoryChart(): void {
    this.compactChart = this.isCompactViewport();
    const compact = this.compactChart;
    const documentStyle = getComputedStyle(document.documentElement);
    const totals = this.totals;
    const categories = [
      { label: 'Materiais', value: totals.materials },
      { label: 'Mão de Obra', value: totals.labor },
      { label: 'Serviços Externos', value: totals.externalServices },
      { label: 'Custos Indiretos', value: totals.indirect },
    ];
    const total = categories.reduce((sum, c) => sum + c.value, 0);
    const pct = (value: number) => total ? Math.round((value / total) * 1000) / 10 : 0;
    const eur = (value: number) => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(value);

    this.costCategoryData = total === 0 ? null : {
      labels: categories.map(c => c.label),
      datasets: [{
        data: categories.map(c => c.value),
        backgroundColor: ['--primary-700', '--primary-500', '--primary-300', '--primary-100'].map(v => documentStyle.getPropertyValue(v)),
        hoverBackgroundColor: ['--primary-600', '--primary-400', '--primary-200', '--primary-50'].map(v => documentStyle.getPropertyValue(v)),
      }],
    };

    const textColor = documentStyle.getPropertyValue('--text-color');

    this.costCategoryOptions = {
      animation: { duration: 0 },
      maintainAspectRatio: false,
      layout: { padding: compact ? { top: 8, bottom: 8, left: 8, right: 8 } : { top: 40, bottom: 40, left: 130, right: 130 } },
      plugins: {
        datalabels: compact ? {
          color: '#ffffff',
          font: { weight: 600, size: 11 },
          display: (context: any) => pct(context.dataset.data[context.dataIndex]) >= 6,
          formatter: (value: number) => `${pct(value)}%`,
        } : {
          anchor: 'end',
          align: 'end',
          offset: 6,
          color: textColor,
          textAlign: 'center',
          font: { weight: 600, size: 12 },
          display: (context: any) => context.dataset.data[context.dataIndex] > 0,
          formatter: (value: number, context: any) => `${categories[context.dataIndex].label}\n${pct(value)}%`,
        },
        legend: compact
          ? { display: true, position: 'bottom' as const, labels: { boxWidth: 10, font: { size: 11 } } }
          : { display: false },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const category = categories[context.dataIndex];
              return `${category.label}: ${eur(category.value)} (${pct(category.value)}%)`;
            },
          },
        },
      },
    };
  }
}
