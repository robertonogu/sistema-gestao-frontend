import { of, throwError } from 'rxjs';
import { VacationComponent } from './vacation.component';

describe('VacationComponent', () => {
  let employeeApp: jasmine.SpyObj<any>;
  let component: VacationComponent;

  beforeEach(() => {
    employeeApp = jasmine.createSpyObj('EmployeeAppService', ['getVacation', 'getAbsenceReports', 'previewVacation', 'createAbsenceReport']);
    component = new VacationComponent(employeeApp, {} as any, {} as any, {} as any);
  });

  it('lists vacations and absences, newest first, and only lets pending ones be changed', () => {
    employeeApp.getVacation.and.returnValue(of({ requests: [
      { vacationRequestId: 1, initialDate: '2027-02-01', finalDate: '2027-02-05', workingDays: 5, status: 'APPROVED' },
      { vacationRequestId: 2, initialDate: '2027-08-02', finalDate: '2027-08-06', workingDays: 5, status: 'PENDING' }
    ] }));
    employeeApp.getAbsenceReports.and.returnValue(of([
      { initialDate: '2027-05-10', finalDate: '2027-05-10', workingDays: 1, absenceType: 'SICK_LEAVE', status: 'PENDING' }
    ]));

    component.load();

    expect(component.rows.map(row => row.initial)).toEqual(['2027-08-02', '2027-05-10', '2027-02-01']);
    expect(component.rows.map(row => row.requestId)).toEqual([2, null, null]);
    expect(component.loading).toBeFalse();
  });

  it('says when the vacations could not be loaded', () => {
    employeeApp.getVacation.and.returnValue(throwError(() => ({ status: 500 })));

    component.load();

    expect(component.loading).toBeFalse();
    expect(component.loadError).not.toBeNull();
  });

  it('previews only a complete range', () => {
    component.vacationRange = [new Date(2027, 7, 2)];

    component.onVacationRangeChange();

    expect(employeeApp.previewVacation).not.toHaveBeenCalled();
  });

  it('asks for the type and day of an absence', () => {
    component.openAbsence();

    component.sendAbsence();

    expect(employeeApp.createAbsenceReport).not.toHaveBeenCalled();
    expect(component.absenceError).not.toBeNull();
  });
});
