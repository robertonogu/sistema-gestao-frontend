import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ConfirmationService, MessageService, PrimeNGConfig } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { InputNumberModule } from 'primeng/inputnumber';
import { WorkType } from 'src/app/demo/api/workType';
import { ConstructionNames } from 'src/app/demo/api/constructionNames';
import { WorkDay, WorkDayLine } from 'src/app/demo/api/employeeApp';
import { formatMinutes, formatMinutesLong } from 'src/app/demo/service/hours';
import { formatLocalDate, parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeAppService } from 'src/app/demo/service/people/employeeApp.service';
import { WorkLogSubmissionService } from 'src/app/demo/service/people/workLogSubmission.service';

@Component({
  selector: 'app-register-day',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, CalendarModule, DialogModule, DropdownModule, InputTextModule,
    InputNumberModule, InputTextareaModule, TagModule, ToastModule],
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

  today = new Date();
  pickedDate: Date = new Date();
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
  lineMin = 0;
  lineDescription = '';
  workTypes: WorkType[] = [];
  items: WorkType[] = [];
  subitems: WorkType[] = [];
  tasks: WorkType[] = [];
  lineItemId: number | null = null;
  lineSubitemId: number | null = null;
  lineTaskId: number | null = null;
  lineQuantity: number | null = null;

  constructor(private employeeApp: EmployeeAppService, private submissionService: WorkLogSubmissionService,
              private route: ActivatedRoute, private router: Router, private messageService: MessageService,
              private primengConfig: PrimeNGConfig) { }

  ngOnInit(): void {
    this.primengConfig.setTranslation({
      dayNames: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
      dayNamesShort: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
      dayNamesMin: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
      monthNames: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
      monthNamesShort: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
      firstDayOfWeek: 1,
      today: 'Hoje',
      clear: 'Limpar'
    });
    const requested = this.route.snapshot.queryParamMap.get('date');
    const requestedDate = requested ? parseLocalDate(requested) : null;
    this.pickedDate = requestedDate && requestedDate <= this.today ? requestedDate : new Date();
    this.date = formatLocalDate(this.pickedDate);

    this.submissionService.getMyConstructions().subscribe(constructions => this.constructions = constructions);
    this.employeeApp.getWorkTypes().subscribe(types => {
      this.workTypes = types;
      this.items = types.filter(type => type.level === 1);
    });
    this.loadDay();
  }

  formatMinutes = formatMinutes;
  formatMinutesLong = formatMinutesLong;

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

  get canSend(): boolean {
    return this.editable && this.total > 0 && this.lines.length > 0 && this.remaining === 0 && !this.saving;
  }

  adjustLine(delta: number): void {
    this.lineMin = Math.min(Math.max(this.lineMin + delta, 0), 24 * 60);
  }

  get lineRemaining(): number {
    const others = this.lines.filter((_, index) => index !== this.editingLine).reduce((sum, line) => sum + line.minutes, 0);
    return this.total - others;
  }

  onPickDate(): void {
    if (!this.pickedDate) return;
    this.date = formatLocalDate(this.pickedDate);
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

  get selectedTask(): WorkType | undefined {
    return this.workTypes.find(type => type.workTypeId === this.lineTaskId);
  }

  onItemChange(): void {
    this.lineSubitemId = null;
    this.lineTaskId = null;
    this.lineQuantity = null;
    this.subitems = this.workTypes.filter(type => type.parentId === this.lineItemId);
    this.tasks = [];
  }

  onSubitemChange(): void {
    this.lineTaskId = null;
    this.lineQuantity = null;
    this.tasks = this.workTypes.filter(type => type.parentId === this.lineSubitemId);
  }

  private selectTask(taskId: number | null, keepTask: boolean): void {
    const task = this.workTypes.find(type => type.workTypeId === taskId);
    const subitem = task ? this.workTypes.find(type => type.workTypeId === task.parentId) : undefined;
    this.lineItemId = subitem?.parentId ?? null;
    this.subitems = this.workTypes.filter(type => type.parentId === this.lineItemId);
    this.lineSubitemId = subitem?.workTypeId ?? null;
    this.tasks = this.workTypes.filter(type => type.parentId === this.lineSubitemId);
    this.lineTaskId = keepTask ? taskId : null;
  }

  openLine(index: number | null): void {
    this.editingLine = index;
    this.lineSubmitted = false;
    this.lineError = null;
    this.lineQuantity = null;
    if (index === null) {
      this.lineMin = Math.max(this.lineRemaining, 0);
      this.lineDescription = '';
      this.lineConstructionId = this.lines.length ? this.lines[this.lines.length - 1].constructionId
        : this.constructions.length === 1 ? this.constructions[0].constructionId : null;
      this.selectTask(this.lines.length ? this.lines[this.lines.length - 1].workTypeId : null, false);
    } else {
      const line = this.lines[index];
      this.lineMin = line.minutes;
      this.lineDescription = line.description ?? '';
      this.lineConstructionId = line.constructionId;
      this.lineQuantity = line.quantity;
      this.selectTask(line.workTypeId, true);
    }
    this.lineDialog = true;
  }

  saveLine(): void {
    this.lineSubmitted = true;
    this.lineError = null;
    const minutes = this.lineMin;
    const task = this.selectedTask;
    if (!this.lineConstructionId || !task || minutes <= 0) {
      this.lineError = 'Escolha a obra, o item, o subitem, a tarefa e o tempo.';
      return;
    }
    if (this.lineQuantity !== null && this.lineQuantity <= 0) {
      this.lineError = 'O trabalho feito tem de ser maior que zero.';
      return;
    }
    const construction = this.constructions.find(c => c.constructionId === this.lineConstructionId);
    const line: WorkDayLine = {
      constructionId: this.lineConstructionId,
      constructionName: construction?.name ?? '',
      workTypeId: task.workTypeId,
      workTypePath: this.pathOf(task),
      unit: task.unit,
      quantity: this.lineQuantity,
      budgetItemId: null,
      budgetItemName: null,
      suggestedBudgetItemId: null,
      minutes,
      description: this.lineDescription.trim() || null
    };
    if (this.editingLine === null) this.lines = [...this.lines, line];
    else this.lines = this.lines.map((existing, index) => index === this.editingLine ? line : existing);
    this.lineDialog = false;
  }

  private pathOf(task: WorkType): string {
    const subitem = this.workTypes.find(type => type.workTypeId === task.parentId);
    const item = subitem ? this.workTypes.find(type => type.workTypeId === subitem.parentId) : undefined;
    return [item?.name, subitem?.name, task.name].filter(Boolean).join(' > ');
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
        constructionId: line.constructionId, workTypeId: line.workTypeId!, minutes: line.minutes, quantity: line.quantity, description: line.description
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
}

function toMinutes(time: string | null): number | null {
  if (!time || !time.includes(':')) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return Number.isNaN(hours) || Number.isNaN(minutes) ? null : hours * 60 + minutes;
}
