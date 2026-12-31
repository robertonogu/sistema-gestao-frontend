import { of } from 'rxjs';
import { UsersComponent } from './users.component';

describe('UsersComponent', () => {
  let users: jasmine.SpyObj<any>;
  let component: UsersComponent;

  beforeEach(() => {
    users = jasmine.createSpyObj('UserService', ['createUser', 'changePassword', 'getUsers']);
    users.getUsers.and.returnValue(of([]));
    component = new UsersComponent(users, {} as any, {} as any, {} as any, jasmine.createSpyObj('MessageService', ['add']));
    component.openNew();
  });

  it('suggests a username without accents from the first and last name', () => {
    component.employeeNames = [{ id: 1, name: 'João Pedro Conceição' }];
    component.employeeId = 1;

    component.onEmployeeChange();

    expect(component.username).toBe('joao.conceicao');
  });

  it('requires an employee and a long enough password', () => {
    component.username = 'ana';
    component.password = '12345';
    component.create();
    component.password = '123456';
    component.create();

    expect(users.createUser).not.toHaveBeenCalled();
  });

  it('creates an administrator without an employee', () => {
    users.createUser.and.returnValue(of({ username: 'ana' }));
    component.role = 'ADMIN';
    component.username = ' ana ';
    component.password = '123456';

    component.create();

    expect(users.createUser).toHaveBeenCalledWith({ username: 'ana', password: '123456', role: 'ADMIN', employeeId: null });
    expect(component.createDialog).toBeFalse();
  });

  it('does not send a short new password', () => {
    component.openPassword({ userId: 2 } as any);
    component.newPassword = '123';

    component.changePassword();

    expect(users.changePassword).not.toHaveBeenCalled();
  });
});
