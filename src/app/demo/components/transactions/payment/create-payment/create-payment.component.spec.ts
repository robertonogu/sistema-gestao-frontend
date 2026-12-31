import { of } from 'rxjs';
import { CreatePaymentComponent } from './create-payment.component';

describe('CreatePaymentComponent', () => {
  let component: CreatePaymentComponent;
  let messages: jasmine.SpyObj<any>;
  let payments: jasmine.SpyObj<any>;

  const expense = (id: number, debtValue: number) => ({ id, debtValue, documentNumber: 'FT ' + id }) as any;

  beforeEach(() => {
    messages = jasmine.createSpyObj('MessageService', ['add']);
    payments = jasmine.createSpyObj('PaymentService', ['createPayment']);
    payments.createPayment.and.returnValue(of({}));
    component = new CreatePaymentComponent(null as any, null as any, null as any, null as any, messages,
      payments, null as any, null as any, null as any);
    component.expenses = [expense(1, 100), expense(2, 50.1), expense(3, -20)];
    component.expenseValues = [0, 0, 0];
    component.date = new Date(2026, 2, 10);
    component.selectedAccount = 1;
    component.selectedPaymentMethod = 'BANK_TRANSFER' as any;
    component.selectedOrigin = 7;
  });

  const pay = (values: number[]) => {
    component.expenseValues = values;
    component.changeValue();
  };

  const sent = () => payments.createPayment.calls.mostRecent().args[0];

  it('separates the debt from the credit notes', () => {
    expect(component.totalDebt).toBe(150.1);
    expect(component.totalCredit).toBe(20);
  });

  it('treats a lower total as a favourable rounding', () => {
    pay([100, 50.1, 0]);
    component.onTotalChange(150);

    expect(component.roundingFavorable).toBe(0.1);
    expect(component.roundingUnfavorable).toBe(0);
  });

  it('adds the extra to the last invoice when it goes to the current account', () => {
    pay([100, 50, 0]);
    component.onTotalChange(180);
    component.postToCurrentAccount = true;
    component.onPostToCurrentAccountChange();
    component.newPayment();

    expect(sent().paymentCreationDTOList).toEqual([{ value: 100, expenseId: 1 }, { value: 80, expenseId: 2 }]);
    expect(sent().postedToCurrentAccount).toBeTrue();
    expect(sent().roundingUnfavorable).toBe(0);
  });

  it('refuses to pay more than what is owed', () => {
    pay([120, 0, 0]);
    component.newPayment();

    expect(payments.createPayment).not.toHaveBeenCalled();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error' }));
  });

  it('refuses to use more credit than the credit note has', () => {
    pay([100, 0, -30]);
    component.newPayment();

    expect(payments.createPayment).not.toHaveBeenCalled();
  });

  it('asks for at least one value', () => {
    component.newPayment();

    expect(payments.createPayment).not.toHaveBeenCalled();
  });
});
