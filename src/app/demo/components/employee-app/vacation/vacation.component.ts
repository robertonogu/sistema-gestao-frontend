import { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService, PrimeNGConfig } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { AbsenceKind, AbsenceReport, AbsenceReportStatus, MyVacation, RequestStatus, VacationBucket, VacationPreview } from 'src/app/demo/api/employeeApp';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeAppService } from 'src/app/demo/service/people/employeeApp.service';

type Severity = 'warning' | 'success' | 'danger' | 'info';

interface RequestRow {
  kind: 'Férias' | 'Falta';
  sortDate: string;
  requestId: number | null;
  initial: string;
  final: string;
  when: string;
  detail: string;
  status: string;
  severity: Severity;
  reason: string | null;
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

@Component({
  selector: 'app-vacation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, CalendarModule, ConfirmDialogModule, DialogModule, DropdownModule, ProgressBarModule, TagModule, ToastModule],
  providers: [MessageService, ConfirmationService],
  templateUrl: './vacation.component.html'
})
export class VacationComponent implements OnInit {

  readonly absenceTypes: { label: string, value: AbsenceKind }[] = [
    { label: 'Doença ou baixa', value: 'SICK_LEAVE' },
    { label: 'Consulta, assistência ou outro motivo', value: 'JUSTIFIED_ABSENCE' },
    { label: 'Acidente de trabalho', value: 'WORK_ACCIDENT' },
    { label: 'Casamento', value: 'MARRIAGE' },
    { label: 'Falecimento de familiar', value: 'BEREAVEMENT' },
    { label: 'Nascimento de filho', value: 'CHILDBIRTH' },
    { label: 'Licença sem vencimento', value: 'UNPAID_LEAVE' }
  ];

  private readonly absenceLabels = new Map<AbsenceKind, string>([
    ...this.absenceTypes.map(t => [t.value, t.label] as [AbsenceKind, string]),
    ['UNJUSTIFIED_ABSENCE', 'Falta injustificada'], ['VACATION', 'Férias']
  ]);

  loading = true;
  loadError: string | null = null;
  vacation: MyVacation | null = null;
  rows: RequestRow[] = [];
  today = new Date();
  maxDate = new Date(new Date().getFullYear() + 1, 11, 31);

  vacationDialog = false;
  editingRequestId: number | null = null;
  vacationRange: Date[] | null = null;
  preview: VacationPreview | null = null;
  previewError: string | null = null;
  previewing = false;
  sending = false;

  absenceDialog = false;
  absenceType: AbsenceKind | null = null;
  absenceRange: Date[] | null = null;
  attachment: File | null = null;
  absenceError: string | null = null;
  absenceSubmitted = false;

  constructor(private employeeApp: EmployeeAppService, private messageService: MessageService, private confirmationService: ConfirmationService,
              private primengConfig: PrimeNGConfig) { }

  ngOnInit(): void {
    this.primengConfig.setTranslation({
      dayNames: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
      dayNamesShort: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
      dayNamesMin: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
      monthNames: MONTHS,
      monthNamesShort: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
      firstDayOfWeek: 1,
      today: 'Hoje',
      clear: 'Limpar'
    });
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadError = null;
    this.employeeApp.getVacation().subscribe({
      next: (vacation) => {
        this.vacation = vacation;
        this.employeeApp.getAbsenceReports().subscribe({
          next: (reports) => {
            this.rows = this.buildRows(vacation, reports);
            this.loading = false;
          },
          error: () => this.fail()
        });
      },
      error: () => this.fail()
    });
  }

  bucketPercent(bucket: VacationBucket): number {
    return bucket.total ? Math.round((bucket.remaining / bucket.total) * 100) : 0;
  }

  daysUntil(value: string): number {
    const target = parseLocalDate(value)!;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((target.getTime() - today.getTime()) / 86400000));
  }

  formatDate(value: string): string {
    const date = parseLocalDate(value)!;
    const year = date.getFullYear() !== new Date().getFullYear() ? ` de ${date.getFullYear()}` : '';
    return `${date.getDate()} de ${MONTHS[date.getMonth()]}${year}`;
  }

  openVacation(row?: RequestRow): void {
    this.editingRequestId = row?.requestId ?? null;
    this.vacationRange = row ? [parseLocalDate(row.initial)!, parseLocalDate(row.final)!] : null;
    this.preview = null;
    this.previewError = null;
    this.vacationDialog = true;
    if (row) this.onVacationRangeChange();
  }

  cancelVacation(row: RequestRow): void {
    this.confirmationService.confirm({
      header: 'Cancelar pedido',
      message: `Cancelar o pedido de férias de ${row.when}?`,
      accept: () => {
        this.employeeApp.cancelVacationRequest(row.requestId!).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Pedido cancelado' });
            this.load();
          },
          error: (err) => this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível cancelar.' })
        });
      }
    });
  }

  onVacationRangeChange(): void {
    this.preview = null;
    this.previewError = null;
    const [start, end] = this.vacationRange ?? [];
    if (!start || !end) return;
    this.previewing = true;
    this.employeeApp.previewVacation(start, end, this.editingRequestId ?? undefined).subscribe({
      next: (preview) => {
        this.preview = preview;
        this.previewing = false;
      },
      error: (err) => {
        this.previewing = false;
        this.previewError = err?.error?.message ?? 'Não foi possível calcular os dias.';
      }
    });
  }

  sendVacation(): void {
    const [start, end] = this.vacationRange ?? [];
    if (!start || !end || !this.preview) return;
    this.sending = true;
    const editing = this.editingRequestId !== null;
    const request: Observable<unknown> = editing
      ? this.employeeApp.updateVacationRequest(this.editingRequestId!, start, end)
      : this.employeeApp.createVacationRequest(start, end);
    request.subscribe({
      next: () => {
        this.sending = false;
        this.vacationDialog = false;
        this.messageService.add({ severity: 'success', summary: editing ? 'Pedido atualizado' : 'Pedido enviado', detail: 'Fica pendente até o escritório o aprovar.' });
        this.load();
      },
      error: (err) => {
        this.sending = false;
        this.previewError = err?.error?.message ?? 'Não foi possível enviar o pedido.';
      }
    });
  }

  openAbsence(): void {
    this.absenceType = null;
    this.absenceRange = null;
    this.attachment = null;
    this.absenceError = null;
    this.absenceSubmitted = false;
    this.absenceDialog = true;
  }

  onFileChange(event: Event): void {
    this.attachment = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  clearFile(input: HTMLInputElement): void {
    input.value = '';
    this.attachment = null;
  }

  sendAbsence(): void {
    this.absenceSubmitted = true;
    this.absenceError = null;
    const [start, end] = this.absenceRange ?? [];
    if (!this.absenceType || !start) {
      this.absenceError = 'Escolha o tipo de falta e o dia.';
      return;
    }
    this.sending = true;
    this.employeeApp.createAbsenceReport(this.absenceType, start, end ?? null, this.attachment).subscribe({
      next: () => {
        this.sending = false;
        this.absenceDialog = false;
        this.messageService.add({ severity: 'success', summary: 'Falta comunicada', detail: 'Fica por justificar até o escritório a validar.' });
        this.load();
      },
      error: (err) => {
        this.sending = false;
        this.absenceError = err?.error?.message ?? 'Não foi possível comunicar a falta.';
      }
    });
  }

  private fail(): void {
    this.loading = false;
    this.loadError = 'Não foi possível carregar as férias.';
  }

  private buildRows(vacation: MyVacation, reports: AbsenceReport[]): RequestRow[] {
    const vacationRows: RequestRow[] = vacation.requests.map(request => ({
      kind: 'Férias',
      sortDate: request.initialDate,
      requestId: request.status === 'PENDING' ? request.vacationRequestId : null,
      initial: request.initialDate,
      final: request.finalDate,
      when: `${this.range(request.initialDate, request.finalDate)}, ${request.workingDays} ${request.workingDays === 1 ? 'dia útil' : 'dias úteis'}`,
      detail: request.description,
      ...this.requestStatus(request.status),
      reason: request.rejectionReason
    }));
    const reportRows: RequestRow[] = reports.map(report => ({
      kind: 'Falta',
      sortDate: report.initialDate,
      requestId: null,
      initial: report.initialDate,
      final: report.finalDate,
      when: `${this.range(report.initialDate, report.finalDate)}, ${report.workingDays} ${report.workingDays === 1 ? 'dia' : 'dias'}`,
      detail: `${this.absenceLabels.get(report.absenceType) ?? report.absenceType}${report.attachmentUrl ? ', comprovativo enviado' : ''}`,
      ...this.reportStatus(report.status),
      reason: null
    }));
    return [...vacationRows, ...reportRows].sort((a, b) => b.sortDate.localeCompare(a.sortDate));
  }

  private range(initial: string, final: string): string {
    if (initial === final) return this.formatDate(initial);
    const start = parseLocalDate(initial)!;
    const end = parseLocalDate(final)!;
    if (start.getMonth() === end.getMonth()) return `${start.getDate()} a ${end.getDate()} de ${MONTHS[end.getMonth()]}`;
    return `${this.formatDate(initial)} a ${this.formatDate(final)}`;
  }

  private requestStatus(status: RequestStatus): { status: string, severity: Severity } {
    if (status === 'APPROVED') return { status: 'Aprovado', severity: 'success' };
    if (status === 'REJECTED') return { status: 'Recusado', severity: 'danger' };
    return { status: 'Pendente', severity: 'warning' };
  }

  private reportStatus(status: AbsenceReportStatus): { status: string, severity: Severity } {
    if (status === 'JUSTIFIED') return { status: 'Justificada', severity: 'success' };
    if (status === 'UNJUSTIFIED') return { status: 'Injustificada', severity: 'danger' };
    return { status: 'Por justificar', severity: 'warning' };
  }
}
