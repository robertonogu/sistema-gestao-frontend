import { HttpClient, HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ErrorHandler } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { UnhandledErrorHandler } from './unhandledError.handler';

describe('UnhandledErrorHandler', () => {
  let messages: MessageService;
  let handler: ErrorHandler;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), MessageService,
        { provide: ErrorHandler, useClass: UnhandledErrorHandler }
      ]
    });
    messages = TestBed.inject(MessageService);
    handler = TestBed.inject(ErrorHandler);
    spyOn(messages, 'add');
    spyOn(console, 'error');
  });

  const shown = (detail: string) => jasmine.objectContaining({ key: 'global', severity: 'error', detail });

  it('shows the message of the API', () => {
    handler.handleError(new HttpErrorResponse({ status: 400, error: { message: 'Name is required.' } }));

    expect(messages.add).toHaveBeenCalledWith(shown('Name is required.'));
  });

  it('says when the server cannot be reached', () => {
    handler.handleError(new HttpErrorResponse({ status: 0 }));

    expect(messages.add).toHaveBeenCalledWith(shown('Sem ligação ao servidor.'));
  });

  it('stays quiet for an expired session and for errors that are not from the API', () => {
    handler.handleError(new HttpErrorResponse({ status: 401 }));
    handler.handleError(new Error('x'));

    expect(messages.add).not.toHaveBeenCalled();
  });

  it('gets the error of a failed request that the screen did not handle', fakeAsync(() => {
    TestBed.inject(HttpClient).post('/clients', {}).subscribe(() => { });
    TestBed.inject(HttpTestingController).expectOne('/clients')
      .flush({ message: 'Recusado.' }, { status: 400, statusText: 'Bad Request' });

    try {
      tick();
    } catch (error) {
      handler.handleError(error);
    }

    expect(messages.add).toHaveBeenCalledWith(shown('Recusado.'));
  }));
});
