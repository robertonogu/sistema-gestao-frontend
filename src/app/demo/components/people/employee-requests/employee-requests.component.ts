import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService, PrimeNGConfig, TreeNode } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { Table, TableModule } from 'primeng/table';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { TreeSelectModule } from 'primeng/treeselect';
import { ToastModule } from 'primeng/toast';
import { forkJoin, finalize } from 'rxjs';
import { AbsenceKind, AbsenceReport, DeliveryPlace, MaterialLine, MaterialRequest, RequestCounts, RequestHistoryItem, VacationRequest, WorkDay, WorkDayLine } from 'src/app/demo/api/employeeApp';
import { BudgetItem } from 'src/app/demo/api/budgetItem';
import { ItemName } from 'src/app/demo/api/itemName';
import { ConstructionService } from 'src/app/demo/service/construction/constructionService';
import { EmployeeService } from 'src/app/demo/service/people/employee.service';
import { formatMinutes } from 'src/app/demo/service/hours';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeRequestsService } from 'src/app/demo/service/people/employeeRequests.service';

type RequestSection = 'days' | 'vacations' | 'reports' | 'materials';

type RejectTarget = { kind: 'day' | 'vacation' | 'material', id: number, lineId?: number, title: string, subtitle: string };

const ABSENCE_LABELS: Record<AbsenceKind, string> = {
  VACATION: 'Férias',
  JUSTIFIED_ABSENCE: 'Falta justificada',
  UNJUSTIFIED_ABSENCE: 'Falta injustificada',
  SICK_LEAVE: 'Doença ou baixa',
  UNPAID_LEAVE: 'Licença sem vencimento',
  BEREAVEMENT: 'Falecimento de familiar',
  MARRIAGE: 'Casamento',
  CHILDBIRTH: 'Nascimento de filho',
  WORK_ACCIDENT: 'Acidente de trabalho'
};

const UNIT_LABELS: Record<string, string> = { KG: 'kg', OZ: 'oz', M2: 'm²', M3: 'm³', UN: 'un', LT: 'l', ML: 'ml', BALSEIRO: 'balseiro', VG: 'vg', CT: 'ct' };

@Component({
  selector: 'app-employee-requests',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, CalendarModule, DialogModule, DropdownModule, InputTextareaModule, InputTextModule, SelectButtonModule, TableModule, TagModule, ToastModule, TooltipModule, TreeSelectModule],
  providers: [MessageService],
  templateUrl: './employee-requests.component.html',
  styles: [`
    :host ::ng-deep .p-selectbutton.mode-toggle { display: inline-flex; gap: 0.75rem; }
    :host ::ng-deep .p-selectbutton.mode-toggle .p-button { border-radius: 6px !important; border-right: 1px solid var(--surface-border) !important; }
    :host ::ng-deep .p-selectbutton.mode-toggle .p-button.p-highlight { border-color: var(--primary-color) !important; }
  `]
})
export class EmployeeRequestsComponent implements OnInit {

  loading = true;
  days: WorkDay[] = [];
  vacations: VacationRequest[] = [];
  reports: AbsenceReport[] = [];
  materials: MaterialRequest[] = [];
  budgetTrees: Record<number, TreeNode[]> = {};
  assignments: Record<number, TreeNode | null> = {};
  private loadingTrees = new Set<number>();
  working = false;
  counts: RequestCounts = { days: 0, vacations: 0, reports: 0, materials: 0 };
  active: RequestSection = 'days';
  firstLoad = true;

  mode: 'open' | 'history' = 'open';
  readonly modeOptions: { label: string, value: 'open' | 'history' }[] = [{ label: 'Por decidir', value: 'open' }, { label: 'Histórico', value: 'history' }];
  history: RequestHistoryItem[] = [];
  historyTotal = 0;
  historyFirst = 0;
  historyRows = 20;
  historyLoading = false;
  employeeOptions: ItemName[] = [];
  @ViewChild('dt') historyTable?: Table;
  readonly dateModes = [{ label: 'Data igual a', value: 'dateIs' }, { label: 'Data antes de', value: 'dateBefore' }, { label: 'Data depois de', value: 'dateAfter' }];
  readonly typeOptions = [
    { label: 'Horas', value: 'DAY' },
    { label: 'Férias', value: 'VACATION' },
    { label: 'Faltas', value: 'ABSENCE' },
    { label: 'Material', value: 'MATERIAL' }
  ];
  readonly statusOptions = [
    { label: 'Por decidir', value: 'PENDING' },
    { label: 'Aprovados', value: 'APPROVED' },
    { label: 'Recusados', value: 'REJECTED' }
  ];

  readonly sections: { key: RequestSection, label: string, icon: string, empty: string }[] = [
    { key: 'days', label: 'Horas', icon: 'pi-clock', empty: 'Não há horas por aprovar.' },
    { key: 'vacations', label: 'Férias', icon: 'pi-sun', empty: 'Não há pedidos de férias por aprovar.' },
    { key: 'reports', label: 'Faltas', icon: 'pi-calendar-times', empty: 'Não há faltas por justificar.' },
    { key: 'materials', label: 'Material', icon: 'pi-box', empty: 'Não há pedidos de material em aberto.' }
  ];

  rejectDialog = false;
  rejecting: RejectTarget | null = null;
  rejectionReason = '';
  rejectSubmitted = false;

  deliverDialog = false;
  delivering: { request: MaterialRequest, line: MaterialLine } | null = null;
  deliveryPlace: DeliveryPlace = 'WAREHOUSE';
  deliveryDate: Date = new Date();
  readonly placeOptions = [{ label: 'No armazém', value: 'WAREHOUSE' }, { label: 'Na obra', value: 'CONSTRUCTION' }];

  constructor(private requests: EmployeeRequestsService, private employeeService: EmployeeService, private constructionService: ConstructionService, private messageService: MessageService, private primengConfig: PrimeNGConfig) { }

  ngOnInit(): void {
    this.primengConfig.setTranslation({
      dayNames: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
      dayNamesShort: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
      dayNamesMin: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
      monthNames: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
      monthNamesShort: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
      firstDayOfWeek: 1,
      today: 'Hoje',
      clear: 'Limpar',
      dateIs: 'Data igual a',
      dateIsNot: 'Data diferente de',
      dateBefore: 'Data antes de',
      dateAfter: 'Data depois de',
      apply: 'Aplicar',
      matchAll: 'Corresponder a todos',
      matchAny: 'Corresponder a qualquer',
      addRule: 'Adicionar regra',
      removeRule: 'Remover regra',
      noFilter: 'Sem filtro'
    });
    this.employeeService.getEmployeeNames().subscribe(names => this.employeeOptions = names);
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin({
      days: this.requests.pendingDays(),
      vacations: this.requests.pendingVacations(),
      reports: this.requests.reportsToJustify(),
      materials: this.requests.openMaterial(),
      counts: this.requests.counts()
    }).subscribe({
      next: (result) => {
        ({ days: this.days, vacations: this.vacations, reports: this.reports, materials: this.materials, counts: this.counts } = result);
        this.loading = false;
        this.prepareAssignments();
        if (this.firstLoad) {
          this.firstLoad = false;
          this.active = this.sections.find(section => this.count(section.key) > 0)?.key ?? 'days';
        }
      },
      error: () => {
        this.loading = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível carregar os pedidos.' });
      }
    });
  }

  formatMinutes = formatMinutes;

  readonly previewLines = 3;
  private openCards = new Set<string>();

  isOpen(kind: string, id: number): boolean {
    return this.openCards.has(`${kind}-${id}`);
  }

  toggle(kind: string, id: number): void {
    const key = `${kind}-${id}`;
    if (!this.openCards.delete(key)) this.openCards.add(key);
  }

  setMode(mode: 'open' | 'history'): void {
    this.mode = mode;
  }

  private filterValue(filters: any, field: string): any {
    const meta = Array.isArray(filters?.[field]) ? filters[field][0] : filters?.[field];
    return meta?.value ?? undefined;
  }

  private dateRange(filters: any): { from?: Date, to?: Date } {
    const meta = Array.isArray(filters?.['createdDate']) ? filters['createdDate'][0] : filters?.['createdDate'];
    const date: Date | undefined = meta?.value ?? undefined;
    if (!date) return {};
    const day = (offset: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
    switch (meta.matchMode) {
      case 'dateBefore': return { to: day(-1) };
      case 'dateAfter': return { from: day(1) };
      default: return { from: day(0), to: day(0) };
    }
  }

  loadHistory(event?: { first?: number | null, rows?: number | null, filters?: any }): void {
    if (event?.rows) {
      this.historyFirst = event.first ?? 0;
      this.historyRows = event.rows;
    }
    const filters = event?.filters ?? this.historyTable?.filters ?? {};
    this.historyLoading = true;
    this.requests.history(Math.floor(this.historyFirst / this.historyRows), this.historyRows, {
      type: this.filterValue(filters, 'type'),
      status: this.filterValue(filters, 'status'),
      employeeId: this.filterValue(filters, 'employee'),
      ...this.dateRange(filters)
    }).subscribe({
      next: (page) => {
        this.history = page.objectList as unknown as RequestHistoryItem[];
        this.historyTotal = page.totalElements;
        this.historyLoading = false;
      },
      error: () => {
        this.historyLoading = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível carregar o histórico.' });
      }
    });
  }

  clearHistoryFilters(): void {
    this.historyTable?.clear();
  }

  typeIcon(type: string): string {
    return type === 'DAY' ? 'pi-clock' : type === 'VACATION' ? 'pi-sun' : type === 'ABSENCE' ? 'pi-calendar-times' : 'pi-box';
  }

  typeColor(type: string): string {
    return type === 'DAY' ? 'var(--primary-color)' : type === 'VACATION' ? 'var(--yellow-500)' : type === 'ABSENCE' ? 'var(--red-400)' : 'var(--blue-400)';
  }

  typeLabel(type: string): string {
    return this.typeOptions.find(option => option.value === type)?.label ?? type;
  }

  statusSeverity(status: string): 'success' | 'danger' | 'warning' {
    return status === 'APPROVED' ? 'success' : status === 'REJECTED' ? 'danger' : 'warning';
  }

  total(): number {
    return this.counts.days + this.counts.vacations + this.counts.reports + this.counts.materials;
  }

  count(key: RequestSection): number {
    return this.counts[key];
  }

  refreshCounts(): void {
    this.requests.counts().subscribe(counts => {
      this.counts = counts;
      this.requests.changed.next();
    });
  }

  ago(value: string): string {
    const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
    if (minutes < 1) return 'agora mesmo';
    if (minutes < 60) return `há ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `há ${hours} h`;
    const days = Math.floor(hours / 24);
    return days === 1 ? 'ontem' : `há ${days} dias`;
  }

  year(value: string): number {
    return parseLocalDate(value)!.getFullYear();
  }

  initials(name: string): string {
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  weekday(value: string): string {
    return parseLocalDate(value)!.toLocaleDateString('pt-PT', { weekday: 'long' });
  }

  date(value: string): string {
    const date = parseLocalDate(value)!;
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
  }

  range(initial: string, final: string): string {
    return initial === final ? this.date(initial) : `${this.date(initial)} a ${this.date(final)}`;
  }

  absenceLabel(kind: AbsenceKind): string {
    return ABSENCE_LABELS[kind] ?? kind;
  }

  unit(unit: string | null): string {
    return unit ? UNIT_LABELS[unit] ?? unit.toLowerCase() : '';
  }

  private prepareAssignments(): void {
    const ids = new Set<number>();
    this.days.forEach(day => day.lines.forEach(line => ids.add(line.constructionId)));
    ids.forEach(constructionId => {
      if (this.budgetTrees[constructionId]) this.fillAssignments(constructionId);
      else if (!this.loadingTrees.has(constructionId)) {
        this.loadingTrees.add(constructionId);
        this.constructionService.getBudgetItemsForConstruction(constructionId).pipe(finalize(() => this.loadingTrees.delete(constructionId))).subscribe({
          next: (items) => {
            this.budgetTrees[constructionId] = this.toNodes(items);
            this.loadingTrees.delete(constructionId);
            this.fillAssignments(constructionId);
          }
        });
      }
    });
  }

  private fillAssignments(constructionId: number): void {
    this.days.forEach(day => day.lines.forEach(line => {
      const id = line.workLogSubmissionId!;
      if (line.constructionId !== constructionId || this.assignments[id]) return;
      const wanted = line.budgetItemId ?? line.suggestedBudgetItemId;
      this.assignments[id] = wanted ? this.findNode(this.budgetTrees[constructionId], wanted) ?? null : null;
    }));
  }

  private toNodes(items: BudgetItem[]): TreeNode[] {
    return items.map(item => ({ key: String(item.id), label: item.name, data: item.id, children: item.children?.length ? this.toNodes(item.children) : undefined }));
  }

  private findNode(nodes: TreeNode[], id: number): TreeNode | undefined {
    for (const node of nodes) {
      if (node.data === id) return node;
      const found = node.children ? this.findNode(node.children, id) : undefined;
      if (found) return found;
    }
    return undefined;
  }

  unassigned(day: WorkDay): number {
    return day.lines.filter(line => !this.assignments[line.workLogSubmissionId!]).length;
  }

  isSuggested(line: WorkDayLine): boolean {
    return !line.budgetItemId && !!line.suggestedBudgetItemId && this.assignments[line.workLogSubmissionId!]?.data === line.suggestedBudgetItemId;
  }

  approveDay(day: WorkDay): void {
    if (this.unassigned(day)) return;
    const assignments = day.lines.map(line => ({ lineId: line.workLogSubmissionId!, budgetItemId: this.assignments[line.workLogSubmissionId!]!.data as number }));
    this.run(this.requests.approveDay(day.workDayId, assignments), 'Dia aprovado', 'As horas passaram para o Mapa de Tempos.');
  }

  approveVacation(request: VacationRequest): void {
    this.run(this.requests.approveVacation(request.vacationRequestId), 'Férias aprovadas', 'Os dias foram descontados do saldo.');
  }

  reviewReport(report: AbsenceReport, justified: boolean): void {
    this.run(this.requests.reviewReport(report.absenceReportId, justified), justified ? 'Falta justificada' : 'Falta injustificada', 'A ausência ficou registada.');
  }

  lineInfo(line: MaterialLine): string {
    if (line.status === 'DELIVERED') {
      const place = line.deliveryPlace === 'WAREHOUSE' ? 'no armazém' : 'na obra';
      return `Entregue ${place}${line.deliveredDate ? ', ' + this.date(line.deliveredDate) : ''}`;
    }
    if (line.status === 'REJECTED') return `Recusado: ${line.rejectionReason ?? ''}`;
    return '';
  }

  orderMaterial(request: MaterialRequest, line: MaterialLine): void {
    this.run(this.requests.orderMaterial(request.materialRequestId, line.materialRequestLineId), 'Material encomendado', 'O funcionário vê o novo estado.');
  }

  openReject(target: RejectTarget): void {
    this.rejecting = target;
    this.rejectionReason = '';
    this.rejectSubmitted = false;
    this.rejectDialog = true;
  }

  confirmReject(): void {
    this.rejectSubmitted = true;
    if (!this.rejecting || !this.rejectionReason.trim()) return;
    const { kind, id, lineId } = this.rejecting;
    const reason = this.rejectionReason.trim();
    const call = kind === 'day' ? this.requests.rejectDay(id, reason)
      : kind === 'vacation' ? this.requests.rejectVacation(id, reason)
      : this.requests.rejectMaterial(id, lineId!, reason);
    this.run(call, 'Recusado', 'O funcionário vê o motivo na app.', () => this.rejectDialog = false);
  }

  openDeliver(request: MaterialRequest, line: MaterialLine): void {
    this.delivering = { request, line };
    this.deliveryPlace = 'WAREHOUSE';
    this.deliveryDate = new Date();
    this.deliverDialog = true;
  }

  confirmDeliver(): void {
    if (!this.delivering) return;
    this.run(this.requests.deliverMaterial(this.delivering.request.materialRequestId, this.delivering.line.materialRequestLineId, this.deliveryPlace, this.deliveryDate),
      'Marcado como entregue', 'O funcionário vê onde ficou o material.', () => this.deliverDialog = false);
  }

  private run(call: import('rxjs').Observable<unknown>, summary: string, detail: string, done?: () => void): void {
    this.working = true;
    call.subscribe({
      next: () => {
        this.working = false;
        done?.();
        this.messageService.add({ severity: 'success', summary, detail });
        this.load();
      },
      error: (err) => {
        this.working = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível concluir.' });
      }
    });
  }
}
