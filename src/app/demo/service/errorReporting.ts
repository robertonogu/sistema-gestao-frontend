import { HttpErrorResponse } from '@angular/common/http';
import * as Sentry from '@sentry/angular';
import { environment } from 'src/environments/environment';

export function startErrorReporting(): void {
  if (!environment.sentryDsn) return;

  Sentry.init({
    dsn: environment.sentryDsn,
    environment: 'production',
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false
    },
    beforeSend: cleanEvent,
    beforeBreadcrumb: cleanBreadcrumb
  });
}

export function cleanUrl(url: string): string {
  return url.split('?')[0].replace(/\/capture\/[^/]+/, '/capture/:token');
}

export function cleanEvent(event: Sentry.ErrorEvent, hint: Sentry.EventHint): Sentry.ErrorEvent | null {
  if (hint.originalException instanceof HttpErrorResponse) return null;
  delete event.user;
  if (event.request) event.request = { url: event.request.url ? cleanUrl(event.request.url) : undefined };
  return event;
}

export function cleanBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  if (!['navigation', 'xhr', 'fetch'].includes(breadcrumb.category ?? '')) return null;
  const data = { ...breadcrumb.data };
  for (const key of ['url', 'from', 'to']) {
    if (typeof data[key] === 'string') data[key] = cleanUrl(data[key]);
  }
  return { ...breadcrumb, data };
}
