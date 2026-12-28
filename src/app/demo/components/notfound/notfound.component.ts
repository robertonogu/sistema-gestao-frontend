import { Component } from '@angular/core';
import { Location } from '@angular/common';

@Component({
	templateUrl: './notfound.component.html',
	styles: [`
:host { display: block; }
.nf-page {
	min-height: 100vh;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 1.5rem;
	font-family: 'Instrument Sans Variable', var(--font-family), sans-serif;
	background:
		radial-gradient(circle at 20% 15%, color-mix(in srgb, var(--primary-color) 14%, transparent), transparent 45%),
		var(--surface-ground);
}
.nf-card {
	width: 100%;
	max-width: 30rem;
	text-align: center;
	padding: 3rem 2rem;
	background: var(--surface-card);
	border: 1px solid var(--surface-border);
	border-radius: 16px;
	position: relative;
}
.nf-code {
	font-family: 'Bricolage Grotesque Variable', sans-serif;
	font-size: 6.5rem;
	font-weight: 800;
	line-height: 1;
	letter-spacing: -0.04em;
	color: var(--primary-color);
	opacity: .16;
}
.nf-icon {
	width: 3.5rem;
	height: 3.5rem;
	margin: -2.2rem auto 1.25rem;
	border-radius: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.5rem;
	color: #fff;
	background: var(--primary-color);
}
.nf-title {
	font-family: 'Bricolage Grotesque Variable', sans-serif;
	font-size: 1.7rem;
	font-weight: 700;
	letter-spacing: -0.02em;
	margin: 0 0 .5rem;
	color: var(--text-color);
}
.nf-text { margin: 0 0 1.75rem; color: var(--text-color-secondary); line-height: 1.5; }
.nf-actions { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
`]
})
export class NotfoundComponent {
	constructor(private location: Location) {}

	back(): void {
		this.location.back();
	}
}
