import { NgModule } from '@angular/core';
import { ExtraOptions, RouterModule, Routes } from '@angular/router';
import { AppLayoutComponent } from './layout/app.layout.component';
import { adminGuard, employeeGuard } from './demo/service/auth/auth.guards';

const routerOptions: ExtraOptions = {
    anchorScrolling: 'enabled'
};

const routes: Routes = [
    {
        path: '', component: AppLayoutComponent, canActivate: [adminGuard],
        children: [
            { path: '', loadChildren: () => import('./demo/components/dashboards/dashboards.module').then(m => m.DashboardsModule) },
            { path: 'transactions', data: { breadcrumb: 'Transações' }, loadChildren: () => import('./demo/components/transactions/transactions.module').then(m => m.TransactionsModule) },
            { path: 'constructions', data: { breadcrumb: 'Obras' }, loadChildren: () => import('./demo/components/construction/construction.module').then(m => m.ConstructionModule) },
            { path: 'queries', data: { breadcrumb: 'Consultas' }, loadChildren: () => import('./demo/components/queries/queries.module').then(m => m.QueriesModule) },
            { path: 'inventory', data: { breadcrumb: 'Inventário' }, loadChildren: () => import('./demo/components/inventory/inventory.module').then(m => m.InventoryModule) },
            { path: 'people', data: { breadcrumb: 'Pessoal' }, loadChildren: () => import('./demo/components/people/people.module').then(m => m.PeopleModule) },
            { path: 'company', data: { breadcrumb: 'Empresa' }, loadChildren: () => import('./demo/components/company/company.module').then(m => m.CompanyModule) },
        ]
    },
    { path: 'auth', data: { breadcrumb: 'Auth' }, loadChildren: () => import('./demo/components/auth/auth.module').then(m => m.AuthModule) },
    { path: 'capture/:token', loadComponent: () => import('./demo/components/invoice-capture/invoice-capture.component').then(m => m.InvoiceCaptureComponent) },
    { path: 'capture', loadComponent: () => import('./demo/components/invoice-capture/invoice-capture.component').then(m => m.InvoiceCaptureComponent) },
    {
        path: 'app', canActivate: [employeeGuard],
        children: [
            { path: '', loadComponent: () => import('./demo/components/employee-app/employee-app.component').then(m => m.EmployeeAppComponent) },
            { path: 'registar', loadComponent: () => import('./demo/components/employee-app/register-day/register-day.component').then(m => m.RegisterDayComponent) },
            { path: 'ferias', loadComponent: () => import('./demo/components/employee-app/vacation/vacation.component').then(m => m.VacationComponent) },
            { path: 'material', loadComponent: () => import('./demo/components/employee-app/material/material-request.component').then(m => m.MaterialRequestComponent) },
            { path: '**', redirectTo: '' }
        ]
    },
    { path: 'notfound', loadChildren: () => import('./demo/components/notfound/notfound.module').then(m => m.NotfoundModule) },
    { path: '**', redirectTo: '/notfound' }
];

@NgModule({
    imports: [RouterModule.forRoot(routes, routerOptions)],
    exports: [RouterModule]
})
export class AppRoutingModule { }
