import { of, throwError } from 'rxjs';
import { MaterialRequestComponent } from './material-request.component';

describe('MaterialRequestComponent', () => {
  let employeeApp: jasmine.SpyObj<any>;
  let messages: jasmine.SpyObj<any>;
  let component: MaterialRequestComponent;

  beforeEach(() => {
    employeeApp = jasmine.createSpyObj('EmployeeAppService', ['getMaterialRequests', 'createMaterialRequest', 'updateMaterialRequest']);
    employeeApp.getMaterialRequests.and.returnValue(of([]));
    messages = jasmine.createSpyObj('MessageService', ['add']);
    component = new MaterialRequestComponent(employeeApp, {} as any, messages, {} as any, {} as any);
    component.newRequest();
  });

  function addMaterial(name: string, quantity: number): void {
    component.openLine();
    component.lineText = name;
    component.lineQuantity = quantity;
    component.addLine();
  }

  it('refuses a material without name or quantity', () => {
    addMaterial('  ', 1);
    addMaterial('Cimento', 0);

    expect(component.lines.length).toBe(0);
    expect(component.lineError).not.toBeNull();
  });

  it('does not send a request without materials', () => {
    component.constructionId = 10;

    component.send();

    expect(employeeApp.createMaterialRequest).not.toHaveBeenCalled();
    expect(component.formError).toBe('Adicione pelo menos um material.');
  });

  it('sends the request and closes the form', () => {
    employeeApp.createMaterialRequest.and.returnValue(of({}));
    component.constructionId = 10;
    addMaterial('Cimento', 5);

    component.send();

    expect(employeeApp.createMaterialRequest).toHaveBeenCalledWith(
      jasmine.objectContaining({ constructionId: 10, lines: [{ name: 'Cimento', quantity: 5 }] }), null);
    expect(component.formDialog).toBeFalse();
  });

  it('keeps the form when the server refuses it', () => {
    employeeApp.createMaterialRequest.and.returnValue(throwError(() => ({ status: 400, error: { message: 'Refused.' } })));
    component.constructionId = 10;
    addMaterial('Cimento', 5);

    component.send();

    expect(component.formError).toBe('Refused.');
    expect(component.formDialog).toBeTrue();
    expect(component.sending).toBeFalse();
  });

  it('only lets pending requests be changed', () => {
    expect(component.canChange({ lines: [{ status: 'PENDING' }] } as any)).toBeTrue();
    expect(component.canChange({ lines: [{ status: 'PENDING' }, { status: 'ORDERED' }] } as any)).toBeFalse();
  });

  it('summarises what happened to each material', () => {
    const info = component.info({ neededDate: '2027-03-05', lines: [{ status: 'ORDERED' }, { status: 'DELIVERED' }, { status: 'DELIVERED' }] } as any);

    expect(info).toBe('Para 05/03, 1 encomendado, 2 entregues');
  });
});
