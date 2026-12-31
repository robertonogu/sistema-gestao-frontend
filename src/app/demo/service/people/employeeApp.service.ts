import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { WorkType } from '../../api/workType';
import { environment } from 'src/environments/environment';
import {
    AbsenceKind, AbsenceReport, MaterialRequest, MaterialRequestInput, MyHome, MyVacation, VacationPreview,
    VacationRequest, WorkDay, WorkDayInput
} from '../../api/employeeApp';
import { toLocalDates } from '../localDate.interceptor';

@Injectable({
    providedIn: 'root'
})
export class EmployeeAppService {

    private meUrl = `${environment.apiUrl}/me`;

    constructor(private http: HttpClient) { }

    getHome(): Observable<MyHome> {
        return this.http.get<MyHome>(`${this.meUrl}/home`);
    }

    getDay(date: string): Observable<WorkDay | null> {
        return this.http.get<WorkDay | null>(`${this.meUrl}/workDays`, { params: { date } });
    }

    createDay(input: WorkDayInput): Observable<WorkDay> {
        return this.http.post<WorkDay>(`${this.meUrl}/workDays`, input, environment.httpOptions);
    }

    updateDay(workDayId: number, input: WorkDayInput): Observable<WorkDay> {
        return this.http.put<WorkDay>(`${this.meUrl}/workDays/${workDayId}`, input, environment.httpOptions);
    }

    getVacation(): Observable<MyVacation> {
        return this.http.get<MyVacation>(`${this.meUrl}/vacation`);
    }

    previewVacation(initialDate: Date, finalDate: Date, editingRequestId?: number): Observable<VacationPreview> {
        let params = new HttpParams();
        if (editingRequestId) params = params.set('requestId', editingRequestId);
        return this.http.post<VacationPreview>(`${this.meUrl}/vacationRequests/preview`, { initialDate, finalDate },
            { headers: environment.httpOptions.headers, params });
    }

    updateVacationRequest(requestId: number, initialDate: Date, finalDate: Date): Observable<VacationRequest> {
        return this.http.put<VacationRequest>(`${this.meUrl}/vacationRequests/${requestId}`, { initialDate, finalDate }, environment.httpOptions);
    }

    cancelVacationRequest(requestId: number) {
        return this.http.delete(`${this.meUrl}/vacationRequests/${requestId}`);
    }

    createVacationRequest(initialDate: Date, finalDate: Date): Observable<VacationRequest[]> {
        return this.http.post<VacationRequest[]>(`${this.meUrl}/vacationRequests`, { initialDate, finalDate }, environment.httpOptions);
    }

    getAbsenceReports(): Observable<AbsenceReport[]> {
        return this.http.get<AbsenceReport[]>(`${this.meUrl}/absenceReports`);
    }

    createAbsenceReport(absenceType: AbsenceKind, initialDate: Date, finalDate: Date | null, attachment: File | null): Observable<AbsenceReport> {
        const formData = new FormData();
        formData.append('report', new Blob([JSON.stringify(toLocalDates({ absenceType, initialDate, finalDate }))], { type: 'application/json' }));
        if (attachment) formData.append('attachment', attachment);
        return this.http.post<AbsenceReport>(`${this.meUrl}/absenceReports`, formData);
    }

    getWorkTypes(): Observable<WorkType[]> {
        return this.http.get<WorkType[]>(`${this.meUrl}/workTypes`);
    }

    getMaterialRequests(): Observable<MaterialRequest[]> {
        return this.http.get<MaterialRequest[]>(`${this.meUrl}/materialRequests`);
    }

    createMaterialRequest(input: MaterialRequestInput, photo: File | null): Observable<MaterialRequest> {
        const formData = new FormData();
        formData.append('request', new Blob([JSON.stringify(toLocalDates(input))], { type: 'application/json' }));
        if (photo) formData.append('photo', photo);
        return this.http.post<MaterialRequest>(`${this.meUrl}/materialRequests`, formData);
    }

    updateMaterialRequest(requestId: number, input: MaterialRequestInput, photo: File | null): Observable<MaterialRequest> {
        const formData = new FormData();
        formData.append('request', new Blob([JSON.stringify(toLocalDates(input))], { type: 'application/json' }));
        if (photo) formData.append('photo', photo);
        return this.http.put<MaterialRequest>(`${this.meUrl}/materialRequests/${requestId}`, formData);
    }

    cancelMaterialRequest(requestId: number): Observable<void> {
        return this.http.delete<void>(`${this.meUrl}/materialRequests/${requestId}`);
    }
}
