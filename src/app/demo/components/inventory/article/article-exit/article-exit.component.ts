import { DatePipe, Location } from '@angular/common';
import { Component } from '@angular/core';
import { MessageService, TreeNode } from 'primeng/api';
import { Article } from 'src/app/demo/api/article';
import { BudgetItem } from 'src/app/demo/api/budgetItem';
import { ConstructionNames } from 'src/app/demo/api/constructionNames';
import { StockExitCreation, StockExitItem } from 'src/app/demo/data/model/stockExitCreation.model';
import { Subject, debounceTime } from 'rxjs';
import { ConstructionService } from 'src/app/demo/service/construction/constructionService';
import { StockMovementService } from 'src/app/demo/service/inventory/stockMovement.service';

interface ChosenArticle {
  article: Article;
  quantity: number;
}

@Component({
  templateUrl: './article-exit.component.html',
  providers: [MessageService, DatePipe]
})
export class ArticleExitComponent {

  constructionNames!: ConstructionNames[];
  budgetTree: TreeNode[] = [];
  selectedBudgetNode?: TreeNode;

  date: Date = new Date();
  selectedConstruction!: number;

  articles: Article[] = [];
  totalArticles: number = 0;
  first: number = 0;
  rows: number = 20;
  search: string = '';
  chosen = new Map<number, ChosenArticle>();

  private searchChanged = new Subject<void>();

  saving: boolean = false;

  constructor(
    private messageService: MessageService,
    private stockMovementService: StockMovementService,
    private constructionService: ConstructionService,
    private _location: Location,
    private datePipe: DatePipe
  ) { }

  ngOnInit(): void {
    this.constructionService.getConstructionNames().subscribe((constructionNames) => {
      this.constructionNames = constructionNames;
    });

    this.searchChanged.pipe(debounceTime(300)).subscribe(() => {
      this.first = 0;
      this.loadStock();
    });
  }

  ngOnDestroy(): void {
    this.searchChanged.complete();
  }

  back() {
    this._location.back();
  }

  onDateSelected() {
    this.chosen.clear();
    this.first = 0;
    this.loadStock();
  }

  onSearch() {
    this.searchChanged.next();
  }

  onLazyLoad(event: any) {
    this.first = event.first ?? 0;
    this.rows = event.rows ?? this.rows;
    this.loadStock();
  }

  loadStock() {
    const date = this.datePipe.transform(this.date, 'yyyy-MM-dd');
    if (date == null) return;

    this.stockMovementService.getStockAsOfDate(date, this.first / this.rows, this.rows, undefined, this.search).subscribe((articles) => {
      this.articles = articles.objectList;
      this.totalArticles = articles.totalElements;
    });
  }

  getSubItems() {
    this.selectedBudgetNode = undefined;
    this.constructionService.getBudgetItemsForConstruction(this.selectedConstruction).subscribe((budgetItems) => {
      this.budgetTree = this.mapBudgetItemsToTreeNodes(budgetItems);
    });
  }

  private mapBudgetItemsToTreeNodes(budgetItems: BudgetItem[]): TreeNode[] {
    return budgetItems.map((budgetItem) => ({
      key: budgetItem.id.toString(),
      label: budgetItem.name,
      data: budgetItem.id,
      children: budgetItem.children?.length ? this.mapBudgetItemsToTreeNodes(budgetItem.children) : undefined
    }));
  }

  get chosenArticles(): ChosenArticle[] {
    return [...this.chosen.values()];
  }

  quantityOf(article: Article): number | null {
    return this.chosen.get(article.articleId)?.quantity ?? null;
  }

  setQuantity(article: Article, quantity: number | null) {
    if (quantity != null && quantity > 0) {
      this.chosen.set(article.articleId, { article, quantity });
    } else {
      this.chosen.delete(article.articleId);
    }
  }

  exceedsStock(article: Article): boolean {
    const quantity = this.quantityOf(article);
    return quantity != null && quantity > article.quantity;
  }

  saveStockExit() {
    if (!this.date || !this.selectedConstruction || !this.selectedBudgetNode) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Existem campos por preencher.' });
      return;
    }

    if (this.chosenArticles.some((choice) => choice.quantity > choice.article.quantity)) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Existem quantidades a sair superiores ao stock.' });
      return;
    }

    const items: StockExitItem[] = this.chosenArticles.map((choice) => ({ articleId: choice.article.articleId, quantity: choice.quantity }));

    if (items.length === 0) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Indique a quantidade a sair de pelo menos um artigo.' });
      return;
    }

    const stockExit: StockExitCreation = { date: this.date, budgetItemId: this.selectedBudgetNode.data, items: items };

    this.saving = true;
    this.stockMovementService.createStockExits(stockExit).subscribe({
      next: () => {
        this.saving = false;
        this.chosen.clear();
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Saída de artigos registada com sucesso.' });
        this.loadStock();
      },
      error: (err) => {
        this.saving = false;
        const detail = err.error?.message || 'Não foi possível registar a saída de artigos.';
        this.messageService.add({ severity: 'error', summary: 'Erro', detail });
      }
    });
  }
}
