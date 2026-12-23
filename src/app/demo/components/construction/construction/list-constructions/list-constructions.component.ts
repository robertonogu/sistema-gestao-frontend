import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Construction } from 'src/app/demo/api/construction';
import { ConstructionService } from 'src/app/demo/service/construction/constructionService';

@Component({
  templateUrl: './list-constructions.component.html',
  providers: [MessageService],
  styles: [`
    :host {
      --dash-font: 'Instrument Sans Variable', 'Poppins', sans-serif;
      --dash-display: 'Bricolage Grotesque Variable', 'Poppins', sans-serif;
      --font-family: var(--dash-font);
      display: block;
      font-family: var(--dash-font);
    }

    .list-page { display: flex; flex-direction: column; gap: 28px; }

    .page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .page-title { margin: 0; font-family: var(--dash-display); font-size: 1.8rem; font-weight: 650; letter-spacing: -0.02em; line-height: 1.1; }
    .page-sub { margin: 6px 0 0; color: var(--text-color-secondary); font-size: 0.95rem; }
    .page-actions { display: flex; gap: 8px; }

    .section-head { display: flex; align-items: baseline; gap: 12px; margin-bottom: 14px; }
    .section-title { margin: 0; font-family: var(--dash-display); font-size: 1.15rem; font-weight: 600; letter-spacing: -0.01em; }
    .section-sub { color: var(--text-color-secondary); font-size: 0.85rem; }

    .fav-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
    .fav-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: 14px;
      overflow: hidden;
      cursor: pointer;
      transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
    }
    .fav-card:hover, .fav-card:focus-visible { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0, 0, 0, .08); border-color: var(--primary-color); outline: none; }
    .fav-media { position: relative; }
    .favourite-img { width: 100%; height: 140px; object-fit: cover; display: block; background: var(--surface-100); }
    .fav-star {
      position: absolute; top: 10px; left: 10px; width: 32px; height: 32px; border-radius: 50%;
      border: 0; cursor: pointer; display: flex; align-items: center; justify-content: center;
      background: rgba(255, 255, 255, .92); color: #f5a524; box-shadow: 0 1px 4px rgba(0, 0, 0, .2);
    }
    .fav-star:hover { background: #fff; }
    .fav-body { padding: 14px 16px 16px; }
    .fav-name { font-family: var(--dash-display); font-weight: 600; font-size: 1.05rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fav-client { color: var(--text-color-secondary); font-size: 0.85rem; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fav-progress { display: flex; align-items: center; gap: 10px; margin: 14px 0 12px; }
    .fav-progress-bar { flex: 1; height: 6px; border-radius: 999px; background: var(--surface-200); overflow: hidden; }
    .fav-progress-bar span { display: block; height: 100%; border-radius: 999px; background: var(--green-500); }
    .fav-progress-pct { font-size: 0.8rem; font-weight: 600; color: var(--text-color-secondary); min-width: 2.4rem; text-align: right; font-variant-numeric: tabular-nums; }
    .fav-values { display: flex; justify-content: space-between; gap: 12px; }
    .fav-label { font-size: 0.75rem; color: var(--text-color-secondary); text-transform: uppercase; letter-spacing: .04em; }
    .fav-amount { font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px; }
    .fav-in { color: var(--green-600); }
    .fav-out { color: var(--red-500); }

    .table-card { padding: 0; overflow: hidden; border-radius: 14px; }
    :host ::ng-deep .construction-table .p-datatable-thead > tr > th {
      background: transparent; font-size: 0.75rem; text-transform: uppercase; letter-spacing: .05em;
      color: var(--text-color-secondary); font-weight: 600; padding: 14px 16px; border-width: 0 0 1px 0;
    }
    :host ::ng-deep .construction-table .p-datatable-tbody > tr > td { padding: 14px 16px; border-width: 0 0 1px 0; }
    :host ::ng-deep .construction-table .p-datatable-tbody > tr:hover { background: var(--surface-hover); }
    :host ::ng-deep .construction-table .p-paginator { border-width: 0; padding: 12px 16px; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    th.num { text-align: right; }
    .in { color: var(--green-600); font-weight: 600; }
    .out { color: var(--red-500); font-weight: 600; }
    .col-star { width: 3rem; }
    .col-actions { width: 7rem; text-align: right; white-space: nowrap; }
    .row-name { font-weight: 600; }
    .row-code { font-size: 0.8rem; color: var(--text-color-secondary); margin-top: 2px; }
    .star-btn { border: 0; background: transparent; cursor: pointer; color: var(--surface-400); padding: 6px; border-radius: 50%; font-size: 1rem; }
    .star-btn:hover { color: #f5a524; background: var(--surface-100); }
    .star-btn.is-on { color: #f5a524; }
    .empty-cell { text-align: center; padding: 40px 16px; color: var(--text-color-secondary); }
    .empty-cell i { font-size: 2rem; margin-bottom: 8px; display: block; }

    @media (max-width: 1199px) {
      .fav-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }

    @media (max-width: 991px) {
      .col-client { display: none; }
    }

    @media (max-width: 767px) {
      .list-page { gap: 20px; }
      .page-title { font-size: 1.5rem; }
      .fav-grid { grid-template-columns: 1fr; }
      .favourite-img { height: 120px; }

      :host ::ng-deep .construction-table .p-datatable-thead { display: none; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px 10px; padding: 16px;
        border-bottom: 1px solid var(--surface-border); position: relative;
      }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td { display: block; padding: 0; border: 0; text-align: left; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-name { grid-column: 1 / -1; padding-right: 120px; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-name .row-name { font-family: var(--dash-display); font-size: 1.05rem; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-client {
        display: block; grid-column: 1 / -1; color: var(--text-color-secondary); font-size: 0.85rem; margin-bottom: 12px;
      }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-client::before { display: none; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-star { position: absolute; top: 10px; right: 84px; width: auto; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-actions {
        position: absolute; top: 6px; right: 6px; width: auto; display: flex; gap: 0;
      }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.col-actions .p-button { width: 2rem; height: 2rem; }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.num {
        display: flex; flex-direction: column; gap: 2px; text-align: left; font-size: 0.95rem; font-weight: 600;
        background: var(--surface-50); border-radius: 8px; padding: 8px 10px;
      }
      :host ::ng-deep .construction-table .p-datatable-tbody > tr > td.num::before {
        content: attr(data-label); color: var(--text-color-secondary); font-weight: 500; font-size: 0.68rem;
        text-transform: uppercase; letter-spacing: .04em;
      }
    }
  `]
})

export class ListConstructionsComponent implements OnInit {

  isFirstLoad: boolean = true;

  favouriteConstructions: Construction[] = [];

  loading!: boolean;
  totalRecords: number = 0;
  constructions!: Construction[];

  currentPage: number = 0;
  pageSize: number = 20;

  constructor(
    private constructionService: ConstructionService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    if (this.isFirstLoad) {
      this.loading = true;

      this.constructionService.getConstructions(this.currentPage, this.pageSize).subscribe({
        next: (constructions) => {
          this.constructions = constructions.objectList;
          this.totalRecords = constructions.totalElements;
          this.favouriteConstructions = this.constructions.filter(construction => construction.favourite);
          this.loading = false;
          this.isFirstLoad = false;
        },
        error: () => {
          this.loading = false;
          this.isFirstLoad = false;
          this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível carregar as obras.' });
        }
      });
    }
  }

  nextPage(event: any) {
    this.loading = true;

    this.currentPage = event.first / event.rows;
    this.pageSize = event.rows;

    this.constructionService.getConstructions(this.currentPage, this.pageSize).subscribe({
      next: (constructions) => {
        this.constructions = constructions.objectList;
        this.totalRecords = constructions.totalElements;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível carregar as obras.' });
      }
    });
  }

  clientOf(construction: any): string {
    return construction?.clientName || construction?.client || '';
  }

  receivedPct(construction: Construction): number {
    const total = (construction.netValueReceived || 0) + (construction.amountToReceive || 0);
    if (total <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, (construction.netValueReceived / total) * 100));
  }

  trackById(index: number, construction: Construction): number {
    return construction.constructionId;
  }

  newConstruction() {
    this.router.navigate(['./constructions/create-construction']);
  }

  editConstruction(construction: Construction) {
    this.router.navigate(['./constructions/edit-construction', construction.constructionId]);
  }

  addFavorite(construction: Construction) {
    if (this.favouriteConstructions.length == 4 && !construction.favourite) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Máximo de obras favoritas atingidas.' });
    }
    else {
      this.constructionService.markAsFavourite(construction.constructionId, !construction.favourite).subscribe((constructionMarked) => {
        if (constructionMarked != null) {
          construction.favourite = constructionMarked.favourite;

          if (construction.favourite) {
            this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Obra adicionada aos favoritos.' });
            this.favouriteConstructions.push(construction);
          }
          else {
            this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Obra removida dos favoritos.' });
            const index = this.favouriteConstructions.findIndex(c => c.constructionId === construction.constructionId);
            if (index !== -1) {
              this.favouriteConstructions.splice(index, 1);
            }
          }
        }
      });
    }
  }

  onRowSelect(event: any) {
    this.goToDetails(event.data);
  }

  goToDetails(construction: Construction) {
    this.router.navigate(['constructions/details/' + construction.constructionId]);
  }

}
