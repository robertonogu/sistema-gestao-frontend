import { HttpClient } from '@angular/common/http';
import { Location } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import * as ExcelJS from 'exceljs';
import { MessageService } from 'primeng/api';
import { forkJoin } from 'rxjs';
import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { ConstructionService } from 'src/app/demo/service/construction/constructionService';
import { CostTotals } from './obra-format';

@Component({
  templateUrl: './details-construction.component.html',
  host: { class: 'dash-page' },
  providers: [MessageService]
})
export class DetailsConstructionComponent implements OnInit {

  constructionDetails!: ConstructionDetails;
  constructionId = -1;
  exportingMaterials = false;
  loadError = '';
  costBreakdownTotals: CostTotals = { materials: 0, labor: 0, externalServices: 0, indirect: 0, subtotal: 0 };

  private readonly materialsTemplateUrl = 'assets/Mapa Materiais - Template.xlsx';
  private readonly materialsTemplateSheet = 'Mapa de materiais';
  private readonly materialsTemplateFirstDataRow = 4;

  constructor(
    private constructionService: ConstructionService,
    private http: HttpClient,
    private route: ActivatedRoute,
    private location: Location,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.constructionId = Number(this.route.snapshot.params['constructionId']);
    this.load();
  }

  load(): void {
    this.loadError = '';
    this.constructionService.getConstructionDetails(this.constructionId).subscribe({
      next: (data) => {
        if (!data || typeof data !== 'object') {
          this.loadError = 'O servidor devolveu uma resposta vazia.';
          return;
        }
        this.constructionDetails = data;
        this.costBreakdownTotals = this.computeBreakdownTotals();
      },
      error: (err) => {
        console.error('Erro ao carregar a obra', err);
        if (err?.status === 404) this.loadError = 'Esta obra não existe ou foi removida.';
        else if (err?.status === 0) this.loadError = 'Sem resposta do servidor. Verifique a ligação.';
        else if (err?.status === 200) this.loadError = 'A resposta do servidor veio incompleta ou inválida.';
        else this.loadError = 'Ocorreu um erro (' + (err?.status ?? 'desconhecido') + '). Tente novamente.';
      },
    });
  }

  back(): void { this.location.back(); }

  exportMaterials(): void {
    this.exportingMaterials = true;

    forkJoin({
      materials: this.constructionService.getMaterialsExport(this.constructionId),
      template: this.http.get(this.materialsTemplateUrl, { responseType: 'arraybuffer' })
    }).subscribe({
      next: ({ materials, template }) => {
        this.generateMaterialsWorkbook(materials, template)
          .catch(() => {
            this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível gerar o ficheiro de materiais.' });
          })
          .finally(() => { this.exportingMaterials = false; });
      },
      error: () => {
        this.exportingMaterials = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível exportar os materiais.' });
      }
    });
  }

  private async generateMaterialsWorkbook(materials: any[], template: ArrayBuffer): Promise<void> {
    if (!materials.length) {
      this.messageService.add({ severity: 'info', summary: 'Sem materiais', detail: 'Não há materiais para exportar nesta obra.' });
      return;
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(template);

    const worksheet = workbook.getWorksheet(this.materialsTemplateSheet);
    if (!worksheet) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'O template de Excel não tem a folha esperada.' });
      return;
    }

    const rows = materials.map(m => ([
      m.date ? new Date(m.date).toLocaleDateString('pt-PT') : '',
      m.supplier,
      m.documentNumber,
      m.description,
      m.quantity,
      m.unit,
      m.netValue,
      m.rubrica,
      m.item ?? ''
    ]));

    this.writeRowsPreservingStyle(worksheet, rows, this.materialsTemplateFirstDataRow);

    const constructionLabel = this.constructionDetails?.constructionNumber || this.constructionId;
    const buffer = await workbook.xlsx.writeBuffer();
    this.downloadBlob(buffer, `materiais_obra_${constructionLabel}.xlsx`);
  }

  private writeRowsPreservingStyle(worksheet: ExcelJS.Worksheet, rows: (string | number)[][], firstDataRow: number): void {
    const templateRow = worksheet.getRow(firstDataRow);
    const templateStyles: (Partial<ExcelJS.Style> | undefined)[] = (rows[0] ?? []).map((_, colIndex) => {
      const style = templateRow.getCell(colIndex + 1).style;
      return style ? JSON.parse(JSON.stringify(style)) : undefined;
    });

    rows.forEach((row, rowIndex) => {
      const excelRow = worksheet.getRow(firstDataRow + rowIndex);
      row.forEach((value, colIndex) => {
        const cell = excelRow.getCell(colIndex + 1);
        const templateStyle = templateStyles[colIndex];
        if (templateStyle) {
          cell.style = JSON.parse(JSON.stringify(templateStyle));
        }
        cell.value = value === '' ? null : value;
      });
      excelRow.commit();
    });
  }

  private downloadBlob(buffer: ExcelJS.Buffer, fileName: string): void {
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  get costBreakdownRows() {
    return this.constructionDetails?.costBreakdownByItem ?? [];
  }

  private computeBreakdownTotals() {
    return this.costBreakdownRows
      .filter(row => row.level === 0)
      .reduce(
        (acc, row) => ({
          materials: acc.materials + row.materials,
          labor: acc.labor + row.labor,
          externalServices: acc.externalServices + row.externalServices,
          indirect: acc.indirect + row.indirect,
          subtotal: acc.subtotal + row.subtotal,
        }),
        { materials: 0, labor: 0, externalServices: 0, indirect: 0, subtotal: 0 }
      );
  }
}
