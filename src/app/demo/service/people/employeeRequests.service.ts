import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ObjectList } from '../../api/objectList';
import { AbsenceReport, DeliveryPlace, MaterialRequest, RequestCounts, VacationCompliance, VacationRequest, WorkDay } from '../../api/employeeApp';

@Injectable({
    providedIn: 'root'
})
export class EmployeeRequestsService {

    private url = environment.apiUrl;

    readonly changed = new Subject<void>();

    constructor(private http: HttpClient) { }

    history(pageNo: number, pageSize: number, filters: { type?: string; status?: string; employeeId?: number; from?: Date; to?: Date }): Observable<ObjectList> {
        let params = new HttpParams().set('pageNo', pageNo).set('pageSize', pageSize);
        if (filters.type) params = params.set('type', filters.type);
        if (filters.status) params = params.set('status', filters.status);
        if (filters.employeeId != null) params = params.set('employeeId', filters.employeeId);
        if (filters.from) params = params.set('from', this.isoDate(filters.from));
        if (filters.to) params = params.set('to', this.isoDate(filters.to));
        return this.http.get<ObjectList>(`${this.url}/employeeRequests/history`, { params });
    }

    private isoDate(date: Date): string {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    counts(): Observable<RequestCounts> {
        return this.http.get<RequestCounts>(`${this.url}/employeeRequests/counts`);
    }

    pendingDays(): Observable<WorkDay[]> {
        return this.http.get<WorkDay[]>(`${this.url}/workDays/pending`);
    }

    approveDay(id: number, assignments: { lineId: number; budgetItemId: number }[]): Observable<WorkDay> {
        return this.http.post<WorkDay>(`${this.url}/workDays/${id}/approve`, { assignments }, environment.httpOptions).pipe(tap(() => this.changed.next()));
    }

    rejectDay(id: number, reason: string): Observable<WorkDay> {
        return this.http.post<WorkDay>(`${this.url}/workDays/${id}/reject`, { reason }, environment.httpOptions).pipe(tap(() => this.changed.next()));
    }

    vacationCompliance(): Observable<VacationCompliance[]> {
        return this.http.get<VacationCompliance[]>(`${this.url}/vacationRequests/compliance`);
    }

    pendingVacations(): Observable<VacationRequest[]> {
        return this.http.get<VacationRequest[]>(`${this.url}/vacationRequests/pending`);
    }

    approveVacation(id: number): Observable<VacationRequest> {
        return this.http.post<VacationRequest>(`${this.url}/vacationRequests/${id}/approve`, null).pipe(tap(() => this.changed.next()));
    }

    rejectVacation(id: number, reason: string): Observable<VacationRequest> {
        return this.http.post<VacationRequest>(`${this.url}/vacationRequests/${id}/reject`, { reason }, environment.httpOptions).pipe(tap(() => this.changed.next()));
    }

    reportsToJustify(): Observable<AbsenceReport[]> {
        return this.http.get<AbsenceReport[]>(`${this.url}/absenceReports/toJustify`);
    }

    reviewReport(id: number, justified: boolean): Observable<AbsenceReport> {
        return this.http.post<AbsenceReport>(`${this.url}/absenceReports/${id}/review`, { justified }, environment.httpOptions).pipe(tap(() => this.changed.next()));
    }

    openMaterial(): Observable<MaterialRequest[]> {
        return this.http.get<MaterialRequest[]>(`${this.url}/materialRequests/open`);
    }

    orderMaterial(id: number, lineId: number): Observable<MaterialRequest> {
        return this.http.post<MaterialRequest>(`${this.url}/materialRequests/${id}/lines/${lineId}/order`, null).pipe(tap(() => this.changed.next()));
    }

    deliverMaterial(id: number, lineId: number, place: DeliveryPlace, date: Date): Observable<MaterialRequest> {
        return this.http.post<MaterialRequest>(`${this.url}/materialRequests/${id}/lines/${lineId}/deliver`, { place, date }, environment.httpOptions).pipe(tap(() => this.changed.next()));
    }

    rejectMaterial(id: number, lineId: number, reason: string): Observable<MaterialRequest> {
        return this.http.post<MaterialRequest>(`${this.url}/materialRequests/${id}/lines/${lineId}/reject`, { reason }, environment.httpOptions).pipe(tap(() => this.changed.next()));
    }
}
