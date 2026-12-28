import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BudgetItem } from '../../api/budgetItem';
import { ConstructionNames } from '../../api/constructionNames';

@Injectable({
    providedIn: 'root'
})
export class WorkLogSubmissionService {

    private meUrl = `${environment.apiUrl}/me`;

    constructor(private http: HttpClient) { }

    getMyConstructions(): Observable<ConstructionNames[]> {
        return this.http.get<ConstructionNames[]>(`${this.meUrl}/constructions`);
    }

    getMyBudgetTree(constructionId: number): Observable<BudgetItem[]> {
        return this.http.get<BudgetItem[]>(`${this.meUrl}/constructions/${constructionId}/budgetTree`);
    }
}
