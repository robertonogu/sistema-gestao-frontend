import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { ObraFinancialSummaryComponent } from './obra-financial-summary.component';

describe('ObraFinancialSummaryComponent', () => {
  it('splits the budget into paid, unpaid and still to invoice', () => {
    const component = new ObraFinancialSummaryComponent();
    component.details = { initialBudget: 1000, invoicedNetValue: 600, paymentValue: 200, costValueWorks: 0, profit: 0 } as ConstructionDetails;

    component.ngOnChanges();

    expect(component.execSegments.map(segment => segment.value)).toEqual([200, 400, 400]);
    expect(component.kpis.map(kpi => kpi.label)).toEqual(['Orçamento', 'Faturado', 'Pago', 'Custos reais', 'Lucro']);
    expect(component.execOver).toBe(0);
  });

  it('reports the amount invoiced above the budget', () => {
    const component = new ObraFinancialSummaryComponent();
    component.details = { initialBudget: 1000, invoicedNetValue: 1300, paymentValue: 0, costValueWorks: 0, profit: 0 } as ConstructionDetails;

    component.ngOnChanges();

    expect(component.execOver).toBe(300);
  });

  it('shows how much of the invoiced amount has been paid', () => {
    const component = new ObraFinancialSummaryComponent();
    const subtitle = () => component.kpis.find(kpi => kpi.label === 'Pago')?.sub;

    component.details = { initialBudget: 1000, invoicedNetValue: 1200, paymentValue: 400, costValueWorks: 0, profit: 0 } as ConstructionDetails;
    component.ngOnChanges();
    expect(subtitle()).toBe('33% do faturado');

    component.details = { initialBudget: 1000, invoicedNetValue: 0, paymentValue: 0, costValueWorks: 0, profit: 0 } as ConstructionDetails;
    component.ngOnChanges();
    expect(subtitle()).toBe('0% do faturado');
  });
});
