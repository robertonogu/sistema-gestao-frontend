import { HttpErrorResponse } from '@angular/common/http';
import { cleanBreadcrumb, cleanEvent, cleanUrl } from './errorReporting';

describe('error reporting', () => {
  it('removes search terms and invoice tokens from addresses', () => {
    expect(cleanUrl('https://api/suppliers?name=Maria')).toBe('https://api/suppliers');
    expect(cleanUrl('https://app/#/capture/abc123')).toBe('https://app/#/capture/:token');
  });

  it('never sends who the user is or the request headers', () => {
    const event = cleanEvent({ user: { username: 'ana' }, request: { url: 'https://app/x?q=1', headers: { a: 'b' } } } as any, {});

    expect(event!.user).toBeUndefined();
    expect(event!.request).toEqual({ url: 'https://app/x' });
  });

  it('leaves API errors to the API', () => {
    expect(cleanEvent({} as any, { originalException: new HttpErrorResponse({ status: 500 }) })).toBeNull();
  });

  it('keeps only navigation and request trails, without what was written in the console', () => {
    expect(cleanBreadcrumb({ category: 'console', message: 'vehicles' })).toBeNull();
    expect(cleanBreadcrumb({ category: 'xhr', data: { url: '/clients?name=Ana' } })!.data!['url']).toBe('/clients');
  });
});
