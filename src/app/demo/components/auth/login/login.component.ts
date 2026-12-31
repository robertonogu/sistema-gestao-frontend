import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { AuthService } from 'src/app/demo/service/auth/auth.service';

@Component({
    templateUrl: './login.component.html',
    styles: [`
:host { display: block; }
.lg-page {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    min-height: 100vh;
    font-family: 'Instrument Sans Variable', var(--font-family), sans-serif;
    background: var(--surface-ground);
}
.lg-brand {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 3rem;
    background: linear-gradient(160deg, #EFEADF 0%, #DCD3C1 100%);
}
.lg-dark .lg-brand { background: linear-gradient(160deg, #3A352C 0%, #26231D 100%); }
.lg-logo-wrap { width: min(100%, 22rem); }
.lg-logo-wrap img { width: 100%; height: auto; display: block; mix-blend-mode: multiply; }
.lg-dark .lg-logo-wrap img { filter: invert(1); mix-blend-mode: screen; }
.lg-panel { display: flex; align-items: center; justify-content: center; padding: 2rem 1.25rem; }
.lg-card { width: 100%; max-width: 25rem; }
.lg-mobile-brand { display: none; margin-bottom: 2rem; }
.lg-mobile-brand .lg-logo-wrap { width: 11rem; }
.lg-title {
    font-family: 'Bricolage Grotesque Variable', sans-serif;
    font-size: 2rem; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 .35rem; color: var(--text-color);
}
.lg-sub { margin: 0 0 1.75rem; color: var(--text-color-secondary); }
.lg-field { margin-bottom: 1.1rem; }
.lg-field label { display: block; font-size: .8rem; font-weight: 600; color: var(--text-color-secondary); margin-bottom: .4rem; }
.lg-field input { height: 2.9rem; border-radius: 10px; }
.lg-eye { cursor: pointer; color: var(--text-color-secondary); }
.lg-eye:hover { color: var(--primary-color); }
.lg-alert {
    display: flex; align-items: flex-start; gap: .5rem;
    padding: .7rem .9rem; border-radius: 10px; font-size: .88rem; margin-bottom: 1.1rem;
}
.lg-alert i { margin-top: .15rem; }
.lg-alert-warn { background: rgba(249,115,22,.1); color: #c2570c; }
.lg-alert-error { background: rgba(239,68,68,.1); color: #c0392b; }
:host ::ng-deep .lg-submit.p-button { height: 2.9rem; border-radius: 10px; font-weight: 600; justify-content: center; margin-top: .5rem; }
@media (max-width: 900px) {
    .lg-page { grid-template-columns: 1fr; }
    .lg-brand { display: none; }
    .lg-mobile-brand { display: flex; }
    .lg-page { min-height: 100vh; min-height: 100dvh; }
    .lg-panel { align-items: center; padding: 1.5rem 1.25rem; }
    .lg-mobile-brand { justify-content: center; }
}
`]
})
export class LoginComponent implements OnInit {

    username = '';
    password = '';
    loading = false;
    error: string | null = null;
    expired = false;
    showPassword = false;

    constructor(private layoutService: LayoutService, private authService: AuthService,
                private router: Router, private route: ActivatedRoute) {}

    get dark(): boolean {
        return this.layoutService.config().colorScheme !== 'light';
    }

    ngOnInit(): void {
        this.expired = !!this.route.snapshot.queryParams['expired'];
        if (this.authService.session) this.router.navigateByUrl(this.authService.homeRoute());
    }

    login(): void {
        if (!this.username.trim() || !this.password) {
            this.error = 'Indique o utilizador e a palavra-passe.';
            return;
        }
        this.loading = true;
        this.error = null;
        this.authService.login(this.username.trim(), this.password).subscribe({
            next: (session) => {
                this.loading = false;
                const returnUrl: string | undefined = this.route.snapshot.queryParams['returnUrl'];
                const fitsRole = returnUrl && returnUrl.startsWith('/app') === (session.role === 'EMPLOYEE');
                this.router.navigateByUrl(fitsRole ? returnUrl : this.authService.homeRoute());
            },
            error: (err) => {
                this.loading = false;
                this.error = err?.status === 0
                    ? 'Sem ligação ao servidor. Verifique a internet e tente de novo.'
                    : err?.error?.message ?? 'Não foi possível entrar. Tente de novo.';
            }
        });
    }
}
