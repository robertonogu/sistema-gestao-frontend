import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { Session, UserRole } from '../../api/auth';
import { AuthInterceptor } from '../auth.interceptor';
import { adminGuard, employeeGuard } from './auth.guards';
import { AuthService } from './auth.service';

function session(role: UserRole, minutes = 60): Session {
  return {
    token: 'token-1', expiresAt: new Date(Date.now() + minutes * 60000).toISOString(),
    userId: 1, username: 'ana', name: 'Ana', role, employeeId: role === 'EMPLOYEE' ? 7 : null
  };
}

describe('authentication', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem('alvedaSession');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
      ]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => localStorage.removeItem('alvedaSession'));

  function logIn(role: UserRole, minutes = 60): AuthService {
    const service = TestBed.inject(AuthService);
    service.login('ana', 'secret').subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(session(role, minutes));
    return service;
  }

  function guard(which: typeof adminGuard): boolean | UrlTree {
    return TestBed.runInInjectionContext(() =>
      which({} as ActivatedRouteSnapshot, { url: '/page' } as RouterStateSnapshot)) as boolean | UrlTree;
  }

  function serialize(tree: boolean | UrlTree): string {
    return TestBed.inject(Router).serializeUrl(tree as UrlTree);
  }

  it('keeps the session after login', () => {
    const service = logIn('ADMIN');

    expect(service.token).toBe('token-1');
    expect(service.homeRoute()).toBe('/');
    expect(localStorage.getItem('alvedaSession')).toContain('token-1');
  });

  it('drops an expired session', () => {
    const service = logIn('ADMIN', -1);

    expect(service.session).toBeNull();
    expect(localStorage.getItem('alvedaSession')).toBeNull();
  });

  it('clears the session on logout', () => {
    const service = logIn('EMPLOYEE');
    spyOn(TestBed.inject(Router), 'navigate');

    service.logout();

    expect(service.token).toBeNull();
  });

  it('sends the token only to the API', () => {
    logIn('ADMIN');
    const client = TestBed.inject(HttpClient);

    client.get(`${environment.apiUrl}/sales`).subscribe();
    client.get('https://example.org/x').subscribe();

    expect(http.expectOne(`${environment.apiUrl}/sales`).request.headers.get('Authorization')).toBe('Bearer token-1');
    expect(http.expectOne('https://example.org/x').request.headers.has('Authorization')).toBeFalse();
  });

  it('ends the session when the API answers 401', () => {
    const service = logIn('ADMIN');
    spyOn(TestBed.inject(Router), 'navigate');

    TestBed.inject(HttpClient).get(`${environment.apiUrl}/sales`).subscribe({ error: () => { } });
    http.expectOne(`${environment.apiUrl}/sales`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(service.token).toBeNull();
  });

  it('sends visitors to the login page', () => {
    expect(serialize(guard(adminGuard))).toBe('/auth/login?returnUrl=%2Fpage');
  });

  it('lets each role into its own area only', () => {
    logIn('EMPLOYEE');

    expect(guard(employeeGuard)).toBeTrue();
    expect(serialize(guard(adminGuard))).toBe('/app');
  });
});
