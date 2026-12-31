import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { TableFilterEvent } from 'primeng/table';
import { RowInput } from 'jspdf-autotable';
import { euros, exportStatementPdf } from 'src/app/demo/service/statementPdf';
import { ExpenseInDebt, OriginDebt } from 'src/app/demo/api/expenseInDebt';
import { ORIGIN_GROUP_ORDER, OriginType, originGroupLabel } from 'src/app/demo/api/originType';
import { ExpenseService } from 'src/app/demo/service/transactions/expense.service';

export interface DebtsByOrigin {
  originId: number;
  origin: string;
  originType: OriginType | null;
  documents: number;
  totalDebt: number;
  expenses: ExpenseInDebt[];
}

@Component({
  templateUrl: './list-debts.component.html',
  providers: [ExpenseService]
})

export class ListDebtsComponent {

  debtsByOrigin: DebtsByOrigin[] = [];
  expandedRows: { [originId: number]: boolean } = {};
  readonly documentsPerPage = 10;
  totalInDebt: number = 0;
  now = new Date();

  constructor(private expenseService: ExpenseService, private router: Router) {}

  originOptions: { label: string; items: { label: string; value: number }[] }[] = [];

  ngOnInit(): void {
    this.expenseService.getDebtsByOrigin().subscribe((debts) => {
      this.debtsByOrigin = this.sortByType(debts);
      this.expandedRows = {};
      this.originOptions = this.buildOriginOptions(this.debtsByOrigin);
      this.updateTotal(this.debtsByOrigin);
    });
  }

  loadDocuments(group: DebtsByOrigin, event: any) {
    const rows = event.rows ?? this.documentsPerPage;
    this.expenseService.getExpensesInDebtPage(group.originId, (event.first ?? 0) / rows, rows).subscribe((page) => {
      group.expenses = page.objectList;
    });
  }

  onFilter(event: TableFilterEvent) {
    this.updateTotal((event.filteredValue as DebtsByOrigin[]) ?? this.debtsByOrigin);
  }

  private updateTotal(rows: DebtsByOrigin[]) {
    this.totalInDebt = rows.reduce((sum, group) => sum + group.totalDebt, 0);
  }

  groupLabel(type: OriginType | null): string {
    return originGroupLabel(type);
  }

  typeTotal(rows: DebtsByOrigin[], type: OriginType | null): number {
    return rows.filter(group => group.originType === type).reduce((sum, group) => sum + group.totalDebt, 0);
  }

  startsGroup(rows: DebtsByOrigin[], rowIndex: number): boolean {
    return rowIndex === 0 || rows[rowIndex - 1]?.originType !== rows[rowIndex]?.originType;
  }

  private buildOriginOptions(groups: DebtsByOrigin[]) {
    return ORIGIN_GROUP_ORDER
      .map(type => ({
        label: originGroupLabel(type),
        items: groups.filter(group => group.originType === type)
          .sort((a, b) => a.origin.localeCompare(b.origin))
          .map(group => ({ label: group.origin, value: group.originId }))
      }))
      .filter(option => option.items.length);
  }

  private sortByType(debts: OriginDebt[]): DebtsByOrigin[] {
    const typeIndex = (group: DebtsByOrigin) => group.originType ? ORIGIN_GROUP_ORDER.indexOf(group.originType) : ORIGIN_GROUP_ORDER.length;
    return debts
      .map((debt) => ({ ...debt, originType: debt.originType ?? null, expenses: [] }))
      .sort((a, b) => typeIndex(a) - typeIndex(b) || b.totalDebt - a.totalDebt);
  }

  exportPdf(rows: DebtsByOrigin[]): void {
    const body: RowInput[] = [];
    let currentType: OriginType | null | undefined = undefined;
    const pushTypeTotal = (type: OriginType | null) => {
      body.push([
        { content: 'Total ' + this.groupLabel(type), styles: { fontStyle: 'bold', fillColor: false, cellPadding: { top: 1.5, bottom: 0.8, left: 1.2, right: 1.2 } } },
        { content: euros(this.typeTotal(rows, type)), styles: { fontStyle: 'bold', fillColor: false, cellPadding: { top: 1.5, bottom: 0.8, left: 1.2, right: 1.2 } } }
      ]);
    };
    for (const group of rows) {
      const startsGroup = group.originType !== currentType;
      if (startsGroup) {
        if (currentType !== undefined) pushTypeTotal(currentType);
        const first = currentType === undefined;
        currentType = group.originType;
        body.push([{ content: this.groupLabel(group.originType), colSpan: 2, styles: {
          fontStyle: 'bold', fillColor: false, lineColor: 0, lineWidth: { bottom: 0.5 },
          cellPadding: { top: first ? 4 : 6, bottom: 1, left: 1.2, right: 1.2 }
        } }]);
      }
      const rowStyles = startsGroup
        ? { fillColor: false as const, cellPadding: { top: 2.5, bottom: 0.8, left: 1.2, right: 1.2 } }
        : { fillColor: false as const };
      body.push([
        { content: group.origin, styles: rowStyles },
        { content: euros(group.totalDebt), styles: rowStyles }
      ]);
    }
    if (currentType !== undefined) pushTypeTotal(currentType);
    exportStatementPdf({
      title: 'DÉBITOS',
      period: new Date().toLocaleDateString('pt-PT'),
      head: ['Origem', 'Total em Débito'],
      body,
      foot: [['Valor total em débito', euros(rows.reduce((sum, group) => sum + group.totalDebt, 0))]],
      rightAlignedColumns: [1],
      fileName: 'debitos'
    });
  }

  formatDate(date: string | null): string | undefined {
    return date ? new Date(date).toLocaleDateString('en-GB') : undefined;
  }

  getSeverity(date: Date) {
    const difference = new Date(date).getTime() - this.now.getTime();
    const oneDayInMillis = 24 * 60 * 60 * 1000;
    if(difference < oneDayInMillis) {
      return "danger";
    }
    else if (difference > oneDayInMillis && difference < (oneDayInMillis * 7)) {
      return "warning";
    }
    else return "info";
  }

  getDate(date: Date) {
    const currentDate: Date = new Date();
    const pastDate: Date = new Date(date);
    const timeDifference: number = currentDate.getTime() - pastDate.getTime();
    const daysDifference: number = Math.floor(timeDifference / (1000 * 3600 * 24));
    if (daysDifference > 0) return daysDifference;
    else return date;
  }

  payDebt(expense: ExpenseInDebt) {
    this.router.navigate(['/transactions/payments/create-payment'], {
      queryParams: { originId: expense.originId, expenseId: expense.id }
    });
  }

  isNumber(value: any): boolean {
    return !isNaN(value);
  }

}
