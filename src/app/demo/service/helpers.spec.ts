import { PaymentMethod } from '../data/enum/paymentMethod';
import { originGroupLabel } from '../api/originType';
import { absenceTypeAllowsHours } from '../data/enum/absenceType';
import { getPaymentMethodEntries } from './company/accountService';

describe('business helpers', () => {
  it('only offers cash for the cash box', () => {
    expect(getPaymentMethodEntries(true).map(entry => entry.value)).toEqual([PaymentMethod.CASH]);
  });

  it('never offers cash for a bank account', () => {
    expect(getPaymentMethodEntries(false).map(entry => entry.value)).not.toContain(PaymentMethod.CASH);
  });

  it('offers everything while no account is chosen', () => {
    expect(getPaymentMethodEntries(null).length).toBe(Object.values(PaymentMethod).length);
  });

  it('knows which absences accept hours', () => {
    expect(absenceTypeAllowsHours('JUSTIFIED_ABSENCE')).toBeTrue();
    expect(absenceTypeAllowsHours('SICK_LEAVE')).toBeFalse();
  });

  it('labels unknown origins as others', () => {
    expect(originGroupLabel('SUPPLIER')).toBe('Fornecedores');
    expect(originGroupLabel(null)).toBe('Outros');
  });
});
