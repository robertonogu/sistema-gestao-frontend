import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LocalDateInterceptor, formatLocalDate, parseLocalDate, toLocalDates } from './localDate.interceptor';

describe('local dates', () => {
  it('keeps the local day, even late at night', () => {
    expect(formatLocalDate(new Date(2026, 2, 10, 23, 59))).toBe('2026-03-10');
  });

  it('converts dates inside objects and lists', () => {
    const body = { date: new Date(2026, 0, 5), lines: [{ date: new Date(2026, 0, 6), value: 3 }] };

    expect(toLocalDates(body)).toEqual({ date: '2026-01-05', lines: [{ date: '2026-01-06', value: 3 }] });
  });

  it('turns an invalid date into null', () => {
    expect(toLocalDates(new Date('x'))).toBeNull();
  });

  it('reads a date without shifting the day', () => {
    const date = parseLocalDate('2026-03-10T00:00:00');

    expect([date?.getFullYear(), date?.getMonth(), date?.getDate()]).toEqual([2026, 2, 10]);
    expect(parseLocalDate(null)).toBeUndefined();
  });

  it('is applied to the body of requests', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: LocalDateInterceptor, multi: true }
      ]
    });

    TestBed.inject(HttpClient).post('/x', { date: new Date(2026, 2, 10) }).subscribe();

    expect(TestBed.inject(HttpTestingController).expectOne('/x').request.body).toEqual({ date: '2026-03-10' });
  });
});
