import { of } from 'rxjs';
import { ListDebtsComponent } from './list-debts.component';

describe('ListDebtsComponent', () => {
  let expenses: jasmine.SpyObj<any>;
  let component: ListDebtsComponent;

  beforeEach(() => {
    expenses = jasmine.createSpyObj('ExpenseService', ['getDebtsByOrigin', 'getExpensesInDebtPage']);
    expenses.getDebtsByOrigin.and.returnValue(of([
      { originId: 1, origin: 'A', originType: null, documents: 12, totalDebt: 100 },
      { originId: 2, origin: 'B', originType: null, documents: 1, totalDebt: 300 }
    ]));
    expenses.getExpensesInDebtPage.and.returnValue(of({ objectList: [{ id: 9 }], totalElements: 12 }));
    component = new ListDebtsComponent(expenses, {} as any);
    component.ngOnInit();
  });

  it('totals the debt from the summary, largest first', () => {
    expect(component.totalInDebt).toBe(400);
    expect(component.debtsByOrigin.map((group) => group.origin)).toEqual(['B', 'A']);
  });

  it('loads one page of documents of the opened origin', () => {
    const group = component.debtsByOrigin[1];

    component.loadDocuments(group, { first: 10, rows: 10 });

    expect(expenses.getExpensesInDebtPage).toHaveBeenCalledWith(1, 1, 10);
    expect(group.expenses.length).toBe(1);
  });
});
