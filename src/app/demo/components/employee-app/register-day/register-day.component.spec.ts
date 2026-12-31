import { of, throwError } from 'rxjs';
import { RegisterDayComponent } from './register-day.component';

describe('RegisterDayComponent', () => {
  const types = [
    { workTypeId: 1, parentId: null, level: 1, name: 'Pintura', unit: null },
    { workTypeId: 2, parentId: 1, level: 2, name: 'Interior', unit: null },
    { workTypeId: 3, parentId: 2, level: 3, name: 'Paredes', unit: 'M2' }
  ];
  let employeeApp: jasmine.SpyObj<any>;
  let router: jasmine.SpyObj<any>;
  let component: RegisterDayComponent;

  beforeEach(() => {
    employeeApp = jasmine.createSpyObj('EmployeeAppService', ['getDay', 'createDay', 'updateDay']);
    router = jasmine.createSpyObj('Router', ['navigate']);
    component = new RegisterDayComponent(employeeApp, {} as any, {} as any, router, {} as any, {} as any);
    component.workTypes = types as any;
    component.constructions = [{ constructionId: 10, name: 'Moradia' }] as any;
  });

  function addLine(minutes: number): void {
    component.openLine(null);
    component.lineItemId = 1;
    component.onItemChange();
    component.lineSubitemId = 2;
    component.onSubitemChange();
    component.lineTaskId = 3;
    component.lineMin = minutes;
    component.saveLine();
  }

  it('counts the worked time without lunch', () => {
    expect(component.total).toBe(510);

    component.endTime = '07:00';

    expect(component.total).toBe(0);
  });

  it('adds a task with its full path and unit', () => {
    addLine(510);

    expect(component.lines[0]).toEqual(jasmine.objectContaining({
      constructionName: 'Moradia', workTypePath: 'Pintura > Interior > Paredes', unit: 'M2', minutes: 510
    }));
    expect(component.lineDialog).toBeFalse();
  });

  it('refuses a line without a task', () => {
    component.openLine(null);

    component.saveLine();

    expect(component.lines.length).toBe(0);
    expect(component.lineError).toContain('Escolha a obra');
  });

  it('can only send when all the time is distributed', () => {
    addLine(480);
    expect(component.canSend).toBeFalse();

    addLine(30);

    expect(component.canSend).toBeTrue();
  });

  it('sends the day and returns to the home screen', () => {
    employeeApp.createDay.and.returnValue(of({}));
    addLine(510);

    component.send();

    expect(employeeApp.createDay).toHaveBeenCalledWith(jasmine.objectContaining({ lunchMinutes: 60 }));
    expect(router.navigate).toHaveBeenCalledWith(['/app'], jasmine.anything());
  });

  it('keeps the lines when there is no connection', () => {
    employeeApp.createDay.and.returnValue(throwError(() => ({ status: 0 })));
    addLine(510);

    component.send();

    expect(component.formError).toContain('Sem ligação');
    expect(component.lines.length).toBe(1);
    expect(component.saving).toBeFalse();
  });

  it('says when the day could not be loaded', () => {
    employeeApp.getDay.and.returnValue(throwError(() => ({ status: 500 })));

    component.loadDay();

    expect(component.loading).toBeFalse();
    expect(component.loadError).not.toBeNull();
  });
});
