import { of } from 'rxjs';
import { EditSaleComponent } from './edit-sale.component';

describe('EditSaleComponent', () => {
  const sale = {
    date: '2026-03-10', clientId: 3, documentNumber: 'FA 1', constructionId: 9,
    netValue: 1000, iva: 230, creditNote: false, creditedSaleId: null
  };
  let saleService: any;
  let component: EditSaleComponent;

  beforeEach(() => {
    saleService = {
      getSale: () => of(sale),
      updateSale: jasmine.createSpy('updateSale').and.returnValue(of({})),
      getCreditableSales: () => of([])
    };
    component = new EditSaleComponent(
      { getClientNames: () => of([]) } as any,
      { getConstructionNamesForClient: () => of([]) } as any,
      {} as any,
      { add: () => { } } as any,
      saleService,
      { snapshot: { params: { saleId: '5' } } } as any);
    component.ngOnInit();
  });

  it('fills the form with the construction and IVA rate of the sale', () => {
    expect(component.selectedConstruction).toBe(9);
    expect(component.iva).toBe(23);
  });

  it('saves without a construction after the field is cleared', () => {
    component.selectedConstruction = null as any;

    component.saveSale();

    expect(saleService.updateSale.calls.mostRecent().args[0]).toBe(5);
    expect(saleService.updateSale.calls.mostRecent().args[1].constructionId).toBeNull();
  });
});
