import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, debounceTime } from 'rxjs';
import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { Table } from 'primeng/table';
import { DashboardService } from 'src/app/demo/service/dashboard/dashboardService';
import { CategoryCost } from 'src/app/demo/api/categoryCost';
import { ExpenseInDebt } from 'src/app/demo/api/expenseInDebt';
import { CategoryType } from 'src/app/demo/data/enum/categoryType';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';

interface Money { sign: string; int: string; dec: string; }

interface MoneyView {
    revenues: Money;
    expenses: Money;
    debts: Money;
    balance: Money;
    cash: Money;
    bank: Money;
    invoiced: Money;
    categoryTotal: Money;
}

interface CategoryRow { name: string; value: number; pct: string; label: string; color: string; }

interface DeadlineInfo { label: string; cls: 'bad' | 'warn' | 'muted'; date: string; }

interface DebtRow extends ExpenseInDebt { valueLabel: string; info: DeadlineInfo; }

const REVENUE_COLOR = '#3d8f6a';
const EXPENSE_COLOR = '#d9a24a';
const CATEGORY_COLORS = ['#4f6fd8', '#3d8f6a', '#d9a24a', '#c8553d', '#8a6fd1', '#5fa8b8', '#a3a8b3'];
const SHORT_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const FULL_MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MAX_CATEGORIES = 6;

const currency = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const currencyShort = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const decimals = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function splitMoney(value: number): Money {
    const text = decimals.format(Math.abs(value || 0));
    const cut = text.lastIndexOf(',');
    return { sign: value < 0 ? '-' : '', int: text.slice(0, cut), dec: text.slice(cut + 1) };
}

@Component({
    templateUrl: './dashboard.component.html',
    styles: [`
:host {
    --surface-2: #fafbfc;
    --border: #e6e8ec;
    --text: #1a1d23;
    --text-2: #555a63;
    --text-3: #8a8f99;
    --good: #2f8f63;
    --bad: #c8553d;
    --accent: oklch(0.62 0.13 250);
    --dash-font: 'Instrument Sans Variable', 'Poppins', sans-serif;
    --dash-display: 'Bricolage Grotesque Variable', 'Poppins', sans-serif;
    --font-family: var(--dash-font);
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 0;
    font-family: var(--dash-font);
    font-size: 14px;
    color: var(--text);
}

.muted { color: var(--text-3); }

.dash-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.dash-title { margin: 0; font-family: var(--dash-display); font-size: 1.8rem; font-weight: 650; letter-spacing: -0.02em; line-height: 1.1; }
.dash-sub { margin: 4px 0 0; font-size: 13.5px; color: var(--text-3); }
:host ::ng-deep .year-select { width: 8rem; }

.dash-body { display: flex; flex-direction: column; gap: 14px; transition: opacity 0.2s; }
.dash-body.refreshing { opacity: 0.55; pointer-events: none; }

.panel {
    min-width: 0;
    padding: 18px 20px;
    background: #ffffff;
    border: 1px solid var(--border);
    border-radius: 14px;
    box-shadow: 0 1px 2px rgba(15, 20, 30, 0.04);
}

.kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.kpi { display: flex; flex-direction: column; padding-bottom: 0; overflow: hidden; transition: box-shadow 0.15s, transform 0.15s; }
.kpi.no-spark { padding-bottom: 18px; }
.kpi:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15, 20, 30, 0.08); }
.kpi-top { display: flex; align-items: center; gap: 10px; }
.kpi-icon {
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    width: 30px; height: 30px; border-radius: 8px;
    background: color-mix(in oklch, var(--kpi-accent) 20%, white);
    color: color-mix(in oklch, var(--kpi-accent) 85%, black);
    i { font-size: 14px; }
}
.kpi-label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-3); }
.kpi-link {
    display: inline-flex; align-items: center; justify-content: center; margin-left: auto;
    width: 28px; height: 28px; border-radius: 8px; color: var(--text-3); text-decoration: none;
    transition: background 0.15s, color 0.15s;
    &:hover { background: var(--surface-2); color: var(--text); }
    i { font-size: 13px; }
}
.kpi-value {
    margin-top: 14px; font-family: var(--dash-display); font-size: 1.9rem; font-weight: 650;
    letter-spacing: -0.02em; line-height: 1.1; font-variant-numeric: tabular-nums; overflow-wrap: anywhere;
    small { font-size: 0.55em; font-weight: 600; color: var(--text-3); letter-spacing: 0; }
    &.negative { color: var(--bad); }
}
.kpi-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin-top: 10px; font-size: 12.5px; color: var(--text-2); strong { font-weight: 600; color: var(--text); } }
.spark { display: block; width: calc(100% + 40px); height: 52px; margin: 14px -20px 0; }
.split {
    display: flex; flex-direction: column; gap: 6px; margin: 12px 0 0; font-size: 12.5px;
    > div { display: flex; justify-content: space-between; gap: 10px; }
    dt { display: inline-flex; align-items: center; gap: 6px; color: var(--text-3); font-weight: 500; i { font-size: 12px; } }
    dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
}

.chip {
    display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px; border-radius: 999px;
    font-size: 11.5px; font-weight: 600; white-space: nowrap;
    i { font-size: 10px; }
    &.good { color: oklch(0.45 0.1 155); background: oklch(0.96 0.03 155); }
    &.bad { color: oklch(0.5 0.17 25); background: oklch(0.96 0.03 25); }
    &.warn { color: oklch(0.5 0.13 70); background: oklch(0.96 0.05 85); }
    &.muted { color: var(--text-2); background: #f1f3f6; }
}

.charts-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 14px; }
.panel-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 14px; }
.panel-title { margin: 0; font-family: var(--dash-display); font-size: 1.15rem; font-weight: 600; letter-spacing: -0.015em; }
.panel-sub { margin: 2px 0 0; font-size: 13px; color: var(--text-3); }
.legend-inline { display: flex; gap: 14px; font-size: 12.5px; color: var(--text-2); span { display: inline-flex; align-items: center; gap: 6px; } }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.see-all { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: var(--text-2); text-decoration: none; white-space: nowrap; &:hover { color: var(--text); } i { font-size: 11px; } }

.chart-panel { display: flex; flex-direction: column; }
.chart-box { position: relative; flex: 1 1 auto; min-height: 300px; }
:host ::ng-deep .chart-box p-chart { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
:host ::ng-deep .donut-box p-chart { display: block; width: 100%; height: 100%; }
:host ::ng-deep .chart-box p-chart > div, :host ::ng-deep .donut-box p-chart > div { width: 100%; height: 100%; }

.donut-wrap { display: grid; gap: 16px; }
.donut-box { position: relative; height: 200px; }
.donut-center {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    pointer-events: none; text-align: center;
    span { font-size: 12px; color: var(--text-3); }
    strong { font-family: var(--dash-display); font-size: 1.25rem; font-weight: 650; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; small { font-size: 0.6em; color: var(--text-3); } }
}
.cat-list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
.cat-item { display: grid; grid-template-columns: auto minmax(0, 1fr) auto 3rem; align-items: center; gap: 10px; padding: 9px 0; border-bottom: 1px solid #f1f3f6; font-size: 13px; }
.cat-item:last-child { border-bottom: none; }
.cat-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); }
.cat-val { font-weight: 600; font-variant-numeric: tabular-nums; }
.cat-pct { text-align: right; color: var(--text-3); font-variant-numeric: tabular-nums; }

.empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 36px 0; color: var(--text-3); i { font-size: 1.8rem; opacity: 0.6; } }

:host ::ng-deep .debt-table .p-datatable-thead > tr > th {
    background: transparent; color: var(--text-3); font-size: 11.5px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.05em; padding: 0.75rem 0.9rem; border: none; border-bottom: 1px solid var(--border); white-space: nowrap;
}
:host ::ng-deep .debt-table .p-datatable-tbody > tr > td {
    background: transparent; padding: 0.75rem 0.9rem; font-size: 13.5px; color: var(--text-2);
    border: none; border-bottom: 1px solid #eef0f3;
}
:host ::ng-deep .debt-table .p-datatable-tbody > tr:hover > td { background: var(--surface-2); }
:host ::ng-deep .debt-table .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
:host ::ng-deep .debt-table .origin-cell { color: var(--text); font-weight: 500; }
:host ::ng-deep .debt-table .doc-cell { color: var(--text-3); white-space: nowrap; }
:host ::ng-deep .debt-table .empty-cell { text-align: center; color: var(--text-3); padding: 2rem; }
:host ::ng-deep .debt-table .p-paginator { background: transparent; border: none; padding: 0.75rem 0 0; justify-content: flex-end; }

.loading-state { display: flex; flex-direction: column; gap: 14px; }
.sk-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.sk-charts { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 14px; }
.load-error {
    display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 48px 16px; text-align: center;
    background: #ffffff; border: 1px solid var(--border); border-radius: 14px;
    i { font-size: 2rem; color: var(--bad); }
    button { margin-top: 8px; }
}

@media (prefers-reduced-motion: no-preference) {
    .dash-body { animation: dash-in 0.4s ease both; }
    @keyframes dash-in { from { opacity: 0; } to { opacity: 1; } }
}
@media (prefers-reduced-motion: reduce) {
    .kpi, .kpi:hover { transition: none; transform: none; }
}

@media (max-width: 1199px) {
    .kpi-grid, .sk-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .charts-grid, .sk-charts { grid-template-columns: minmax(0, 1fr); }
    .donut-wrap { grid-template-columns: minmax(200px, 260px) minmax(0, 1fr); align-items: center; gap: 28px; }
    .donut-box { height: 240px; }
}

@media (max-width: 767px) {
    :host { gap: 12px; }
    .dash-title { font-size: 1.5rem; }
    .panel { padding: 14px; }
    .kpi-grid { gap: 10px; }
    .kpi-value { margin-top: 12px; font-size: 1.55rem; }
    .spark { width: calc(100% + 28px); margin: 12px -14px 0; height: 44px; }
    .panel-head { flex-direction: column; gap: 8px; }
    .chart-box { min-height: 240px; }
    .donut-wrap { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    .donut-box { height: 200px; }
}

@media (max-width: 559px) {
    .kpi-grid, .sk-kpis { grid-template-columns: minmax(0, 1fr); }
}

@media (hover: none) {
    .kpi:hover { transform: none; box-shadow: 0 1px 2px rgba(15, 20, 30, 0.04); }
    .kpi-link { width: 34px; height: 34px; }
}
    `],
})
export class DashboardComponent implements OnInit, OnDestroy {
    knobValue: number = 90;

    selectedYear: number = new Date().getFullYear();

    years: number[] = [];

    barData: any;

    barOptions: any;

    pieData: any;

    pieOptions: any;


    subscription: Subscription;

    cols: any[] = [];

    revenuesValue: number = 0;
    expensesValue: number = 0;
    debtsValue: number = 0;
    balance: number = 0;
    cashBalance: number = 0;
    bankBalance: number = 0;
    loading: boolean = true;
    refreshing: boolean = false;
    loadError: string = '';
    invoicedValue: number = 0;
    previousYearExpensesValue: number = 0;
    overdueDebtsCount: number = 0;
    revenuesPerMonth: number[] = [];
    expensesPerMonth: number[] = [];
    categoryCosts: CategoryCost[] = [];
    expensesInDebt: ExpenseInDebt[] = [];
    CategoryType: any = CategoryType;

    fmt: MoneyView = {
        revenues: splitMoney(0), expenses: splitMoney(0), debts: splitMoney(0), balance: splitMoney(0),
        cash: splitMoney(0), bank: splitMoney(0), invoiced: splitMoney(0), categoryTotal: splitMoney(0),
    };
    sparks = { revenuesLine: '', revenuesArea: '', expensesLine: '', expensesArea: '' };
    categoryRows: CategoryRow[] = [];
    debtRows: DebtRow[] = [];

    constructor(
        private layoutService: LayoutService,
        private dashboardService: DashboardService
    ) {
        this.subscription = this.layoutService.configUpdate$
            .pipe(debounceTime(25))
            .subscribe((config) => {
                this.initCharts();
            });

        const currentYear = new Date().getFullYear();
        this.years = Array.from({ length: 7 }, (_, i) => currentYear + 1 - i);
    }

    trackByCategory = (_: number, row: CategoryRow): string => row.name;

    getCategoriesName(): string[] {
        return this.categoryCosts.map(item => this.CategoryType[item.categoryType] ?? item.categoryType);
    }

    getCategoriesValues() {
        return this.categoryCosts.map(item => item.value);
    }

    buildSparklinePath(values: number[], width: number = 258, height: number = 96): string {
        if (!values || values.length === 0) return '';

        const max = Math.max(...values, 0);
        const min = Math.min(...values, 0);
        const range = max - min || 1;
        const stepX = width / (values.length - 1 || 1);

        const points = values.map((value, i) => ({
            x: i * stepX,
            y: height - ((value - min) / range) * height,
        }));

        let path = `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i];
            const p1 = points[i + 1];
            const midX = ((p0.x + p1.x) / 2).toFixed(2);
            path += ` C${midX},${p0.y.toFixed(2)} ${midX},${p1.y.toFixed(2)} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`;
        }

        return path;
    }

    private buildAreaPath(values: number[], width: number, height: number): string {
        const line = this.buildSparklinePath(values, width, height);
        return line ? `${line} L${width},${height} L0,${height} Z` : '';
    }

    ngOnInit(): void {
        this.loadDashboardData();

        this.cols = [
            { header: 'Name', field: 'name' },
            { header: 'Category', field: 'category' },
            { header: 'Price', field: 'price' },
            { header: 'Status', field: 'inventoryStatus' },
        ];
    }

    get expensesVariation(): number | null {
        if (this.previousYearExpensesValue <= 0) return null;
        return Math.round((this.expensesValue - this.previousYearExpensesValue) / this.previousYearExpensesValue * 100);
    }

    loadDashboardData(): void {
        this.loadError = '';
        if (!this.refreshing) this.loading = true;
        this.dashboardService.getDashboardData(this.selectedYear).subscribe({
            next: (dashboardData) => {
                this.revenuesValue = dashboardData.revenuesValue;
                this.expensesValue = dashboardData.expensesValue;
                this.debtsValue = dashboardData.debtsValue;
                this.balance = dashboardData.balance;
                this.cashBalance = dashboardData.cashBalance ?? 0;
                this.bankBalance = dashboardData.bankBalance ?? 0;
                this.invoicedValue = dashboardData.invoicedValue ?? 0;
                this.previousYearExpensesValue = dashboardData.previousYearExpensesValue ?? 0;
                this.overdueDebtsCount = dashboardData.overdueDebtsCount ?? 0;
                this.revenuesPerMonth = dashboardData.revenuesPerMonth ?? [];
                this.expensesPerMonth = dashboardData.expensesPerMonth ?? [];
                this.categoryCosts = dashboardData.categoryCosts ?? [];
                this.expensesInDebt = dashboardData.expensesInDebt ?? [];
                this.buildViewModel();
                this.initCharts();
                this.loading = false;
                this.refreshing = false;
            },
            error: () => {
                this.loadError = 'Verifique a ligação e tente novamente.';
                this.loading = false;
                this.refreshing = false;
            },
        });
    }

    private buildViewModel(): void {
        this.categoryRows = this.buildCategoryRows();
        this.fmt = {
            revenues: splitMoney(this.revenuesValue),
            expenses: splitMoney(this.expensesValue),
            debts: splitMoney(this.debtsValue),
            balance: splitMoney(this.balance),
            cash: splitMoney(this.cashBalance),
            bank: splitMoney(this.bankBalance),
            invoiced: splitMoney(this.invoicedValue),
            categoryTotal: splitMoney(this.categoryRows.reduce((sum, row) => sum + row.value, 0)),
        };
        this.sparks = {
            revenuesLine: this.buildSparklinePath(this.revenuesPerMonth, 258, 56),
            revenuesArea: this.buildAreaPath(this.revenuesPerMonth, 258, 56),
            expensesLine: this.buildSparklinePath(this.expensesPerMonth, 258, 56),
            expensesArea: this.buildAreaPath(this.expensesPerMonth, 258, 56),
        };
        this.debtRows = this.expensesInDebt.map(debt => ({
            ...debt,
            valueLabel: currency.format(debt.totalValue ?? 0),
            info: this.deadlineInfo(debt.paymentDeadline),
        }));
    }

    private buildCategoryRows(): CategoryRow[] {
        const sorted = this.categoryCosts
            .map(item => ({ name: String(this.CategoryType[item.categoryType] ?? item.categoryType), value: item.value }))
            .filter(item => item.value > 0)
            .sort((a, b) => b.value - a.value);
        const head = sorted.slice(0, MAX_CATEGORIES);
        const restValue = sorted.slice(MAX_CATEGORIES).reduce((sum, item) => sum + item.value, 0);
        const merged = restValue > 0 ? [...head, { name: 'Outros', value: restValue }] : head;
        const total = merged.reduce((sum, item) => sum + item.value, 0);
        return merged.map((item, index) => {
            const share = total ? (item.value / total) * 100 : 0;
            return {
                name: item.name,
                value: item.value,
                pct: share > 0 && share < 1 ? '<1' : String(Math.round(share)),
                label: currencyShort.format(item.value),
                color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
            };
        });
    }

    private deadlineInfo(deadline: Date | string | undefined | null): DeadlineInfo {
        const date = typeof deadline === 'string' ? parseLocalDate(deadline) : deadline ?? undefined;
        if (!date || isNaN(date.getTime())) return { label: 'Sem data', cls: 'muted', date: '' };
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const days = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - today.getTime()) / 86400000);
        const text = date.toLocaleDateString('pt-PT');
        if (days < 0) return { label: `Em atraso há ${-days} ${days === -1 ? 'dia' : 'dias'}`, cls: 'bad', date: text };
        if (days === 0) return { label: 'Vence hoje', cls: 'bad', date: text };
        if (days === 1) return { label: 'Vence amanhã', cls: 'warn', date: text };
        if (days <= 7) return { label: `Vence em ${days} dias`, cls: 'warn', date: text };
        return { label: text, cls: 'muted', date: text };
    }

    initCharts(): void {
        const documentStyle = getComputedStyle(document.documentElement);
        const textColorSecondary = documentStyle.getPropertyValue('--text-color-secondary') || '#8a8f99';

        this.barData = {
            labels: SHORT_MONTHS,
            datasets: [
                {
                    label: 'Receitas',
                    backgroundColor: REVENUE_COLOR,
                    maxBarThickness: 16,
                    borderRadius: 5,
                    categoryPercentage: 0.72,
                    barPercentage: 0.9,
                    data: this.revenuesPerMonth,
                },
                {
                    label: 'Despesas',
                    backgroundColor: EXPENSE_COLOR,
                    maxBarThickness: 16,
                    borderRadius: 5,
                    categoryPercentage: 0.72,
                    barPercentage: 0.9,
                    data: this.expensesPerMonth,
                },
            ],
        };

        this.pieData = {
            labels: this.categoryRows.map(row => row.name),
            datasets: [
                {
                    data: this.categoryRows.map(row => row.value),
                    backgroundColor: this.categoryRows.map(row => row.color),
                    borderColor: '#ffffff',
                    borderWidth: 2,
                    hoverOffset: 4,
                },
            ],
        };

        this.barOptions = {
            animation: { duration: 0 },
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        title: (items: any[]) => FULL_MONTHS[items[0]?.dataIndex] ?? '',
                        label: (context: any) => `${context.dataset.label}: ${currency.format(context.parsed.y ?? 0)}`,
                    },
                },
            },
            scales: {
                x: {
                    ticks: { color: textColorSecondary, font: { size: 11 } },
                    grid: { display: false, drawBorder: false },
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: textColorSecondary,
                        font: { size: 11 },
                        maxTicksLimit: 6,
                        callback: (value: any) => Math.abs(Number(value)) >= 1000 ? `${Number(value) / 1000}k` : value,
                    },
                    grid: { color: '#eef0f3', drawBorder: false },
                },
            },
        };

        this.pieOptions = {
            animation: { duration: 0 },
            maintainAspectRatio: false,
            cutout: '68%',
            layout: { padding: 6 },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context: any) => `${context.label}: ${currency.format(context.parsed ?? 0)}`,
                    },
                },
            },
        };
    }

    onYearChange() {
        this.refreshing = true;
        this.loadDashboardData();
    }

    onGlobalFilter(table: Table, event: Event) {
        table.filterGlobal(
            (event.target as HTMLInputElement).value,
            'contains'
        );
    }

    ngOnDestroy(): void {
        if (this.subscription) {
            this.subscription.unsubscribe();
        }
    }
}
