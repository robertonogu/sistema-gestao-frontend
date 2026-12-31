import { of, throwError } from 'rxjs';
import { CreateSaleComponent } from './create-sale.component';

describe('CreateSaleComponent', () => {
  let sales: jasmine.SpyObj<any>;
  let messages: jasmine.SpyObj<any>;
  let component: CreateSaleComponent;

  beforeEach(() => {
    sales = jasmine.createSpyObj('SaleService', ['createSale', 'getCreditableSales']);
    messages = jasmine.createSpyObj('MessageService', ['add']);
    component = new CreateSaleComponent({} as any, {} as any, {} as any, messages, sales);
    component.netValue = 100.10;
    component.iva = 23;
  });

  it('adds IVA and rounds to cents', () => {
    expect(component.totalValue).toBe(123.12);
  });

  it('shows a credit note as a negative value', () => {
    component.creditNote = true;

    expect(component.totalValue).toBe(-123.12);
  });

  it('copies the values of the sale being credited', () => {
    component.creditableSales = [{ saleId: 4, constructionId: 8, ivaRate: 13, netValue: 50 }] as any;
    component.creditedSaleId = 4;

    component.onCreditedSaleChange();

    expect([component.selectedConstruction, component.iva, component.netValue]).toEqual([8, 13, 50]);
  });

  it('clears the form only when the sale is saved', () => {
    sales.createSale.and.returnValue(throwError(() => ({ error: { message: 'Duplicated.' } })));
    component.newSale();
    expect(component.netValue).toBe(100.10);

    sales.createSale.and.returnValue(of({}));
    component.newSale();

    expect(component.netValue).toBe(0);
  });
});
