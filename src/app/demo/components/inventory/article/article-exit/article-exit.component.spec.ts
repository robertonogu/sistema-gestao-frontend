import { DatePipe } from '@angular/common';
import { of } from 'rxjs';
import { ArticleExitComponent } from './article-exit.component';

describe('ArticleExitComponent', () => {
  let messages: jasmine.SpyObj<any>;
  let stock: jasmine.SpyObj<any>;
  let component: ArticleExitComponent;

  const article = (articleId: number, quantity: number) => ({ articleId, quantity, code: 'A' + articleId, name: 'Artigo' } as any);

  beforeEach(() => {
    messages = jasmine.createSpyObj('MessageService', ['add']);
    stock = jasmine.createSpyObj('StockMovementService', ['getStockAsOfDate', 'createStockExits']);
    stock.getStockAsOfDate.and.returnValue(of({ objectList: [], totalElements: 0 }));
    stock.createStockExits.and.returnValue(of([]));
    component = new ArticleExitComponent(messages, stock, {} as any, {} as any, new DatePipe('en-US'));
    component.selectedConstruction = 1;
    component.selectedBudgetNode = { data: 7 };
  });

  it('asks only for the page on screen', () => {
    component.onLazyLoad({ first: 40, rows: 20 });

    expect(stock.getStockAsOfDate).toHaveBeenCalledWith(jasmine.any(String), 2, 20, undefined, '');
  });

  it('keeps the quantities chosen on another page', () => {
    component.setQuantity(article(1, 10), 2);
    component.articles = [article(2, 5)];
    component.setQuantity(article(2, 5), 3);

    component.saveStockExit();

    expect(stock.createStockExits.calls.mostRecent().args[0].items).toEqual([{ articleId: 1, quantity: 2 }, { articleId: 2, quantity: 3 }]);
  });

  it('refuses a quantity above the stock even when the article is not on screen', () => {
    component.setQuantity(article(1, 1), 2);

    component.saveStockExit();

    expect(stock.createStockExits).not.toHaveBeenCalled();
  });

  it('forgets an article whose quantity is cleared', () => {
    component.setQuantity(article(1, 10), 2);

    component.setQuantity(article(1, 10), null);

    expect(component.chosenArticles).toEqual([]);
  });
});
