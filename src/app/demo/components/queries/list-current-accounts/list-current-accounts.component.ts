import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CurrentAccountLog } from 'src/app/demo/api/currentAccountLog';
import { Origin } from 'src/app/demo/api/origin';
import { PaymentMethod } from 'src/app/demo/data/enum/paymentMethod';
import { CurrentAccountLogFilters, CurrentAccountLogService } from 'src/app/demo/service/queries/currentAccountLogService';
import { OriginService } from 'src/app/demo/service/company/originService';
import { euros, exportStatementPdf, periodLabel } from 'src/app/demo/service/statementPdf';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { finalize } from 'rxjs';

@Component({
  templateUrl: './list-current-accounts.component.html'
})
export class ListCurrentAccountsComponent implements OnInit {

  origins!: Origin[];
  selectedOrigin!: number;

  balance: number = 0;
  totalCredit: number = 0;
  totalDebt: number = 0;

  loading: boolean = false;
  totalRecords: number = 0;
  currentAccountLogs: CurrentAccountLog[] = [];

  first: number = 0;
  currentPage: number = 0;
  pageSize: number = 20;

  PaymentMethod: any = PaymentMethod;
  private filters: CurrentAccountLogFilters = {};
  exporting: boolean = false;

  private readonly currentYear = new Date().getFullYear();
  defaultFilters: any = {
    date: [{ value: [new Date(this.currentYear, 0, 1), new Date(this.currentYear, 11, 31)], matchMode: 'equals', operator: 'and' }]
  };

  constructor(
    private originService: OriginService,
    private currentAccountLogService: CurrentAccountLogService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const originId = Number(this.route.snapshot.queryParamMap.get('originId'));
    if (originId) this.selectedOrigin = originId;

    this.originService.getOriginsGrouped().subscribe((origins) => {
      this.origins = origins;
    });
  }

  private filterValue(filters: any, field: string) {
    const meta = Array.isArray(filters?.[field]) ? filters[field][0] : filters?.[field];
    return meta?.value ?? undefined;
  }

  private buildFilters(filters: any): CurrentAccountLogFilters {
    const dateRange = this.filterValue(filters, 'date');
    if (Array.isArray(dateRange) && dateRange[0]) {
      return { dateFrom: dateRange[0], dateTo: dateRange[1] ?? dateRange[0] };
    }
    return {};
  }

  nextPage(event: any) {
    this.first = event.first;
    this.currentPage = event.first / event.rows;
    this.pageSize = event.rows;
    this.filters = this.buildFilters(event.filters);
    this.load();
  }

  changeValue(event: any) {
    this.selectedOrigin = event.value;
    this.first = 0;
    this.currentPage = 0;
    this.load();
  }

  private load() {
    if (this.selectedOrigin == null) return;

    this.loading = true;
    this.currentAccountLogService.getCurrentAccountLogs(this.currentPage, this.pageSize, this.selectedOrigin, this.filters).pipe(finalize(() => this.loading = false)).subscribe((currentAccountLogs) => {
      this.currentAccountLogs = currentAccountLogs.objectList;
      this.totalRecords = currentAccountLogs.totalElements;
      this.totalCredit = currentAccountLogs.totalCredit;
      this.totalDebt = currentAccountLogs.totalDebt;
      this.balance = currentAccountLogs.balance;
      this.loading = false;
    });
  }

  private readonly originTypes: { [group: string]: string } = {
    'Pessoal': 'Funcionário',
    'Clientes': 'Cliente',
    'Fornecedores': 'Fornecedor',
    'Entidades Externas': 'Entidade Externa',
    'Financiadores': 'Financiador',
    'Credores': 'Credor'
  };

  private get selectedOriginType(): string {
    for (const group of this.origins ?? []) {
      if (group.items.some(origin => origin.value === this.selectedOrigin)) {
        return this.originTypes[group.label] ?? group.label;
      }
    }
    return '';
  }

  private get selectedOriginName(): string {
    for (const group of this.origins ?? []) {
      const item = group.items.find(origin => origin.value === this.selectedOrigin);
      if (item) return item.label.trim();
    }
    return '';
  }

  exportPdf() {
    if (this.selectedOrigin == null) return;
    this.exporting = true;

    this.currentAccountLogService.exportCurrentAccountLogs(this.selectedOrigin, this.filters).pipe(finalize(() => this.exporting = false)).subscribe({
      next: async (result) => {
        let logs = result.objectList;
        let openingBalance = 0;
        if (logs.length > 0) {
          const first = logs[0];
          if (first.description === 'Saldo inicial') {
            openingBalance = first.balance;
            logs = logs.slice(1);
          } else {
            openingBalance = first.balance - first.credit + first.debt;
          }
        }
        const dates = logs.map(log => parseLocalDate(log.date as any));
        const totalCredit = logs.reduce((sum, log) => sum + log.credit, 0);
        const totalDebt = logs.reduce((sum, log) => sum + log.debt, 0);
        const balance = logs.length > 0 ? logs[logs.length - 1].balance : openingBalance;

        await exportStatementPdf({
          title: `Extrato da Conta Corrente de ${this.selectedOriginType} - ${this.selectedOriginName}`,
          period: periodLabel(dates),
          company: 'ALVEDA GOLD, LDA',
          fontSize: 8,
          singleLine: true,
          head: ['Data', 'Método', 'Descrição', 'Crédito', 'Débito', 'Saldo'],
          columnWidths: { 0: 18, 1: 38, 2: 57, 3: 22, 4: 22, 5: 24 },
          transported: `Saldo transportado: ${euros(openingBalance)}`,
          body: logs.map((log, i) => [
            dates[i]?.toLocaleDateString('pt-PT') ?? '',
            log.paymentMethod ? (this.PaymentMethod[log.paymentMethod] ?? log.paymentMethod) : '',
            log.description ?? '',
            log.credit !== 0 || log.debt === 0 ? euros(log.credit) : '',
            log.debt !== 0 ? euros(log.debt) : '',
            euros(log.balance)
          ]),
          foot: [['Total', '', '', euros(totalCredit), euros(totalDebt), euros(balance)]],
          rightAlignedColumns: [3, 4, 5],
          fileName: ('extrato-conta-corrente-' + this.selectedOriginName).replace(/\s+/g, '-').toLowerCase()
        });
        this.exporting = false;
      }
    });
  }

  getBalanceColor(balance: number): string {
    if (balance > 0) {
      return 'var(--green-500)';
    } else if (balance < 0) {
      return 'var(--red-500)';
    } else {
      return 'black';
    }
  }

}
