import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { WorkType, WorkTypeInput } from '../../api/workType';

@Injectable({
    providedIn: 'root'
})
export class WorkTypeService {

    private url = `${environment.apiUrl}/workTypes`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<WorkType[]> {
        return this.http.get<WorkType[]>(this.url);
    }

    create(input: WorkTypeInput): Observable<WorkType> {
        return this.http.post<WorkType>(this.url, input, environment.httpOptions);
    }

    update(id: number, input: WorkTypeInput): Observable<WorkType> {
        return this.http.put<WorkType>(`${this.url}/${id}`, input, environment.httpOptions);
    }

    delete(id: number): Observable<void> {
        return this.http.delete<void>(`${this.url}/${id}`);
    }
}
