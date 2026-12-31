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
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MaterialLine, MaterialNeededBy, MaterialRequest, MaterialStatus } from 'src/app/demo/api/employeeApp';
import { ConstructionNames } from 'src/app/demo/api/constructionNames';
import { parseLocalDate } from 'src/app/demo/service/localDate.interceptor';
import { EmployeeAppService } from 'src/app/demo/service/people/employeeApp.service';
import { WorkLogSubmissionService } from 'src/app/demo/service/people/workLogSubmission.service';
import { finalize } from 'rxjs';

interface DraftLine {
  name: string;
  unit: string | null;
  quantity: number;
}

const UNIT_LABELS: Record<string, string> = { KG: 'kg', OZ: 'oz', M2: 'm²', M3: 'm³', UN: 'un', LT: 'l', ML: 'ml', BALSEIRO: 'balseiro', VG: 'vg', CT: 'ct' };

@Component({
  selector: 'app-material-request',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, CalendarModule, ConfirmDialogModule, DialogModule, DropdownModule,
    InputNumberModule, InputTextModule, InputTextareaModule, TagModule, ToastModule],
  providers: [MessageService, ConfirmationService],
  templateUrl: './material-request.component.html'
})
export class MaterialRequestComponent implements OnInit {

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
  editingId: number | null = null;
  existingPhotoUrl: string | null = null;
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
  lineQuantity: number | null = 1;
  lineError: string | null = null;

  constructor(private employeeApp: EmployeeAppService, private submissionService: WorkLogSubmissionService,
              private messageService: MessageService, private confirmationService: ConfirmationService, private primengConfig: PrimeNGConfig) { }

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
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    this.employeeApp.getMaterialRequests().pipe(finalize(() => this.loading = false)).subscribe({
      next: (requests) => {
        this.requests = requests;
        this.loading = false;
      }
    });
  }

  newRequest(): void {
    this.editingId = null;
    this.existingPhotoUrl = null;
    this.constructionId = this.constructions.length === 1 ? this.constructions[0].constructionId : null;
    this.neededBy = 'TOMORROW';
    this.neededDate = null;
    this.lines = [];
    this.photo = null;
    this.note = '';
    this.submitted = false;
    this.formError = null;
    this.addingLine = false;
    this.formDialog = true;
  }

  editRequest(request: MaterialRequest): void {
    this.newRequest();
    this.editingId = request.materialRequestId;
    this.existingPhotoUrl = request.photoUrl;
    this.constructionId = request.constructionId;
    this.neededBy = request.neededBy;
    this.neededDate = request.neededBy === 'DATE' ? (parseLocalDate(request.neededDate) ?? null) : null;
    this.lines = request.lines.map(line => ({ name: line.name, unit: line.unit, quantity: line.quantity }));
    this.note = request.note ?? '';
  }

  deleteRequest(request: MaterialRequest): void {
    this.confirmationService.confirm({
      header: 'Eliminar pedido',
      message: `Eliminar o pedido de material para ${request.constructionName}?`,
      acceptLabel: 'Eliminar',
      rejectLabel: 'Voltar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.employeeApp.cancelMaterialRequest(request.materialRequestId).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Pedido eliminado' });
            this.loadRequests();
          },
          error: (err) => this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível eliminar o pedido.' })
        });
      }
    });
  }

  unitLabel(unit: string | null): string {
    return unit ? UNIT_LABELS[unit] ?? unit.toLowerCase() : '';
  }

  openLine(): void {
    this.lineText = '';
    this.lineQuantity = 1;
    this.lineError = null;
    this.addingLine = true;
  }

  addLine(): void {
    const name = this.lineText.trim();
    if (!name || !this.lineQuantity || this.lineQuantity <= 0) {
      this.lineError = 'Indique o material e a quantidade.';
      return;
    }
    this.lines = [...this.lines, { name, unit: null, quantity: this.lineQuantity }];
    this.addingLine = false;
  }

  cancelLine(): void {
    this.addingLine = false;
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
    const input = {
      constructionId: this.constructionId,
      neededBy: this.neededBy,
      neededDate: this.neededBy === 'DATE' ? this.neededDate : null,
      note: this.note.trim() || null,
      lines: this.lines.map(line => ({ name: line.name, quantity: line.quantity }))
    };
    const editing = this.editingId !== null;
    const call = editing
      ? this.employeeApp.updateMaterialRequest(this.editingId!, input, this.photo)
      : this.employeeApp.createMaterialRequest(input, this.photo);
    call.subscribe({
      next: () => {
        this.sending = false;
        this.messageService.add(editing
          ? { severity: 'success', summary: 'Pedido atualizado' }
          : { severity: 'success', summary: 'Pedido enviado', detail: 'O responsável vai ser avisado.' });
        this.editingId = null;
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
          ? 'Sem ligação. O pedido não foi guardado: tente de novo quando tiver rede.'
          : err?.error?.message ?? 'Não foi possível guardar o pedido.';
      }
    });
  }

  private openIds = new Set<number>();

  isOpen(id: number): boolean {
    return this.openIds.has(id);
  }

  toggle(id: number): void {
    if (!this.openIds.delete(id)) this.openIds.add(id);
  }

  summary(request: MaterialRequest): string {
    const count = request.lines.length;
    return `${count} ${count === 1 ? 'material' : 'materiais'}`;
  }

  info(request: MaterialRequest): string {
    const date = parseLocalDate(request.neededDate)!;
    const day = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
    const parts: string[] = [];
    const ordered = request.lines.filter(line => line.status === 'ORDERED').length;
    const delivered = request.lines.filter(line => line.status === 'DELIVERED').length;
    const rejected = request.lines.filter(line => line.status === 'REJECTED').length;
    if (ordered) parts.push(`${ordered} ${ordered === 1 ? 'encomendado' : 'encomendados'}`);
    if (delivered) parts.push(`${delivered} ${delivered === 1 ? 'entregue' : 'entregues'}`);
    if (rejected) parts.push(`${rejected} ${rejected === 1 ? 'recusado' : 'recusados'}`);
    return parts.length ? `Para ${day}, ${parts.join(', ')}` : `Para ${day}`;
  }

  lineInfo(line: MaterialLine): string {
    if (line.status === 'DELIVERED') {
      const date = line.deliveredDate ? parseLocalDate(line.deliveredDate) : null;
      const day = date ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}` : '';
      const place = line.deliveryPlace === 'WAREHOUSE' ? 'no armazém' : 'na obra';
      return `Entregue ${place}${day ? ', ' + day : ''}`;
    }
    if (line.status === 'REJECTED') return `Recusado: ${line.rejectionReason ?? ''}`;
    if (line.status === 'ORDERED') return 'Encomendado';
    return '';
  }

  canChange(request: MaterialRequest): boolean {
    return request.lines.every(line => line.status === 'PENDING');
  }
}
