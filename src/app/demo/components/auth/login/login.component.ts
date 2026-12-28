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
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 3rem;
    color: #fff;
    background:
        radial-gradient(circle at 15% 10%, rgba(255,255,255,.18), transparent 45%),
        radial-gradient(circle at 90% 90%, rgba(0,0,0,.25), transparent 50%),
        linear-gradient(135deg, var(--primary-600), var(--primary-800));
    overflow: hidden;
}
.lg-brand::after {
    content: '';
    position: absolute;
    right: -120px;
    bottom: -120px;
    width: 420px;
    height: 420px;
    border-radius: 50%;
    border: 60px solid rgba(255,255,255,.07);
}
.lg-brand-inner { position: relative; z-index: 1; max-width: 26rem; }
.lg-logo {
    width: 3.5rem; height: 3.5rem;
    border-radius: 14px;
    background: rgba(255,255,255,.16);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.5rem;
    margin-bottom: 1.5rem;
}
.lg-logo-sm { width: 2.5rem; height: 2.5rem; font-size: 1.1rem; margin: 0; background: var(--primary-color); color: #fff; border-radius: 10px; }
.lg-brand-title {
    font-family: 'Bricolage Grotesque Variable', sans-serif;
    font-size: 3rem; font-weight: 800; margin: 0 0 .75rem; letter-spacing: -0.03em; line-height: 1.05;
    color: #fff;
}
.lg-gold {
    background: linear-gradient(120deg, #fde68a, #f5b301 55%, #d98e04);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
}
.lg-gold-dark { color: #d98e04; }
.lg-foot {
    margin-top: 2.5rem; padding-top: 1.25rem;
    border-top: 1px solid rgba(255,255,255,.18);
    font-size: .8rem; letter-spacing: .08em; text-transform: uppercase; opacity: .65;
}
.lg-brand-text { font-size: 1.1rem; color: rgba(255,255,255,.88); margin: 0 0 2rem; line-height: 1.5; }
.lg-points { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .9rem; }
.lg-points li { display: flex; align-items: flex-start; gap: .75rem; font-size: .95rem; color: rgba(255,255,255,.92); line-height: 1.4; }
.lg-points i {
    flex: 0 0 auto; margin-top: .1rem;
    width: 1.3rem; height: 1.3rem; border-radius: 50%;
    background: rgba(255,255,255,.18);
    display: flex; align-items: center; justify-content: center; font-size: .65rem;
}
.lg-panel { display: flex; align-items: center; justify-content: center; padding: 2rem 1.25rem; }
.lg-card { width: 100%; max-width: 25rem; }
.lg-mobile-brand {
    display: none; align-items: center; gap: .75rem; margin-bottom: 2rem;
    font-family: 'Bricolage Grotesque Variable', sans-serif; font-size: 1.3rem; font-weight: 700; color: var(--text-color);
}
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
    .lg-panel { align-items: flex-start; padding-top: 3.5rem; }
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
