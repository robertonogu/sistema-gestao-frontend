import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let auth: jasmine.SpyObj<any>;
  let router: jasmine.SpyObj<any>;
  let params: Record<string, string>;
  let component: LoginComponent;

  beforeEach(() => {
    auth = jasmine.createSpyObj('AuthService', ['login', 'homeRoute']);
    auth.homeRoute.and.returnValue('/home');
    router = jasmine.createSpyObj('Router', ['navigateByUrl']);
    params = {};
    component = new LoginComponent({} as any, auth, router, { snapshot: { queryParams: params } } as any);
    component.username = ' ana ';
    component.password = 'secret';
  });

  it('asks for both fields before calling the server', () => {
    component.password = '';

    component.login();

    expect(auth.login).not.toHaveBeenCalled();
    expect(component.error).not.toBeNull();
  });

  it('returns to the page the user wanted when the role allows it', () => {
    auth.login.and.returnValue(of({ role: 'ADMIN' }));
    params['returnUrl'] = '/company/clients';

    component.login();

    expect(auth.login).toHaveBeenCalledWith('ana', 'secret');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/company/clients');
  });

  it('ignores a return address of the other role', () => {
    auth.login.and.returnValue(of({ role: 'EMPLOYEE' }));
    params['returnUrl'] = '/company/clients';

    component.login();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('tells a missing connection apart from a refusal', () => {
    auth.login.and.returnValue(throwError(() => ({ status: 0 })));
    component.login();
    expect(component.error).toContain('Sem ligação');

    auth.login.and.returnValue(throwError(() => ({ status: 401, error: { message: 'Wrong password.' } })));
    component.login();

    expect(component.error).toBe('Wrong password.');
    expect(component.loading).toBeFalse();
  });
});
