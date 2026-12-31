import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { fmtEUR } from '../../obra-format';

interface CostBucket { budgeted: number; actual: number; }

interface CostsByItemSplit {
  budgetItemId: number;
  name: string;
  materials: CostBucket;
  workLog: CostBucket;
  externalServices: CostBucket;
}

type SourceKey = 'materials' | 'workLog' | 'externalServices';

@Component({
  selector: 'app-obra-source-costs',
  templateUrl: './obra-source-costs.component.html',
  styleUrls: ['./obra-source-costs.component.scss']
})
export class ObraSourceCostsComponent implements OnChanges {

  @Input() details!: ConstructionDetails;
  @Input() exporting = false;
  @Output() exportRequested = new EventEmitter<void>();

  readonly fmtEUR = fmtEUR;

  private itemsSplit: CostsByItemSplit[] = [];

  readonly sourceCols: { key: SourceKey; route: string; title: string; icon: string; color: string; soft: string }[] = [
    { key: 'materials',        route: 'materials',        title: 'Materiais',         icon: 'pi pi-box',    color: 'oklch(0.62 0.13 250)', soft: 'oklch(0.92 0.03 250)' },
    { key: 'workLog',          route: 'workLogs',         title: 'Mão-de-obra',       icon: 'pi pi-users',  color: 'oklch(0.55 0.13 155)', soft: 'oklch(0.92 0.04 155)' },
    { key: 'externalServices', route: 'externalServices', title: 'Serviços externos', icon: 'pi pi-wrench', color: 'oklch(0.55 0.15 75)',  soft: 'oklch(0.94 0.04 75)'  },
  ];

  private sourceTotals: Record<SourceKey, CostBucket> = {
    materials: { budgeted: 0, actual: 0 },
    workLog: { budgeted: 0, actual: 0 },
    externalServices: { budgeted: 0, actual: 0 },
  };

  sourceRows: Record<SourceKey, CostsByItemSplit[]> = { materials: [], workLog: [], externalServices: [] };
  visibleRows: Record<SourceKey, CostsByItemSplit[]> = { materials: [], workLog: [], externalServices: [] };
  expandedSources = new Set<SourceKey>();
  readonly sourceLimit = 6;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['details']) return;
    this.itemsSplit = this.computeItemsSplit();
    this.buildSourceRows();
    this.sourceTotals = this.computeSourceTotals(this.itemsSplit);
  }

  private buildSourceRows(): void {
    const keys: SourceKey[] = ['materials', 'workLog', 'externalServices'];
    for (const key of keys) {
      this.sourceRows[key] = this.itemsSplit
        .filter(it => it[key].budgeted > 0 || it[key].actual > 0)
        .sort((a, b) => b[key].actual - a[key].actual || b[key].budgeted - a[key].budgeted);
    }
    this.updateVisibleRows();
  }

  private updateVisibleRows(): void {
    const keys: SourceKey[] = ['materials', 'workLog', 'externalServices'];
    for (const key of keys) {
      this.visibleRows[key] = this.expandedSources.has(key)
        ? this.sourceRows[key]
        : this.sourceRows[key].slice(0, this.sourceLimit);
    }
  }

  toggleSource(key: SourceKey): void {
    if (this.expandedSources.has(key)) this.expandedSources.delete(key);
    else this.expandedSources.add(key);
    this.updateVisibleRows();
  }

  meterPct(key: SourceKey): number {
    const { budgeted, actual } = this.sourceTotals[key];
    if (budgeted > 0) return Math.min(100, (actual / budgeted) * 100);
    return actual > 0 ? 100 : 0;
  }

  statusOf(actual: number, budgeted: number): 'over' | 'warn' | 'ok' | 'none' {
    if (budgeted <= 0) return actual > 0 ? 'over' : 'none';
    if (actual > budgeted) return 'over';
    return actual / budgeted >= 0.85 ? 'warn' : 'ok';
  }

  pctLabel(actual: number, budgeted: number): string {
    return budgeted > 0 ? this.pctOf(actual, budgeted) + '%' : 'sem orçamento';
  }

  barColor(actual: number, budgeted: number, base: string): string {
    const status = this.statusOf(actual, budgeted);
    if (status === 'over') return 'oklch(0.62 0.18 25)';
    if (status === 'warn') return 'oklch(0.72 0.15 75)';
    return base;
  }

  trackByItem = (_: number, item: CostsByItemSplit): string => item.budgetItemId + '|' + item.name;
  trackBySource = (_: number, col: { key: string }): string => col.key;

  private computeItemsSplit(): CostsByItemSplit[] {
    const byName = new Map<string, CostsByItemSplit>();
    const ensure = (name: string, budgetItemId: number): CostsByItemSplit => {
      let entry = byName.get(name);
      if (!entry) {
        entry = {
          budgetItemId,
          name,
          materials: { budgeted: 0, actual: 0 },
          workLog: { budgeted: 0, actual: 0 },
          externalServices: { budgeted: 0, actual: 0 },
        };
        byName.set(name, entry);
      }
      return entry;
    };

    for (const item of this.details.articlesItemsCost ?? []) {
      ensure(item.name, item.budgetItemId).materials = { budgeted: item.budgetValue, actual: item.value };
    }
    for (const item of this.details.workItemsCost ?? []) {
      ensure(item.name, item.budgetItemId).workLog = { budgeted: item.budgetValue, actual: item.value };
    }
    for (const item of this.details.externalServiceItemsCost ?? []) {
      ensure(item.name, item.budgetItemId).externalServices = { budgeted: item.budgetValue, actual: item.value };
    }

    return Array.from(byName.values());
  }

  pctOf(actual: number, budgeted: number): number {
    return budgeted ? Math.round((actual / budgeted) * 100) : 0;
  }

  isOverrun(actual: number, budgeted: number): boolean {
    return actual > budgeted;
  }

  realWidthPct(item: CostsByItemSplit, key: SourceKey): number {
    const { budgeted, actual } = item[key];
    if (!budgeted) return actual > 0 ? 100 : 0;
    return Math.min((actual / budgeted) * 100, 100);
  }

  private computeSourceTotals(items: CostsByItemSplit[]): Record<SourceKey, CostBucket> {
    const keys: SourceKey[] = ['materials', 'workLog', 'externalServices'];
    const totals = {} as Record<SourceKey, CostBucket>;
    for (const key of keys) {
      totals[key] = {
        budgeted: items.reduce((sum, it) => sum + it[key].budgeted, 0),
        actual: items.reduce((sum, it) => sum + it[key].actual, 0),
      };
    }
    return totals;
  }

  totalBudgeted(key: SourceKey): number {
    return this.sourceTotals[key].budgeted;
  }

  totalActual(key: SourceKey): number {
    return this.sourceTotals[key].actual;
  }
}
