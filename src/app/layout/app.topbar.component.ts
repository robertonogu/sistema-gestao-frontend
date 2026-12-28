import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { AuthService } from 'src/app/demo/service/auth/auth.service';

interface SearchEntry {
    label: string;
    group: string;
    icon: string;
    route: string;
}

const SEARCH_ENTRIES: SearchEntry[] = [
    { label: 'Visão geral', group: 'Dashboard', icon: 'pi-home', route: '/' },
    { label: 'Nova venda', group: 'Atalhos', icon: 'pi-plus', route: '/transactions/sales/create-sale' },
    { label: 'Nova receita', group: 'Atalhos', icon: 'pi-plus', route: '/transactions/revenues/create-revenue' },
    { label: 'Nova despesa', group: 'Atalhos', icon: 'pi-plus', route: '/transactions/expenses/create-expense' },
    { label: 'Novo pagamento', group: 'Atalhos', icon: 'pi-plus', route: '/transactions/payments/create-payment' },
    { label: 'Nova deslocação', group: 'Atalhos', icon: 'pi-plus', route: '/constructions/vehicleCosts/create-vehicleCost' },
    { label: 'Vendas', group: 'Transações', icon: 'pi-wallet', route: '/transactions/sales' },
    { label: 'Receitas', group: 'Transações', icon: 'pi-wallet', route: '/transactions/revenues' },
    { label: 'Despesas', group: 'Transações', icon: 'pi-wallet', route: '/transactions/expenses' },
    { label: 'Pagamentos', group: 'Transações', icon: 'pi-wallet', route: '/transactions/payments' },
    { label: 'Movimentações', group: 'Transações', icon: 'pi-wallet', route: '/transactions/movements' },
    { label: 'Contas corrente', group: 'Consultas', icon: 'pi-search', route: '/queries/currentAccounts' },
    { label: 'Saldos', group: 'Consultas', icon: 'pi-search', route: '/queries/balances' },
    { label: 'Débitos', group: 'Consultas', icon: 'pi-search', route: '/queries/debts' },
    { label: 'Extrato de conta', group: 'Consultas', icon: 'pi-search', route: '/queries/accountLogs' },
    { label: 'Extrato de caixa', group: 'Consultas', icon: 'pi-search', route: '/queries/cashAccountLogs' },
    { label: 'Obras', group: 'Obras', icon: 'pi-building', route: '/constructions' },
    { label: 'Serviços externos', group: 'Obras', icon: 'pi-building', route: '/constructions/externalServices' },
    { label: 'Deslocações', group: 'Obras', icon: 'pi-building', route: '/constructions/vehicleCosts' },
    { label: 'Custo por hora', group: 'Obras', icon: 'pi-building', route: '/constructions/costEmployeeHours' },
    { label: 'Artigos', group: 'Inventário', icon: 'pi-box', route: '/inventory/articles' },
    { label: 'Veículos', group: 'Inventário', icon: 'pi-box', route: '/inventory/vehicles' },
    { label: 'Equipamentos', group: 'Inventário', icon: 'pi-box', route: '/inventory/equipments' },
    { label: 'Ferramentas', group: 'Inventário', icon: 'pi-box', route: '/inventory/tools' },
    { label: 'Biblioteca', group: 'Inventário', icon: 'pi-box', route: '/inventory/library' },
    { label: 'Funcionários', group: 'Pessoal', icon: 'pi-users', route: '/people/employees' },
    { label: 'Ausências', group: 'Pessoal', icon: 'pi-users', route: '/people/absences' },
    { label: 'Mapa de tempos', group: 'Pessoal', icon: 'pi-users', route: '/people/worklogs' },
    { label: 'Mapa de horas', group: 'Pessoal', icon: 'pi-users', route: '/people/timemap' },
    { label: 'Pedidos dos funcionários', group: 'Pessoal', icon: 'pi-users', route: '/people/requests' },
    { label: 'Tipos de trabalho', group: 'Pessoal', icon: 'pi-sitemap', route: '/people/work-types' },
    { label: 'Utilizadores', group: 'Pessoal', icon: 'pi-users', route: '/people/users' },
    { label: 'Clientes', group: 'Empresa', icon: 'pi-briefcase', route: '/company/clients' },
    { label: 'Fornecedores', group: 'Empresa', icon: 'pi-briefcase', route: '/company/suppliers' },
    { label: 'Entidades externas', group: 'Empresa', icon: 'pi-briefcase', route: '/company/externalEntities' },
    { label: 'Financiadores', group: 'Empresa', icon: 'pi-briefcase', route: '/company/financers' },
    { label: 'Credores', group: 'Empresa', icon: 'pi-briefcase', route: '/company/creditors' },
    { label: 'Contas', group: 'Empresa', icon: 'pi-briefcase', route: '/company/accounts' },
    { label: 'Categorias de despesa', group: 'Empresa', icon: 'pi-briefcase', route: '/company/expenseCategories' }
];

function normalize(text: string): string {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

@Component({
    selector: 'app-topbar',
    templateUrl: './app.topbar.component.html',
    styles: [`
.topbar-menu { align-items: center; }
.tb-search { position: relative; }
.tb-search-box { display: block; }
.tb-search-box input { width: 18rem; max-width: 100%; border-radius: 999px; padding-top: .55rem; padding-bottom: .55rem; padding-right: 4.2rem; }
.tb-kbd {
    position: absolute; right: .75rem; top: 50%; transform: translateY(-50%);
    font-family: inherit; font-size: .68rem; font-weight: 600; color: var(--text-color-secondary);
    border: 1px solid var(--surface-border); border-radius: 6px; padding: .1rem .4rem; background: var(--surface-ground);
    pointer-events: none;
}
.tb-results {
    position: absolute; top: calc(100% + .5rem); right: 0; width: 24rem; max-width: 90vw; max-height: 22rem; overflow-y: auto;
    background: var(--surface-overlay, var(--surface-card)); border: 1px solid var(--surface-border); border-radius: 12px;
    box-shadow: 0 12px 32px rgba(0,0,0,.14); padding: .4rem; z-index: 1100;
}
.tb-result {
    width: 100%; display: flex; align-items: center; gap: .75rem; text-align: left;
    background: transparent; border: none; border-radius: 8px; padding: .55rem .7rem; cursor: pointer;
    color: var(--text-color); font-family: inherit; font-size: .92rem;
}
.tb-result i { color: var(--primary-color); width: 1.1rem; text-align: center; }
.tb-result.active { background: var(--surface-hover); }
.tb-result-label { flex: 1 1 auto; font-weight: 500; }
.tb-result-group { font-size: .75rem; color: var(--text-color-secondary); }
.tb-empty { padding: .9rem; font-size: .9rem; color: var(--text-color-secondary); text-align: center; }

.tb-user { position: relative; margin-left: 1rem; }
.tb-user-btn {
    display: flex; align-items: center; gap: .6rem; background: transparent; border: 1px solid transparent;
    border-radius: 999px; padding: .25rem .6rem .25rem .25rem; cursor: pointer; font-family: inherit;
    color: var(--text-color); transition: background .15s, border-color .15s;
}
.tb-user-btn:hover, .tb-user-btn.open { background: var(--surface-hover); border-color: var(--surface-border); }
.tb-avatar {
    flex: 0 0 auto; width: 2.1rem; height: 2.1rem; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    background: var(--primary-color); color: #fff; font-weight: 700; font-size: .8rem; letter-spacing: .02em;
}
.tb-avatar-lg { width: 2.8rem; height: 2.8rem; font-size: 1rem; }
.tb-user-text { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.15; }
.tb-user-name { font-weight: 600; font-size: .88rem; }
.tb-user-role { font-size: .72rem; color: var(--text-color-secondary); }
.tb-chevron { font-size: .7rem; color: var(--text-color-secondary); transition: transform .15s; }
.tb-user-btn.open .tb-chevron { transform: rotate(180deg); }
.tb-menu {
    position: absolute; right: 0; top: calc(100% + .5rem); width: 16rem;
    background: var(--surface-overlay, var(--surface-card)); border: 1px solid var(--surface-border); border-radius: 12px;
    box-shadow: 0 12px 32px rgba(0,0,0,.14); padding: .5rem; z-index: 1100;
}
.tb-menu-head { display: flex; align-items: center; gap: .75rem; padding: .6rem; }
.tb-menu-id { display: flex; flex-direction: column; min-width: 0; }
.tb-menu-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tb-menu-user { font-size: .8rem; color: var(--text-color-secondary); overflow: hidden; text-overflow: ellipsis; }
.tb-menu-sep { height: 1px; background: var(--surface-border); margin: .35rem 0; }
.tb-menu-item {
    width: 100%; display: flex; align-items: center; gap: .7rem; padding: .6rem .7rem; border: none; border-radius: 8px;
    background: transparent; cursor: pointer; font-family: inherit; font-size: .92rem; color: var(--text-color);
}
.tb-menu-item:hover { background: var(--surface-hover); }
.tb-danger { color: #dc2626; }
@media (max-width: 991px) {
    .tb-user-text, .tb-chevron { display: none; }
    .tb-user-btn { padding: .25rem; }
    .tb-search-box input {
        width: 2.5rem; height: 2.5rem; padding: 0; cursor: pointer; color: transparent;
        transition: width .2s ease, padding .2s ease;
    }
    .tb-search-box input::placeholder { color: transparent; }
    .tb-search-box input:focus {
        width: min(16rem, calc(100vw - 7rem)); padding: .55rem .75rem .55rem 2.5rem; cursor: text; color: var(--text-color);
    }
    .tb-search-box input:focus::placeholder { color: var(--text-color-secondary); }
    .tb-results { position: fixed; top: 4.5rem; left: 1rem; right: 1rem; width: auto; max-width: none; }
    .tb-kbd { display: none; }
    .tb-user { margin-left: .5rem; }
}
`]
})
export class AppTopbarComponent {

    @ViewChild('menubutton') menuButton!: ElementRef;
    @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

    query = '';
    results: SearchEntry[] = [];
    activeIndex = 0;
    searchOpen = false;
    userOpen = false;

    constructor(public layoutService: LayoutService, public authService: AuthService, private router: Router) { }

    onMenuButtonClick() {
        this.layoutService.onMenuToggle();
    }

    onQueryChange(value: string): void {
        this.query = value ?? '';
        const q = normalize(this.query.trim());
        this.activeIndex = 0;
        if (!q) {
            this.results = [];
            return;
        }
        this.results = SEARCH_ENTRIES
            .filter(e => normalize(e.label).includes(q) || normalize(e.group).includes(q))
            .sort((a, b) => Number(!normalize(a.label).includes(q)) - Number(!normalize(b.label).includes(q)))
            .slice(0, 8);
    }

    onSearchKey(event: KeyboardEvent): void {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.activeIndex = Math.min(this.activeIndex + 1, this.results.length - 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.activeIndex = Math.max(this.activeIndex - 1, 0);
        } else if (event.key === 'Enter' && this.results[this.activeIndex]) {
            event.preventDefault();
            this.go(this.results[this.activeIndex]);
        } else if (event.key === 'Escape') {
            this.closeSearch();
            this.searchInput.nativeElement.blur();
        }
    }

    go(entry: SearchEntry): void {
        this.closeSearch();
        this.router.navigateByUrl(entry.route);
    }

    signOut(): void {
        this.userOpen = false;
        this.authService.logout();
    }

    initials(name: string): string {
        const parts = (name || '').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return '?';
        const first = parts[0][0];
        const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
        return (first + last).toUpperCase();
    }

    roleLabel(role: string): string {
        return role === 'ADMIN' ? 'Administrador' : 'Funcionário';
    }

    @HostListener('document:click')
    onDocumentClick(): void {
        this.searchOpen = false;
        this.userOpen = false;
    }

    @HostListener('document:keydown', ['$event'])
    onDocumentKey(event: KeyboardEvent): void {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            this.searchInput?.nativeElement.focus();
        }
    }

    private closeSearch(): void {
        this.searchOpen = false;
        this.query = '';
        this.results = [];
    }
}
