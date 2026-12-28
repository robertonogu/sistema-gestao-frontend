import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ConfirmationService, MessageService, TreeNode } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TreeSelectModule } from 'primeng/treeselect';
import { BudgetItem } from 'src/app/demo/api/budgetItem';
import { ConstructionNames } from 'src/app/demo/api/constructionNames';
import { WorkDay, WorkDayLine } from 'src/app/demo/api/employeeApp';
import { formatMinutes } from 'src/app/demo/service/hours';
import { formatLocalDate, parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeAppService } from 'src/app/demo/service/people/employeeApp.service';
import { WorkLogSubmissionService } from 'src/app/demo/service/people/workLogSubmission.service';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

@Component({
  selector: 'app-register-day',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, DialogModule, DropdownModule, InputNumberModule, InputTextModule,
    InputTextareaModule, TagModule, ToastModule, TreeSelectModule],
  providers: [MessageService, ConfirmationService],
  templateUrl: './register-day.component.html'
})
export class RegisterDayComponent implements OnInit {

  readonly lunchOptions = [
    { label: 'Sem almoço', value: 0 },
    { label: '30 min', value: 30 },
    { label: '45 min', value: 45 },
    { label: '1h00', value: 60 },
    { label: '1h30', value: 90 },
    { label: '2h00', value: 120 }
  ];

  loading = true;
  saving = false;
  loadError: string | null = null;
  formError: string | null = null;

  dateOptions: { label: string, value: string }[] = [];
  date = '';
  workDayId: number | null = null;
  editable = true;
  rejectionReason: string | null = null;

  startTime = '08:00';
  endTime = '17:30';
  lunchMinutes = 60;
  note = '';
  lines: WorkDayLine[] = [];

  constructions: ConstructionNames[] = [];

  lineDialog = false;
  editingLine: number | null = null;
  lineSubmitted = false;
  lineError: string | null = null;
  lineConstructionId: number | null = null;
  lineHours: number | null = 0;
  lineMinutes: number | null = 0;
  lineDescription = '';
  budgetTree: TreeNode[] = [];
  budgetNode: TreeNode | null = null;

  constructor(private employeeApp: EmployeeAppService, private submissionService: WorkLogSubmissionService,
              private route: ActivatedRoute, private router: Router, private messageService: MessageService) { }

  ngOnInit(): void {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    this.dateOptions = [
      { label: `Hoje, ${this.shortDate(today)}`, value: formatLocalDate(today) },
      { label: `Ontem, ${this.shortDate(yesterday)}`, value: formatLocalDate(yesterday) }
    ];
    const requested = this.route.snapshot.queryParamMap.get('date');
    this.date = requested ?? this.dateOptions[0].value;
    if (requested && !this.dateOptions.some(o => o.value === requested)) {
      const date = parseLocalDate(requested)!;
      this.dateOptions = [{ label: `${WEEKDAYS[date.getDay()]}, ${this.shortDate(date)}`, value: requested }, ...this.dateOptions];
    }

    this.submissionService.getMyConstructions().subscribe(constructions => this.constructions = constructions);
    this.loadDay();
  }

  formatMinutes = formatMinutes;

  get total(): number {
    const start = toMinutes(this.startTime);
    const end = toMinutes(this.endTime);
    if (start === null || end === null || end <= start) return 0;
    return Math.max(0, end - start - this.lunchMinutes);
  }

  get distributed(): number {
    return this.lines.reduce((sum, line) => sum + line.minutes, 0);
  }

  get remaining(): number {
    return this.total - this.distributed;
  }

  get mismatch(): boolean {
    return this.lines.length > 0 && this.remaining !== 0;
  }

  get canSend(): boolean {
    return this.editable && this.total > 0 && this.lines.length > 0 && this.remaining === 0 && !this.saving;
  }

  get mismatchText(): string {
    const difference = Math.abs(this.remaining);
    const tail = this.remaining > 0 ? `Faltam ${formatMinutes(difference)} para poder enviar.` : `Passou ${formatMinutes(difference)}.`;
    return `Trabalhou ${formatMinutes(this.total)}, mas só distribuiu ${formatMinutes(this.distributed)}. ${tail}`;
  }

  get lineRemaining(): number {
    const others = this.lines.filter((_, index) => index !== this.editingLine).reduce((sum, line) => sum + line.minutes, 0);
    return this.total - others;
  }

  onDateChange(): void {
    this.loadDay();
  }

  loadDay(): void {
    this.loading = true;
    this.loadError = null;
    this.employeeApp.getDay(this.date).subscribe({
      next: (day) => {
        this.applyDay(day);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.loadError = 'Não foi possível carregar o dia.';
      }
    });
  }

  openLine(index: number | null): void {
    this.editingLine = index;
    this.lineSubmitted = false;
    this.lineError = null;
    this.budgetTree = [];
    this.budgetNode = null;
    if (index === null) {
      const rest = Math.max(this.lineRemaining, 0);
      this.lineHours = Math.floor(rest / 60);
      this.lineMinutes = rest % 60;
      this.lineDescription = '';
      this.lineConstructionId = this.lines.length ? this.lines[this.lines.length - 1].constructionId
        : this.constructions.length === 1 ? this.constructions[0].constructionId : null;
      if (this.lineConstructionId) this.loadBudgetTree(this.lineConstructionId);
    } else {
      const line = this.lines[index];
      this.lineHours = Math.floor(line.minutes / 60);
      this.lineMinutes = line.minutes % 60;
      this.lineDescription = line.description ?? '';
      this.lineConstructionId = line.constructionId;
      this.loadBudgetTree(line.constructionId, line.budgetItemId);
    }
    this.lineDialog = true;
  }

  onLineConstructionChange(): void {
    this.budgetNode = null;
    this.budgetTree = [];
    if (this.lineConstructionId) this.loadBudgetTree(this.lineConstructionId);
  }

  saveLine(): void {
    this.lineSubmitted = true;
    this.lineError = null;
    const minutes = (this.lineHours ?? 0) * 60 + (this.lineMinutes ?? 0);
    if (!this.lineConstructionId || !this.budgetNode || minutes <= 0) {
      this.lineError = 'Escolha a obra, o item e o tempo.';
      return;
    }
    const construction = this.constructions.find(c => c.constructionId === this.lineConstructionId);
    const line: WorkDayLine = {
      constructionId: this.lineConstructionId,
      constructionName: construction?.name ?? '',
      budgetItemId: this.budgetNode.data,
      budgetItemName: this.budgetNode.label ?? '',
      minutes,
      description: this.lineDescription.trim() || null
    };
    if (this.editingLine === null) this.lines = [...this.lines, line];
    else this.lines = this.lines.map((existing, index) => index === this.editingLine ? line : existing);
    this.lineDialog = false;
  }

  removeLine(index: number): void {
    this.lines = this.lines.filter((_, i) => i !== index);
  }

  send(): void {
    this.formError = null;
    if (!this.canSend) return;
    const input = {
      date: this.date,
      startTime: this.startTime,
      endTime: this.endTime,
      lunchMinutes: this.lunchMinutes,
      note: this.note.trim() || null,
      lines: this.lines.map(line => ({
        constructionId: line.constructionId, budgetItemId: line.budgetItemId, minutes: line.minutes, description: line.description
      }))
    };
    this.saving = true;
    const request = this.workDayId
      ? this.employeeApp.updateDay(this.workDayId, input)
      : this.employeeApp.createDay(input);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.router.navigate(['/app'], { state: { sent: true } });
      },
      error: (err) => {
        this.saving = false;
        this.formError = err?.status === 0
          ? 'Sem ligação. O registo não foi enviado: tente de novo quando tiver rede.'
          : err?.error?.message ?? 'Não foi possível enviar o registo.';
      }
    });
  }

  private applyDay(day: WorkDay | null): void {
    if (!day) {
      this.workDayId = null;
      this.editable = true;
      this.rejectionReason = null;
      this.lines = [];
      this.note = '';
      return;
    }
    this.workDayId = day.workDayId;
    this.editable = day.editable;
    this.rejectionReason = day.status === 'REJECTED' ? day.rejectionReason : null;
    this.startTime = day.startTime.substring(0, 5);
    this.endTime = day.endTime.substring(0, 5);
    this.lunchMinutes = day.lunchMinutes;
    this.note = day.note ?? '';
    this.lines = day.lines;
  }

  private shortDate(date: Date): string {
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  private loadBudgetTree(constructionId: number, selectBudgetItemId?: number): void {
    this.submissionService.getMyBudgetTree(constructionId).subscribe({
      next: (items) => {
        this.budgetTree = toTreeNodes(items);
        if (selectBudgetItemId) this.budgetNode = findTreeNode(this.budgetTree, selectBudgetItemId) ?? null;
      },
      error: (err) => this.lineError = err?.error?.message ?? 'Não foi possível carregar os itens da obra.'
    });
  }
}

function toMinutes(time: string | null): number | null {
  if (!time || !time.includes(':')) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return Number.isNaN(hours) || Number.isNaN(minutes) ? null : hours * 60 + minutes;
}

function toTreeNodes(items: BudgetItem[]): TreeNode[] {
  return items.map(item => ({
    key: item.id.toString(),
    label: item.name,
    data: item.id,
    children: item.children?.length ? toTreeNodes(item.children) : undefined
  }));
}

function findTreeNode(nodes: TreeNode[], id: number): TreeNode | undefined {
  for (const node of nodes) {
    if (node.data === id) return node;
    const found = node.children ? findTreeNode(node.children, id) : undefined;
    if (found) return found;
  }
  return undefined;
}
