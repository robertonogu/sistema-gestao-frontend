import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService, PrimeNGConfig } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ArticleOption, MaterialNeededBy, MaterialRequest, MaterialStatus } from 'src/app/demo/api/employeeApp';
import { Subject, Subscription, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { ConstructionNames } from 'src/app/demo/api/constructionNames';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeAppService } from 'src/app/demo/service/people/employeeApp.service';
import { WorkLogSubmissionService } from 'src/app/demo/service/people/workLogSubmission.service';

interface DraftLine {
  name: string;
  unit: string | null;
  quantity: number;
  handwritten: boolean;
}

const UNIT_LABELS: Record<string, string> = { KG: 'kg', OZ: 'oz', M2: 'm²', M3: 'm³', UN: 'un', LT: 'l', ML: 'ml', BALSEIRO: 'balseiro', VG: 'vg', CT: 'ct' };

@Component({
  selector: 'app-material-request',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, CalendarModule, DialogModule, DropdownModule,
    InputNumberModule, InputTextModule, InputTextareaModule, TagModule, ToastModule],
  providers: [MessageService],
  templateUrl: './material-request.component.html'
})
export class MaterialRequestComponent implements OnInit, OnDestroy {

  readonly whenOptions: { label: string, value: MaterialNeededBy }[] = [
    { label: 'Hoje', value: 'TODAY' },
    { label: 'Amanhã', value: 'TOMORROW' },
    { label: 'Esta semana', value: 'THIS_WEEK' },
    { label: 'Data', value: 'DATE' }
  ];

  readonly statusLabels: Record<MaterialStatus, { label: string, severity: 'warning' | 'info' | 'success' | 'danger' }> = {
    PENDING: { label: 'Pendente', severity: 'warning' },
    ORDERED: { label: 'Encomendado', severity: 'info' },
    DELIVERED: { label: 'Entregue', severity: 'success' },
    REJECTED: { label: 'Recusado', severity: 'danger' }
  };

  formDialog = false;
  addingLine = false;
  constructions: ConstructionNames[] = [];
  requests: MaterialRequest[] = [];
  loading = true;

  constructionId: number | null = null;
  neededBy: MaterialNeededBy = 'TOMORROW';
  neededDate: Date | null = null;
  today = new Date();
  lines: DraftLine[] = [];
  photo: File | null = null;
  note = '';
  submitted = false;
  formError: string | null = null;
  sending = false;

  lineText = '';
  selectedOption: ArticleOption | null = null;
  lineQuantity: number | null = 1;
  lineError: string | null = null;
  suggestions: ArticleOption[] = [];
  searching = false;

  private searchTerms = new Subject<string>();
  private searchSubscription = new Subscription();

  constructor(private employeeApp: EmployeeAppService, private submissionService: WorkLogSubmissionService,
              private messageService: MessageService, private primengConfig: PrimeNGConfig) { }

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
    this.submissionService.getMyConstructions().subscribe(constructions => {
      this.constructions = constructions;
      if (constructions.length === 1) this.constructionId = constructions[0].constructionId;
    });
    this.searchSubscription = this.searchTerms.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      tap(() => this.searching = true),
      switchMap(term => term ? this.employeeApp.searchArticles(term) : of([] as ArticleOption[]))
    ).subscribe({
      next: (options) => {
        this.suggestions = options;
        this.searching = false;
      },
      error: () => this.searching = false
    });
    this.loadRequests();
  }

  ngOnDestroy(): void {
    this.searchSubscription.unsubscribe();
  }

  loadRequests(): void {
    this.loading = true;
    this.employeeApp.getMaterialRequests().subscribe({
      next: (requests) => {
        this.requests = requests;
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  newRequest(): void {
    this.submitted = false;
    this.formError = null;
    this.addingLine = false;
    this.formDialog = true;
  }

  unitLabel(unit: string | null): string {
    return unit ? UNIT_LABELS[unit] ?? unit.toLowerCase() : '';
  }

  onLineTextChange(text: string): void {
    this.lineText = text;
    this.selectedOption = null;
    const term = text.trim();
    if (!term) this.suggestions = [];
    this.searchTerms.next(term);
  }

  pickSuggestion(option: ArticleOption): void {
    this.lineText = option.name;
    this.selectedOption = option;
    this.suggestions = [];
  }

  openLine(): void {
    this.lineText = '';
    this.selectedOption = null;
    this.lineQuantity = 1;
    this.lineError = null;
    this.suggestions = [];
    this.addingLine = true;
  }

  addLine(): void {
    const chosen = this.selectedOption;
    const name = this.lineText.trim();
    if (!name || !this.lineQuantity || this.lineQuantity <= 0) {
      this.lineError = 'Indique o material e a quantidade.';
      return;
    }
    this.lines = [...this.lines, { name, unit: chosen?.unit ?? null, quantity: this.lineQuantity, handwritten: !chosen }];
    this.addingLine = false;
  }

  cancelLine(): void {
    this.addingLine = false;
    this.suggestions = [];
  }

  removeLine(index: number): void {
    this.lines = this.lines.filter((_, i) => i !== index);
  }

  onPhotoChange(event: Event): void {
    this.photo = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  send(): void {
    this.submitted = true;
    this.formError = null;
    if (!this.constructionId) {
      this.formError = 'Escolha a obra.';
      return;
    }
    if (this.neededBy === 'DATE' && !this.neededDate) {
      this.formError = 'Escolha a data.';
      return;
    }
    if (!this.lines.length) {
      this.formError = 'Adicione pelo menos um material.';
      return;
    }
    this.sending = true;
    this.employeeApp.createMaterialRequest({
      constructionId: this.constructionId,
      neededBy: this.neededBy,
      neededDate: this.neededBy === 'DATE' ? this.neededDate : null,
      note: this.note.trim() || null,
      lines: this.lines.map(line => ({ name: line.name, quantity: line.quantity }))
    }, this.photo).subscribe({
      next: () => {
        this.sending = false;
        this.messageService.add({ severity: 'success', summary: 'Pedido enviado', detail: 'O responsável vai ser avisado.' });
        this.lines = [];
        this.note = '';
        this.photo = null;
        this.submitted = false;
        this.formDialog = false;
        this.loadRequests();
      },
      error: (err) => {
        this.sending = false;
        this.formError = err?.status === 0
          ? 'Sem ligação. O pedido não foi enviado: tente de novo quando tiver rede.'
          : err?.error?.message ?? 'Não foi possível enviar o pedido.';
      }
    });
  }

  summary(request: MaterialRequest): string {
    const first = request.lines[0];
    if (!first) return '';
    const base = `${first.name}, ${first.quantity} ${this.unitLabel(first.unit)}`.trim();
    return request.lines.length > 1 ? `${base} e mais ${request.lines.length - 1}` : base;
  }

  info(request: MaterialRequest): string {
    if (request.status === 'DELIVERED') {
      const date = request.deliveredDate ? parseLocalDate(request.deliveredDate) : null;
      const day = date ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}` : '';
      const place = request.deliveryPlace === 'WAREHOUSE' ? 'no armazém' : 'na obra';
      return `Entregue ${place}, ${day}`;
    }
    if (request.status === 'REJECTED') return `Recusado: ${request.rejectionReason ?? ''}`;
    const date = parseLocalDate(request.neededDate)!;
    const day = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
    return `${request.constructionName}, para ${day}`;
  }
}
