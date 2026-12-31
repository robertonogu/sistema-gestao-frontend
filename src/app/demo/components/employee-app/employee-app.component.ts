import { CommonModule, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt-PT';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { forkJoin } from 'rxjs';
import { HomeDay, HomeRecord, MyHome, MyVacation } from 'src/app/demo/api/employeeApp';
import { WorkLogSubmissionStatus } from 'src/app/demo/api/workLogSubmission';
import { AuthService } from 'src/app/demo/service/auth/auth.service';
import { formatHours } from 'src/app/demo/service/hours';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeAppService } from 'src/app/demo/service/people/employeeApp.service';

registerLocaleData(localePt, 'pt');

interface StripCell {
  weekday: string;
  day: string;
  label: string;
  title: string;
  bg: string;
  border: string;
  fg: string;
  clickable: boolean;
  date: string;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const PALETTE = {
  approved: { bg: '#F0FDF4', border: '1px solid #BBF7D0', fg: '#15803D' },
  pending: { bg: '#FEFCE8', border: '1px solid #FDE68A', fg: '#A16207' },
  review: { bg: '#FFF7ED', border: '1px solid #FDBA74', fg: '#C2410C' },
  missing: { bg: '#FEF2F2', border: '1px solid #FCA5A5', fg: '#B91C1C' },
  today: { bg: '#FFFBEB', border: '1.5px solid #F59E0B', fg: '#B45309' },
  absence: { bg: '#EEF2FF', border: '1px solid #C7D2FE', fg: '#4338CA' },
  off: { bg: '#F9FAFB', border: '1px solid #F3F4F6', fg: '#6B7280' }
};

@Component({
  selector: 'app-employee-app',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, ProgressBarModule, TagModule, ToastModule],
  providers: [MessageService],
  templateUrl: './employee-app.component.html'
})
export class EmployeeAppComponent implements OnInit {

  readonly statusLabels: Record<WorkLogSubmissionStatus, { label: string, severity: 'warning' | 'success' | 'danger' }> = {
    PENDING: { label: 'Pendente', severity: 'warning' },
    APPROVED: { label: 'Aprovado', severity: 'success' },
    REJECTED: { label: 'Recusado', severity: 'danger' }
  };

  loading = true;
  loadError: string | null = null;
  home: MyHome | null = null;
  vacation: MyVacation | null = null;
  strip: StripCell[] = [];

  constructor(public authService: AuthService, private employeeApp: EmployeeAppService, private router: Router,
              private messageService: MessageService) { }

  ngOnInit(): void {
    this.load();
    if (history.state?.sent) {
      this.messageService.add({ severity: 'success', summary: 'Registo enviado', detail: 'Fica pendente até o escritório o aprovar.' });
    }
  }

  load(): void {
    this.loading = true;
    this.loadError = null;
    forkJoin({ home: this.employeeApp.getHome(), vacation: this.employeeApp.getVacation() }).subscribe({
      next: ({ home, vacation }) => {
        this.home = home;
        this.vacation = vacation;
        this.strip = home.lastSevenDays.map(day => this.toCell(day));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.loadError = err?.status === 0 ? 'Sem ligação. Verifique a internet e tente de novo.' : 'Não foi possível carregar os dados.';
      }
    });
  }

  get isWeekendOrHoliday(): boolean {
    const today = this.home?.lastSevenDays.find(d => d.today);
    return today?.state === 'WEEKEND' || today?.state === 'HOLIDAY' || today?.state === 'ABSENCE';
  }

  get firstName(): string {
    return (this.authService.session?.name ?? '').split(' ')[0];
  }

  get initials(): string {
    const parts = (this.authService.session?.name ?? '').trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  get todayLabel(): string {
    const date = parseLocalDate(this.home?.today) ?? new Date();
    return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
  }

  get daysToSchedule(): number {
    return this.vacation?.totalToSchedule ?? 0;
  }

  get daysTotal(): number {
    if (!this.vacation) return 0;
    return this.vacation.current.total + (this.vacation.carriedOver?.total ?? 0);
  }

  get daysPercent(): number {
    return this.daysTotal ? Math.round((this.daysToSchedule / this.daysTotal) * 100) : 0;
  }

  get pendingVacation(): string | null {
    const pending = this.vacation?.requests.filter(r => r.status === 'PENDING') ?? [];
    if (!pending.length) return null;
    const first = pending[0];
    const range = this.formatRange(first.initialDate, first.finalDate);
    return pending.length === 1 ? `1 pedido à espera de aprovação: ${range}` : `${pending.length} pedidos à espera de aprovação`;
  }

  formatRange(initial: string, final: string): string {
    const start = parseLocalDate(initial)!;
    const end = parseLocalDate(final)!;
    if (start.getTime() === end.getTime()) return `${start.getDate()} de ${MONTHS[start.getMonth()]}`;
    if (start.getMonth() === end.getMonth()) return `${start.getDate()} a ${end.getDate()} de ${MONTHS[end.getMonth()]}`;
    return `${start.getDate()} de ${MONTHS[start.getMonth()]} a ${end.getDate()} de ${MONTHS[end.getMonth()]}`;
  }

  recordTitle(record: HomeRecord): string {
    const date = parseLocalDate(record.date)!;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${WEEKDAYS_LONG[date.getDay()]}, ${day}/${month}`;
  }

  recordFooter(record: HomeRecord): string {
    if (record.status === 'APPROVED') return 'Aprovado: já não pode ser alterado';
    if (record.status === 'REJECTED') return record.editable ? 'Toque para corrigir e voltar a enviar' : 'Fale com o escritório para corrigir';
    return record.editable ? 'Toque para editar enquanto estiver pendente' : 'Registo antigo: fale com o escritório para o alterar';
  }

  formatHours = formatHours;

  openRecord(record: HomeRecord): void {
    if (record.editable) this.router.navigate(['/app/registar'], { queryParams: { date: record.date } });
  }

  openDay(cell: StripCell): void {
    if (cell.clickable) this.router.navigate(['/app/registar'], { queryParams: { date: cell.date } });
  }

  private toCell(day: HomeDay): StripCell {
    const date = parseLocalDate(day.date)!;
    const base = { weekday: WEEKDAYS[date.getDay()], day: String(date.getDate()).padStart(2, '0'), date: day.date, clickable: false };
    const hours = shortHours(day.hours);
    switch (day.state) {
      case 'REGISTERED':
        if (day.recordStatus === 'APPROVED') return { ...base, label: `${hours} ✓`, title: 'Aprovado', ...PALETTE.approved };
        return { ...base, label: hours, title: 'Pendente', ...PALETTE.pending };
      case 'TO_REVIEW':
        return { ...base, label: 'Rever', title: 'Recusado, precisa de correção', ...PALETTE.review };
      case 'MISSING':
        return { ...base, label: 'Falta', title: 'Falta, dia sem registo', ...PALETTE.missing };
      case 'HOLIDAY':
        return { ...base, label: 'Feriado', title: 'Feriado', ...PALETTE.off };
      case 'WEEKEND':
        return { ...base, label: '–', title: 'Fim de semana', ...PALETTE.off };
      case 'ABSENCE':
        return { ...base, label: 'Ausente', title: 'Ausência', ...PALETTE.absence };
      default:
        return { ...base, label: 'Hoje', title: 'Ainda sem registo', clickable: true, ...PALETTE.today };
    }
  }
}

function shortHours(value: number): string {
  const hours = Math.floor(value);
  const minutes = Math.round((value - hours) * 60);
  return minutes ? `${hours}h${String(minutes).padStart(2, '0')}` : `${hours}h`;
}
