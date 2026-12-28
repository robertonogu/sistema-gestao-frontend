import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

@NgModule({
    imports: [RouterModule.forChild([
        { path: 'employees', data: { breadcrumb: 'Funcionários'}, loadChildren: () => import('./employee/list-employees/list-employees.module').then(m => m.ListEmployeesModule) },
        { path: 'absences', data: { breadcrumb: 'Ausências'}, loadChildren: () => import('./absence/list-absences/list-absences.module').then(m => m.ListAbsencesModule) },
        { path: 'create-absence', loadChildren: () => import('./absence/create-absence/create-absence.module').then(m => m.CreateAbsenceModule) },
        { path: 'worklogs', data: { breadcrumb: 'Registos de Trabalho'}, loadChildren: () => import('./worklog/list-worklogs/list-worklogs.module').then(m => m.ListWorkLogsModule) },
        { path: 'timemap', loadChildren: () => import('./timemap/timemap/timemap.module').then(m => m.TimeMapModule) },
        { path: 'requests', data: { breadcrumb: 'Pedidos dos funcionários'}, loadComponent: () => import('./employee-requests/employee-requests.component').then(m => m.EmployeeRequestsComponent) },
        { path: 'work-types', data: { breadcrumb: 'Tipos de trabalho'}, loadComponent: () => import('./work-types/work-types.component').then(m => m.WorkTypesComponent) },
        { path: 'users', data: { breadcrumb: 'Utilizadores'}, loadChildren: () => import('./users/users.module').then(m => m.UsersModule) },
        { path: '**', redirectTo: '/notfound' }
    ])],
    exports: [RouterModule]
})
export class PeopleRoutingModule { }
