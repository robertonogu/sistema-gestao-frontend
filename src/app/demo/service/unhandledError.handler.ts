import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, Injectable, NgZone } from '@angular/core';
import * as Sentry from '@sentry/angular';
import { MessageService } from 'primeng/api';

@Injectable()
export class UnhandledErrorHandler implements ErrorHandler {

  constructor(private messageService: MessageService, private zone: NgZone) { }

  handleError(error: any): void {
    console.error(error);

    const cause = error?.rejection ?? error;
    if (!(cause instanceof HttpErrorResponse)) {
      Sentry.captureException(cause);
      return;
    }
    if (cause.status === 401) return;

    const detail = cause.status === 0
      ? 'Sem ligação ao servidor.'
      : cause.error?.message ?? 'Não foi possível concluir a operação.';
    this.zone.run(() => this.messageService.add({ key: 'global', severity: 'error', summary: 'Erro', detail }));
  }
}
