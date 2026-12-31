import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { ObraSourceCostsComponent } from './obra-source-costs.component';

describe('ObraSourceCostsComponent', () => {
  let component: ObraSourceCostsComponent;

  const item = (budgetItemId: number, value: number, budgetValue: number) => ({ budgetItemId, name: 'Item ' + budgetItemId, value, budgetValue });

  beforeEach(() => {
    component = new ObraSourceCostsComponent();
    component.details = {
      articlesItemsCost: [1, 2, 3, 4, 5, 6, 7, 8].map(i => item(i, i * 100, 500)),
      workItemsCost: [item(1, 0, 0)],
      externalServiceItemsCost: [],
    } as unknown as ConstructionDetails;
    component.ngOnChanges({ details: {} as any });
  });

  it('shows the most expensive items first, up to the limit, until asked for all', () => {
    expect(component.visibleRows.materials.map(row => row.budgetItemId)).toEqual([8, 7, 6, 5, 4, 3]);

    component.toggleSource('materials');

    expect(component.visibleRows.materials.length).toBe(8);
  });

  it('adds up each source and leaves out items without cost or budget', () => {
    expect(component.totalActual('materials')).toBe(3600);
    expect(component.totalBudgeted('materials')).toBe(4000);
    expect(component.meterPct('materials')).toBe(90);
    expect(component.sourceRows.workLog).toEqual([]);
  });

  it('classifies an item by how much of its budget was spent', () => {
    expect(component.statusOf(600, 500)).toBe('over');
    expect(component.statusOf(450, 500)).toBe('warn');
    expect(component.statusOf(100, 500)).toBe('ok');
    expect(component.statusOf(0, 0)).toBe('none');
  });
});
