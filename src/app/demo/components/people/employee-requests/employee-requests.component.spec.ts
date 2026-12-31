import { of, throwError } from 'rxjs';
import { EmployeeRequestsComponent } from './employee-requests.component';

describe('EmployeeRequestsComponent', () => {
  let requests: jasmine.SpyObj<any>;
  let messages: jasmine.SpyObj<any>;
  let component: EmployeeRequestsComponent;

  beforeEach(() => {
    requests = jasmine.createSpyObj('EmployeeRequestsService', ['approveDay', 'rejectVacation', 'rejectMaterial']);
    messages = jasmine.createSpyObj('MessageService', ['add']);
    component = new EmployeeRequestsComponent(requests, {} as any, {} as any, messages, {} as any);
    spyOn(component, 'load');
  });

  const day = { workDayId: 3, lines: [{ workLogSubmissionId: 7 }] } as any;

  it('does not approve a day with hours still to assign', () => {
    component.approveDay(day);

    expect(requests.approveDay).not.toHaveBeenCalled();
  });

  it('approves a day with the chosen budget items and reloads', () => {
    requests.approveDay.and.returnValue(of({}));
    component.assignments = { 7: { data: 42 } };

    component.approveDay(day);

    expect(requests.approveDay).toHaveBeenCalledWith(3, [{ lineId: 7, budgetItemId: 42 }]);
    expect(component.load).toHaveBeenCalled();
  });

  it('requires a reason to refuse', () => {
    component.openReject({ kind: 'vacation', id: 5 } as any);
    component.rejectionReason = '  ';

    component.confirmReject();

    expect(requests.rejectVacation).not.toHaveBeenCalled();
  });

  it('refuses one material and closes the dialog', () => {
    requests.rejectMaterial.and.returnValue(of({}));
    component.openReject({ kind: 'material', id: 5, lineId: 9 } as any);
    component.rejectionReason = ' Sem stock ';

    component.confirmReject();

    expect(requests.rejectMaterial).toHaveBeenCalledWith(5, 9, 'Sem stock');
    expect(component.rejectDialog).toBeFalse();
  });

  it('keeps the dialog open when the server refuses', () => {
    requests.rejectMaterial.and.returnValue(throwError(() => ({ error: { message: 'Already delivered.' } })));
    component.openReject({ kind: 'material', id: 5, lineId: 9 } as any);
    component.rejectionReason = 'Sem stock';

    component.confirmReject();

    expect(component.rejectDialog).toBeTrue();
    expect(component.working).toBeFalse();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ detail: 'Already delivered.' }));
  });
});
