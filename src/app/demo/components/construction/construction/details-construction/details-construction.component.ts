import { HttpClient } from '@angular/common/http';
import { Location } from '@angular/common';
import { Component, computed, HostListener, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import * as ExcelJS from 'exceljs';
import { forkJoin } from 'rxjs';
import { CashflowMonth } from 'src/app/demo/api/cashflowMonth';
import { ConstructionCalendarEvent } from 'src/app/demo/api/constructionCalendarEvent';
import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { ItemCost } from 'src/app/demo/api/itemCost';
import { MessageService } from 'primeng/api';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { ConstructionService } from 'src/app/demo/service/construction/constructionService';

interface CostBucket { budgeted: number; actual: number; }

interface CostsByItemSplit {
  budgetItemId: number;
  name: string;
  materials: CostBucket;
  workLog: CostBucket;
  externalServices: CostBucket;
}

interface CatItem { name: string; value: number; }

type SourceKey = 'materials' | 'workLog' | 'externalServices';

@Component({
  templateUrl: './details-construction.component.html',
  providers: [MessageService],
  styles: [`
  :host {
  --bg: #ffffff;
  --surface-2: #fafbfc;
  --border: #e6e8ec;
  --text: #1a1d23;
  --text-2: #555a63;
  --text-3: #8a8f99;
  --accent: oklch(0.62 0.13 250);
  --accent-soft: oklch(0.96 0.025 250);
  --success: oklch(0.55 0.13 155);
  --danger:  oklch(0.62 0.18 25);
  --radius: 10px;
  --font-mono: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
  display: block;
}

.obra-header {
  display: flex;
  gap: 0;
  align-items: stretch;
}

.obra-photo {
  position: relative;
  width: 130px;
  flex-shrink: 0;
  border-radius: var(--radius) 0 0 var(--radius);
  overflow: hidden;
  background: var(--surface-2);

  img { width: 100%; height: 100%; object-fit: cover; }
}
.obra-photo-placeholder {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-3);
  background-image:
    repeating-linear-gradient(-45deg,
      oklch(0.96 0.005 250),
      oklch(0.96 0.005 250) 8px,
      oklch(0.94 0.01 250)  8px,
      oklch(0.94 0.01 250)  16px);
  font-family: var(--font-mono);
  font-size: 10px;
}

.obra-card {
  flex: 1;
  background: #ffffff;
  border: 1px solid var(--border);
  border-radius: 0 var(--radius) var(--radius) 0;
  padding: 16px 20px;
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 20px;
  align-items: center;
  min-width: 0;
}

.obra-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.obra-id {
  display: flex; gap: 8px; align-items: center;
  font-size: 12px; color: var(--text-2);
}

.obra-name {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text);
  line-height: 1.2;
}

.obra-morada {
  color: var(--text-2);
  font-size: 13px;
}

.obra-progress { margin-top: 4px; }

.progress-head {
  display: flex; justify-content: space-between;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-3);
  margin-bottom: 6px;
}

.progress-track {
  position: relative;
  height: 6px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 999px;
  overflow: hidden;
}
.progress-fill {
  position: absolute; inset: 0 auto 0 0;
  background: var(--accent);
  border-radius: 999px;
  transition: width 0.3s;
}

.obra-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 28px;
  padding-left: 20px;
  border-left: 1px solid var(--border);
}
.meta-row {
  display: flex; flex-direction: column;
  gap: 2px;
}
.meta-label {
  color: var(--text-3); font-size: 10px;
  text-transform: uppercase; letter-spacing: 0.05em;
}
.meta-value { color: var(--text); font-size: 13px; font-weight: 600; }
.meta-value.success { color: var(--success); }

.muted { color: var(--text-3); }
.mono  { font-family: var(--font-mono); }

@media (max-width: 900px) {
  .obra-header { flex-direction: column; }
  .obra-card   { grid-template-columns: 1fr; }
  .obra-meta   { padding-left: 0; border-left: none; border-top: 1px solid var(--border); padding-top: 12px; }
}
   :host {
  --bg: #f7f8fa;
  --surface: #ffffff;
  --surface-2: #fafbfc;
  --border: #e6e8ec;
  --text: #1a1d23;
  --text-2: #555a63;
  --text-3: #8a8f99;
  --danger: oklch(0.62 0.18 25);
  --success: oklch(0.55 0.13 155);
  --radius: 10px;
  --font-mono: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  color: var(--text);
  font-size: 14px;
}

.muted { color: var(--text-3); }
.mono  { font-family: var(--font-mono); }

.dash-header {
  display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;
  h1 { margin: 4px 0 2px; font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
  .header-actions { display: flex; gap: 8px; align-items: center; }
}

.kpi-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
.kpi-grid .card { position: relative; }

.obra-edit-lupa {
  position: absolute;
  top: 10px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  color: var(--text-3);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover { background: var(--surface-2); color: var(--accent); }
  i { font-size: 13px; }
}

:host ::ng-deep .exec-card .p-card-body { padding: 16px; }
.exec-head { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 13px; }
.seg-bar {
  display: flex; height: 20px; border-radius: 6px; overflow: hidden;
  background: var(--surface-2); border: 1px solid var(--border);
  .seg { transition: width 0.3s; }
}
.seg-legend {
  display: flex; gap: 20px; flex-wrap: wrap; margin-top: 10px; font-size: 12px;
  .legend-item { display: inline-flex; gap: 6px; align-items: center; }
  .dot { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
}

.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.source-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; align-items: stretch; }

.section-head { margin-top: 12px; display: flex; flex-direction: column; gap: 2px; }
.section-title {
  margin: 0; font-family: var(--dash-display); font-size: 1.25rem; font-weight: 600;
  letter-spacing: -0.015em; color: var(--text);
}
.section-sub { margin: 0; font-size: 13px; color: var(--text-3); }

.card-title {
  display: flex; gap: 8px; align-items: center;
  font-weight: 600; font-size: 13px; padding: 14px 16px 0;
  i { color: var(--text-3); }
}
:host ::ng-deep .p-card {
  border: 1px solid var(--border) !important;
  box-shadow: 0 1px 2px rgba(15,20,30,0.04) !important;
  border-radius: var(--radius) !important;
}
:host ::ng-deep .p-card .p-card-body { padding: 14px 16px; }

.source-card-head { padding: 16px 16px 0; }
.source-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.source-title { display: flex; align-items: center; gap: 10px; min-width: 0; }
.source-icon {
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  width: 36px; height: 36px; border-radius: 10px;
  i { font-size: 15px; }
}
.source-title-text { display: flex; flex-direction: column; min-width: 0; }
.source-name { font-family: var(--dash-display); font-size: 1.05rem; font-weight: 600; letter-spacing: -0.01em; line-height: 1.2; }
.source-count { font-size: 12px; color: var(--text-3); }
.source-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
.export-materials-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; border: none; background: transparent;
  color: var(--text-3); cursor: pointer; border-radius: 8px;
  transition: background 0.15s, color 0.15s;
  &:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  &:disabled { cursor: default; opacity: 0.6; }
  i { font-size: 13px; }
}

.source-summary { margin-top: 16px; }
.source-real {
  font-family: var(--dash-display); font-size: 1.6rem; font-weight: 650; letter-spacing: -0.02em;
  line-height: 1.1; font-variant-numeric: tabular-nums;
  &.over { color: var(--danger); }
}
.source-of { margin-top: 3px; font-size: 12.5px; color: var(--text-3); font-variant-numeric: tabular-nums; }
.source-meter { height: 8px; margin-top: 12px; border-radius: 999px; background: #eef0f3; overflow: hidden; }
.source-meter-fill { height: 100%; border-radius: 999px; transition: width 0.3s; }
.source-meter-foot {
  display: flex; justify-content: space-between; align-items: center; gap: 8px;
  min-height: 22px; margin-top: 6px; font-size: 12px; color: var(--text-2);
}
.over-pill {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; font-size: 11px; font-weight: 600;
  color: oklch(0.5 0.17 25); background: oklch(0.96 0.03 25); border-radius: 999px;
  i { font-size: 10px; }
}

:host ::ng-deep .p-card.source-card .p-card-body { padding-top: 0; }
:host ::ng-deep .p-card.source-card .p-card-content { padding: 0; }
.bars { margin-top: 12px; border-top: 1px solid #eef0f3; }
.item-row { padding: 11px 0; border-bottom: 1px solid #f1f3f6; }
.item-row:last-of-type { border-bottom: none; }
.item-row-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.item-name-wrap { display: flex; align-items: center; gap: 4px; min-width: 0; }
.item-label { font-size: 13.5px; font-weight: 500; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.item-lupa {
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  width: 22px; height: 22px; border-radius: 6px; color: var(--text-3); opacity: 0;
  transition: opacity 0.15s, background 0.15s, color 0.15s;
  &:hover { background: var(--surface-2); color: var(--text); }
  &:focus-visible { opacity: 1; }
  i { font-size: 11px; }
}
.item-row:hover .item-lupa { opacity: 1; }
.item-pct {
  flex-shrink: 0; padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
  font-variant-numeric: tabular-nums;
  &.ok   { color: oklch(0.45 0.1 155); background: oklch(0.96 0.03 155); }
  &.warn { color: oklch(0.5 0.13 70);  background: oklch(0.96 0.05 85); }
  &.over { color: oklch(0.5 0.17 25);  background: oklch(0.96 0.03 25); }
  &.none { color: var(--text-3);       background: var(--surface-2); }
}
.item-bar { height: 6px; margin-top: 9px; border-radius: 999px; background: #eef0f3; overflow: hidden; }
.item-bar-fill { height: 100%; border-radius: 999px; transition: width 0.3s; }
.item-amounts {
  display: flex; justify-content: space-between; gap: 8px; margin-top: 6px;
  font-size: 12px; color: var(--text-3); font-variant-numeric: tabular-nums;
  strong { font-size: 12.5px; font-weight: 600; color: var(--text); }
  strong.over { color: var(--danger); }
}
.more-btn {
  width: 100%; margin-top: 10px; padding: 8px; font: inherit; font-size: 12.5px; font-weight: 500;
  color: var(--text-2); background: transparent; border: 1px dashed var(--border); border-radius: 8px;
  cursor: pointer; transition: background 0.15s, color 0.15s;
  &:hover { background: var(--surface-2); color: var(--text); }
}
.empty-state.small { padding: 22px 0 12px; i { font-size: 1.3rem; } }

.month-block + .month-block { margin-top: 14px; }
.month-label { font-size: 11px; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px; }
.pay-row {
  display: grid; grid-template-columns: 80px 1fr auto; gap: 12px; align-items: center;
  padding: 8px 0; border-bottom: 1px solid var(--border); font-size: 13px;
  &:last-child { border-bottom: none; }
  .pay-date   { color: var(--text-3); font-size: 11px; }
  .pay-amount { font-weight: 600; }
  &.in  .pay-amount { color: var(--success); }
  &.out .pay-amount { color: var(--danger); }
}


:host {
  --dash-font: 'Instrument Sans Variable', 'Poppins', sans-serif;
  --dash-display: 'Bricolage Grotesque Variable', 'Poppins', sans-serif;
  --font-family: var(--dash-font);
  --font-mono: var(--dash-font);
  font-family: var(--dash-font);
}
.mono { font-variant-numeric: tabular-nums; }

.obra-header {
  border: 1px solid var(--border); border-radius: 14px; overflow: hidden; background: #ffffff;
  box-shadow: 0 1px 2px rgba(15,20,30,0.04);
}
.obra-photo { width: 200px; border-radius: 0; }
.obra-photo-placeholder {
  background-image: linear-gradient(135deg, oklch(0.95 0.02 250), oklch(0.9 0.04 265));
  color: oklch(0.6 0.08 260);
  i { font-size: 2.4rem; }
}
.obra-card { border: none; border-radius: 0; padding: 22px 26px; gap: 28px; }
.obra-id { gap: 10px; }
.obra-code {
  font-size: 12px; font-weight: 500; letter-spacing: 0.02em; color: var(--text-2);
  padding: 2px 9px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface-2);
}
.obra-name { font-family: var(--dash-display); font-size: 1.7rem; font-weight: 650; letter-spacing: -0.02em; line-height: 1.15; }
.obra-facts {
  list-style: none; margin: 2px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 20px;
  font-size: 13.5px; color: var(--text-2);
  li { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }
  i { font-size: 12px; color: var(--text-3); }
}
.obra-progress { margin-top: 10px; }
.progress-head { text-transform: none; letter-spacing: 0; font-size: 12.5px; color: var(--text-2); }
.obra-meta { grid-template-columns: 1fr 1fr; gap: 18px 24px; padding-left: 26px; }
.meta-label { font-size: 11.5px; letter-spacing: 0.04em; }
.meta-value { font-size: 14px; }
.meta-row.key .meta-value { font-family: var(--dash-display); font-size: 1.7rem; font-weight: 650; letter-spacing: -0.02em; line-height: 1.1; }
@media (max-width: 900px) {
  .obra-meta { padding-left: 0; }
  .obra-photo { width: 100%; height: 160px; }
}

.progress-track { height: 8px; }
.progress-fill { background: linear-gradient(90deg, oklch(0.68 0.12 250), oklch(0.58 0.15 255)); }
.progress-fill.overrun { background: linear-gradient(90deg, oklch(0.72 0.15 45), oklch(0.62 0.19 25)); }
.progress-head .danger, .meta-value.danger { color: var(--danger); }
.progress-alert {
  display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; padding: 3px 10px;
  font-size: 11px; font-weight: 600; color: oklch(0.5 0.17 25); background: oklch(0.96 0.03 25);
  border-radius: 999px;
  i { font-size: 11px; }
}

.mono, .meta-value, .kpi-value { font-variant-numeric: tabular-nums; }

.kpi-card { padding: 1rem 1.1rem; transition: box-shadow 0.15s, transform 0.15s; }
.kpi-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15,20,30,0.08); }
.kpi-top { display: flex; align-items: center; gap: 10px; }
.kpi-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
  background: color-mix(in oklch, var(--kpi-accent) 22%, white);
  color: color-mix(in oklch, var(--kpi-accent) 80%, black);
  i { font-size: 14px; }
}
.kpi-label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-3); }
.kpi-value { margin-top: 0.8rem; font-size: 1.6rem; font-weight: 700; letter-spacing: -0.01em; color: var(--text); overflow-wrap: anywhere; }
.kpi-sub { margin-top: 2px; font-size: 12px; color: var(--text-3); }

.seg-bar { height: 14px; border-radius: 999px; }
.seg-legend .legend-item { padding: 4px 10px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border); }
.seg-legend .dot { border-radius: 50%; }
.exec-note {
  display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 8px 12px; font-size: 12px;
  color: oklch(0.45 0.12 250); background: oklch(0.96 0.025 250); border-radius: 8px;
  i { font-size: 13px; }
}

.empty-state {
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px 0; color: var(--text-3);
  i { font-size: 1.8rem; opacity: 0.6; }
}

:host ::ng-deep .cost-table .p-datatable-thead > tr > th {
  background: transparent; color: var(--text-3); font-size: 11.5px; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.05em; padding: 0.75rem 0.9rem;
  border: none; border-bottom: 1px solid var(--border); white-space: nowrap;
}
:host ::ng-deep .cost-table .p-datatable-tbody > tr > td {
  background: transparent; padding: 0.7rem 0.9rem; font-size: 13.5px; color: var(--text-2);
  border: none; border-bottom: 1px solid #eef0f3;
}
:host ::ng-deep .cost-table .p-datatable-tbody > tr:hover > td { background: var(--surface-2); }
:host ::ng-deep .cost-table .p-datatable-tbody > tr.row-root > td { color: var(--text); font-weight: 600; border-bottom-color: var(--border); }
:host ::ng-deep .cost-table .p-datatable-tbody > tr.row-root:not(:first-child) > td { border-top: 1px solid var(--border); }
:host ::ng-deep .cost-table .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
:host ::ng-deep .cost-table .zero { color: #c3c7cf; font-weight: 400; }
:host ::ng-deep .cost-table .total-col { color: var(--text); font-weight: 600; background: #fafbfd; }
:host ::ng-deep .cost-table .item-cell { display: table-cell; min-width: 14rem; }
:host ::ng-deep .cost-table .item-num { display: inline-block; min-width: 2rem; margin-right: 0.5rem; font-size: 12px; font-weight: 500; color: var(--text-3); font-variant-numeric: tabular-nums; }
:host ::ng-deep .cost-table .share-bar { display: block; width: 64px; height: 3px; margin: 5px 0 0 auto; border-radius: 99px; background: #e8ebf0; overflow: hidden; }
:host ::ng-deep .cost-table .share-bar i { display: block; height: 100%; background: oklch(0.62 0.13 250); border-radius: 99px; }
:host ::ng-deep .cost-table .p-datatable-tfoot > tr > td {
  background: var(--text); color: #ffffff; font-weight: 600; padding: 0.85rem 0.9rem; border: none;
}
:host ::ng-deep .cost-table .p-datatable-tfoot > tr > td:first-child { border-radius: 0 0 0 8px; }
:host ::ng-deep .cost-table .p-datatable-tfoot > tr > td:last-child { border-radius: 0 0 8px 0; }
:host ::ng-deep .cost-table .empty-cell { text-align: center; color: var(--text-3); padding: 2rem; }

@media (prefers-reduced-motion: no-preference) {
  .obra-header, .kpi-grid, .section-head, .source-grid, :host ::ng-deep .p-card { animation: dash-in 0.4s ease both; }
  @keyframes dash-in { from { opacity: 0; } to { opacity: 1; } }
}
@media (prefers-reduced-motion: reduce) {
  .kpi-card, .kpi-card:hover { transition: none; transform: none; }
}

.loading-state { display: flex; flex-direction: column; gap: 16px; }
.loading-hint { display: flex; align-items: center; gap: 8px; color: var(--text-3); font-size: 13px; }
.sk-header { display: flex; min-height: 130px; }
.sk-header .sk-photo { flex-shrink: 0; }
.sk-card {
  flex: 1; display: flex; flex-direction: column; gap: 10px; justify-content: center;
  padding: 16px 20px; border: 1px solid var(--border); border-left: none;
  border-radius: 0 var(--radius) var(--radius) 0; background: #ffffff;
}
.sk-kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
.load-error {
  display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center;
  padding: 48px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: #ffffff;
  i { font-size: 2rem; color: var(--danger); }
  .load-error-actions { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; justify-content: center; }
}

.chart-host { height: 240px; padding: 8px 16px 16px; }
.cost-pie-host { position: relative; width: 100%; max-width: 560px; height: 380px; margin: 0 auto; overflow: hidden; }
:host ::ng-deep .cost-pie-host p-chart { display: block; width: 100%; height: 100%; }
:host ::ng-deep .cost-pie-host p-chart > div { width: 100%; height: 100%; }
.chart-host.sm { height: 180px; }
:host ::ng-deep .p-datatable-wrapper { overflow-x: auto; -webkit-overflow-scrolling: touch; }

@media (max-width: 1280px) {
  .kpi-grid, .sk-kpis { grid-template-columns: repeat(3, 1fr); }
  .source-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (hover: none) {
  .item-lupa { opacity: 1; width: 28px; height: 28px; }
  .item-lupa i { font-size: 13px; }
  .export-materials-btn { width: 32px; height: 32px; }
  .obra-edit-lupa { width: 32px; height: 32px; }
}

@media (max-width: 768px) {
  :host { padding: 12px; gap: 12px; }
  .obra-header { flex-direction: column; }
  .obra-photo { width: 100%; height: 150px; border-radius: var(--radius) var(--radius) 0 0; }
  .obra-card { border-radius: 0 0 var(--radius) var(--radius); border-top: none; padding: 14px; gap: 14px; }
  .obra-name { font-size: 18px; }
  .obra-meta { gap: 14px 16px; padding-left: 0; }
  .meta-row.key .meta-value { font-size: 1.4rem; }
  .kpi-grid, .sk-kpis { grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .sk-header { flex-direction: column; }
  .sk-header .sk-photo { width: 100% !important; height: 120px !important; }
  .sk-card { border-left: 1px solid var(--border); border-top: none; border-radius: 0 0 var(--radius) var(--radius); padding: 14px; }
  .kpi-grid .card { padding: 0.9rem; }
  .kpi-grid .card:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .kpi-label { font-size: 11px; }
  .kpi-value { font-size: 1.2rem; margin-top: 0.6rem; }
  .kpi-icon { width: 26px; height: 26px; }
  .obra-name { font-size: 18px; }
  .exec-head { flex-direction: column; gap: 4px; }
  .seg-legend { flex-direction: column; gap: 8px; }
  .seg-legend .legend-item { justify-content: space-between; width: 100%; }
  .source-grid { grid-template-columns: 1fr; }
  .section-title { margin-top: 4px; }
  .cost-pie-host { height: 320px; }
  :host ::ng-deep .p-card .p-card-body { padding: 12px; }
  :host ::ng-deep .p-datatable .p-datatable-thead > tr > th,
  :host ::ng-deep .p-datatable .p-datatable-tbody > tr > td,
  :host ::ng-deep .p-datatable .p-datatable-tfoot > tr > td { padding: 0.5rem 0.6rem; font-size: 12px; white-space: nowrap; }
}

@media (max-width: 480px) {
  .obra-card { grid-template-columns: 1fr; }
  .obra-meta { grid-template-columns: 1fr 1fr; }
}
  `]
})
export class DetailsConstructionComponent implements OnInit {

  itemsSplit: CostsByItemSplit[] = [];

  private sourceTotals: Record<SourceKey, CostBucket> = {
    materials: { budgeted: 0, actual: 0 },
    workLog: { budgeted: 0, actual: 0 },
    externalServices: { budgeted: 0, actual: 0 },
  };

  sourceRows: Record<SourceKey, CostsByItemSplit[]> = { materials: [], workLog: [], externalServices: [] };
  visibleRows: Record<SourceKey, CostsByItemSplit[]> = { materials: [], workLog: [], externalServices: [] };
  expandedSources = new Set<SourceKey>();
  readonly sourceLimit = 6;

  private buildSourceRows(): void {
    const keys: SourceKey[] = ['materials', 'workLog', 'externalServices'];
    for (const key of keys) {
      this.sourceRows[key] = this.itemsSplit
        .filter(it => it[key].budgeted > 0 || it[key].actual > 0)
        .sort((a, b) => b[key].actual - a[key].actual || b[key].budgeted - a[key].budgeted);
    }
    this.updateVisibleRows();
  }

  private updateVisibleRows(): void {
    const keys: SourceKey[] = ['materials', 'workLog', 'externalServices'];
    for (const key of keys) {
      this.visibleRows[key] = this.expandedSources.has(key)
        ? this.sourceRows[key]
        : this.sourceRows[key].slice(0, this.sourceLimit);
    }
  }

  toggleSource(key: SourceKey): void {
    if (this.expandedSources.has(key)) this.expandedSources.delete(key);
    else this.expandedSources.add(key);
    this.updateVisibleRows();
  }

  meterPct(key: SourceKey): number {
    const { budgeted, actual } = this.sourceTotals[key];
    if (budgeted > 0) return Math.min(100, (actual / budgeted) * 100);
    return actual > 0 ? 100 : 0;
  }

  statusOf(actual: number, budgeted: number): 'over' | 'warn' | 'ok' | 'none' {
    if (budgeted <= 0) return actual > 0 ? 'over' : 'none';
    if (actual > budgeted) return 'over';
    return actual / budgeted >= 0.85 ? 'warn' : 'ok';
  }

  pctLabel(actual: number, budgeted: number): string {
    return budgeted > 0 ? this.pctOf(actual, budgeted) + '%' : 'sem orçamento';
  }

  barColor(actual: number, budgeted: number, base: string): string {
    const status = this.statusOf(actual, budgeted);
    if (status === 'over') return 'oklch(0.62 0.18 25)';
    if (status === 'warn') return 'oklch(0.72 0.15 75)';
    return base;
  }

  trackByItem = (_: number, item: CostsByItemSplit): string => item.budgetItemId + '|' + item.name;
  trackBySource = (_: number, col: { key: string }): string => col.key;

  private computeItemsSplit(): CostsByItemSplit[] {
    if (!this.constructionDetails) return [];

    const byName = new Map<string, CostsByItemSplit>();
    const ensure = (name: string, budgetItemId: number): CostsByItemSplit => {
      let entry = byName.get(name);
      if (!entry) {
        entry = {
          budgetItemId,
          name,
          materials: { budgeted: 0, actual: 0 },
          workLog: { budgeted: 0, actual: 0 },
          externalServices: { budgeted: 0, actual: 0 },
        };
        byName.set(name, entry);
      }
      return entry;
    };

    for (const item of this.constructionDetails.articlesItemsCost ?? []) {
      ensure(item.name, item.budgetItemId).materials = { budgeted: item.budgetValue, actual: item.value };
    }
    for (const item of this.constructionDetails.workItemsCost ?? []) {
      ensure(item.name, item.budgetItemId).workLog = { budgeted: item.budgetValue, actual: item.value };
    }
    for (const item of this.constructionDetails.externalServiceItemsCost ?? []) {
      ensure(item.name, item.budgetItemId).externalServices = { budgeted: item.budgetValue, actual: item.value };
    }

    return Array.from(byName.values());
  }

  constructionDetails!: ConstructionDetails;
  cashflowChartData: any;
  cashflowChartOptions: any;

  calendarYear: number = new Date().getFullYear();
  calendarMonth: number = new Date().getMonth();
  calendarWeeks: (number | null)[][] = [];

  activeTab: 'item' | 'source' = 'item';

  readonly WEEK_DAYS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
  readonly MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  constructionId = -1;
  exportingMaterials = false;

  private readonly materialsTemplateUrl = 'assets/Mapa Materiais - Template.xlsx';
  private readonly materialsTemplateSheet = 'Mapa de materiais';
  private readonly materialsTemplateFirstDataRow = 4;

  constructor(
    private constructionService: ConstructionService,
    private http: HttpClient,
    private route: ActivatedRoute,
    private location: Location,
    private messageService: MessageService
  ) {}

  loadError = '';

  ngOnInit(): void {
    this.constructionId = Number(this.route.snapshot.params['constructionId']);
    this.load();
  }

  load(): void {
    this.loadError = '';
    this.constructionService.getConstructionDetails(this.constructionId).subscribe({
      next: (data) => {
        if (!data || typeof data !== 'object') {
          this.loadError = 'O servidor devolveu uma resposta vazia.';
          return;
        }
        this.constructionDetails = data;
        this.costBreakdownTotals = this.computeBreakdownTotals();
        this.itemsSplit = this.computeItemsSplit();
        this.buildSourceRows();
        this.sourceTotals = this.computeSourceTotals(this.itemsSplit);
        try {
          this.buildCostCategoryChart();
        } catch (e) {
          console.error('Erro ao montar o gráfico de custos', e);
        }
      },
      error: (err) => {
        console.error('Erro ao carregar a obra', err);
        if (err?.status === 404) this.loadError = 'Esta obra não existe ou foi removida.';
        else if (err?.status === 0) this.loadError = 'Sem resposta do servidor. Verifique a ligação.';
        else if (err?.status === 200) this.loadError = 'A resposta do servidor veio incompleta ou inválida.';
        else this.loadError = 'Ocorreu um erro (' + (err?.status ?? 'desconhecido') + '). Tente novamente.';
      },
    });
  }

  private ms(iso: string): number { return new Date(iso).getTime(); }
  private hoje(): number { return Date.now(); }

  back(): void { this.location.back(); }

  exportMaterials(): void {
    this.exportingMaterials = true;

    forkJoin({
      materials: this.constructionService.getMaterialsExport(this.constructionId),
      template: this.http.get(this.materialsTemplateUrl, { responseType: 'arraybuffer' })
    }).subscribe({
      next: ({ materials, template }) => {
        this.generateMaterialsWorkbook(materials, template)
          .catch(() => {
            this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível gerar o ficheiro de materiais.' });
          })
          .finally(() => { this.exportingMaterials = false; });
      },
      error: () => {
        this.exportingMaterials = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível exportar os materiais.' });
      }
    });
  }

  private async generateMaterialsWorkbook(materials: any[], template: ArrayBuffer): Promise<void> {
    if (!materials.length) {
      this.messageService.add({ severity: 'info', summary: 'Sem materiais', detail: 'Não há materiais para exportar nesta obra.' });
      return;
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(template);

    const worksheet = workbook.getWorksheet(this.materialsTemplateSheet);
    if (!worksheet) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'O template de Excel não tem a folha esperada.' });
      return;
    }

    const rows = materials.map(m => ([
      m.date ? new Date(m.date).toLocaleDateString('pt-PT') : '',
      m.supplier,
      m.documentNumber,
      m.description,
      m.quantity,
      m.unit,
      m.netValue,
      m.rubrica,
      m.item ?? ''
    ]));

    this.writeRowsPreservingStyle(worksheet, rows, this.materialsTemplateFirstDataRow);

    const constructionLabel = this.constructionDetails?.constructionNumber || this.constructionId;
    const buffer = await workbook.xlsx.writeBuffer();
    this.downloadBlob(buffer, `materiais_obra_${constructionLabel}.xlsx`);
  }

  private writeRowsPreservingStyle(worksheet: ExcelJS.Worksheet, rows: (string | number)[][], firstDataRow: number): void {
    const templateRow = worksheet.getRow(firstDataRow);
    const templateStyles: (Partial<ExcelJS.Style> | undefined)[] = (rows[0] ?? []).map((_, colIndex) => {
      const style = templateRow.getCell(colIndex + 1).style;
      return style ? JSON.parse(JSON.stringify(style)) : undefined;
    });

    rows.forEach((row, rowIndex) => {
      const excelRow = worksheet.getRow(firstDataRow + rowIndex);
      row.forEach((value, colIndex) => {
        const cell = excelRow.getCell(colIndex + 1);
        const templateStyle = templateStyles[colIndex];
        if (templateStyle) {
          cell.style = JSON.parse(JSON.stringify(templateStyle));
        }
        cell.value = value === '' ? null : value;
      });
      excelRow.commit();
    });
  }

  private downloadBlob(buffer: ExcelJS.Buffer, fileName: string): void {
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  readonly sourceCols: { key: SourceKey; route: string; title: string; icon: string; color: string; soft: string }[] = [
    { key: 'materials',        route: 'materials',        title: 'Materiais',         icon: 'pi pi-box',    color: 'oklch(0.62 0.13 250)', soft: 'oklch(0.92 0.03 250)' },
    { key: 'workLog',          route: 'workLogs',         title: 'Mão-de-obra',       icon: 'pi pi-users',  color: 'oklch(0.55 0.13 155)', soft: 'oklch(0.92 0.04 155)' },
    { key: 'externalServices', route: 'externalServices', title: 'Serviços externos', icon: 'pi pi-wrench', color: 'oklch(0.55 0.15 75)',  soft: 'oklch(0.94 0.04 75)'  },
  ];

  get timeOverrun(): number {
    const d = this.constructionDetails;
    return d && d.totalDays > 0 ? Math.max(0, d.daysElapsed - d.totalDays) : 0;
  }

  get progressFill(): number {
    return Math.min(100, Math.max(0, this.constructionDetails?.timeProgress ?? 0));
  }

  get execOver(): number {
    const d = this.constructionDetails;
    return d ? Math.max(0, d.invoicedNetValue - d.initialBudget) : 0;
  }

  pctFaturado = computed(() => Math.round((this.constructionDetails.invoicedNetValue / this.constructionDetails.initialBudget) * 100));
  pctPago     = computed(() => Math.round((this.constructionDetails.paymentValue     / this.constructionDetails.initialBudget)  * 100));

  kpis = computed(() => [
    { label: 'Orçamento',    icon: 'pi pi-wallet',        value: this.fmtEUR(this.constructionDetails.initialBudget), accent: 'oklch(0.85 0.07 250)', sub: 'valor adjudicado' },
    { label: 'Faturado',     icon: 'pi pi-file',          value: this.fmtEUR(this.constructionDetails.invoicedNetValue),  accent: 'oklch(0.65 0.13 250)', sub: `${this.pctFaturado()}% do orçamentado`,  delta:  12, deltaLabel: 'vs. mês ant.' },
    { label: 'Pago',         icon: 'pi pi-check-circle',  value: this.fmtEUR(this.constructionDetails.paymentValue),      accent: 'oklch(0.5 0.13 155)',  sub: `${this.pctPago()}% do faturado`,    delta:   8, deltaLabel: 'vs. mês ant.' },
    { label: 'Custos reais', icon: 'pi pi-chart-bar',     value: this.fmtEUR(this.constructionDetails.costValueWorks),    accent: 'oklch(0.62 0.18 25)',  sub: 'acumulado',                          delta:  -3, deltaLabel: 'abaixo do plano' },
    { label: 'Lucro',        icon: 'pi pi-euro',          value: this.fmtEUR(this.constructionDetails.profit),       accent: 'oklch(0.55 0.15 75)',  sub: `margem ${((this.constructionDetails.profit / this.constructionDetails.initialBudget) * 100).toFixed(1)}%`, delta: 14, deltaLabel: 'vs. estimado' },
  ]);

  execSegments = computed(() => {
    const pago        = this.constructionDetails.paymentValue;
    const naoPago     = this.constructionDetails.invoicedNetValue - this.constructionDetails.paymentValue;
    const porFaturar  = Math.max(0, this.constructionDetails.initialBudget - this.constructionDetails.invoicedNetValue);
    const max         = Math.max(this.constructionDetails.initialBudget, this.constructionDetails.invoicedNetValue) || 1;
    return [
      { label: 'Pago',              value: pago,       color: 'oklch(0.5 0.13 155)',  pct: (pago       / max) * 100 },
      { label: 'Faturado não pago', value: naoPago,    color: 'oklch(0.65 0.13 250)', pct: (naoPago    / max) * 100 },
      { label: 'Por faturar',       value: porFaturar, color: 'oklch(0.92 0.03 250)', pct: (porFaturar / max) * 100 },
    ];
  });

  paymentsByMonth = computed(() => {
  });

  cashflowData = computed(() => ({
  }));

  cashflowOptions = {
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const, labels: { boxWidth: 10, font: { size: 11 } } } },
    scales: {
      y: { ticks: { callback: (v: any) => (Number(v) / 1000) + 'k', font: { size: 10 } }, grid: { color: '#eef0f3' } },
      x: { ticks: { font: { size: 10 } }, grid: { display: false } },
    },
  };

  fmtEUR(n: number): string {
    const value = n || 0;
    const abs = Math.abs(value).toLocaleString('pt-PT', { maximumFractionDigits: 0 });
    return (value < 0 ? '-' : '') + abs + ' €';
  }

  pctOf(actual: number, budgeted: number): number {
    return budgeted ? Math.round((actual / budgeted) * 100) : 0;
  }

  isOverrun(actual: number, budgeted: number): boolean {
    return actual > budgeted;
  }

  bucket(item: CostsByItemSplit, key: SourceKey): CostBucket {
    return item[key];
  }

  widthPct(value: number, max: number): number {
    if (!max) return value > 0 ? 100 : 0;
    return Math.min((value / max) * 100, 100);
  }

  realWidthPct(item: CostsByItemSplit, key: SourceKey): number {
    const { budgeted, actual } = this.bucket(item, key);
    return this.widthPct(actual, budgeted);
  }

  private computeSourceTotals(items: CostsByItemSplit[]): Record<SourceKey, CostBucket> {
    const keys: SourceKey[] = ['materials', 'workLog', 'externalServices'];
    const totals = {} as Record<SourceKey, CostBucket>;
    for (const key of keys) {
      totals[key] = {
        budgeted: items.reduce((sum, it) => sum + it[key].budgeted, 0),
        actual: items.reduce((sum, it) => sum + it[key].actual, 0),
      };
    }
    return totals;
  }

  totalBudgeted(key: SourceKey): number {
    return this.sourceTotals[key].budgeted;
  }

  totalActual(key: SourceKey): number {
    return this.sourceTotals[key].actual;
  }

  costCategoryData: any;
  costCategoryOptions: any;
  costCategoryPlugins = [ChartDataLabels];

  private compactChart = false;

  @HostListener('window:resize')
  onResize(): void {
    const compact = this.isCompactViewport();
    if (compact !== this.compactChart && this.constructionDetails) this.buildCostCategoryChart();
  }

  private isCompactViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  private buildCostCategoryChart(): void {
    this.compactChart = this.isCompactViewport();
    const compact = this.compactChart;
    const documentStyle = getComputedStyle(document.documentElement);
    const totals = this.costBreakdownTotals;
    const categories = [
      { label: 'Materiais', value: totals.materials },
      { label: 'Mão de Obra', value: totals.labor },
      { label: 'Serviços Externos', value: totals.externalServices },
      { label: 'Custos Indiretos', value: totals.indirect },
    ];
    const total = categories.reduce((sum, c) => sum + c.value, 0);
    const pct = (value: number) => total ? Math.round((value / total) * 1000) / 10 : 0;
    const eur = (value: number) => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(value);

    this.costCategoryData = total === 0 ? null : {
      labels: categories.map(c => c.label),
      datasets: [{
        data: categories.map(c => c.value),
        backgroundColor: ['--primary-700', '--primary-500', '--primary-300', '--primary-100'].map(v => documentStyle.getPropertyValue(v)),
        hoverBackgroundColor: ['--primary-600', '--primary-400', '--primary-200', '--primary-50'].map(v => documentStyle.getPropertyValue(v)),
      }],
    };

    const textColor = documentStyle.getPropertyValue('--text-color');

    this.costCategoryOptions = {
      animation: { duration: 0 },
      maintainAspectRatio: false,
      layout: { padding: compact ? { top: 8, bottom: 8, left: 8, right: 8 } : { top: 40, bottom: 40, left: 130, right: 130 } },
      plugins: {
        datalabels: compact ? {
          color: '#ffffff',
          font: { weight: 600, size: 11 },
          display: (context: any) => pct(context.dataset.data[context.dataIndex]) >= 6,
          formatter: (value: number) => `${pct(value)}%`,
        } : {
          anchor: 'end',
          align: 'end',
          offset: 6,
          color: textColor,
          textAlign: 'center',
          font: { weight: 600, size: 12 },
          display: (context: any) => context.dataset.data[context.dataIndex] > 0,
          formatter: (value: number, context: any) => `${categories[context.dataIndex].label}\n${pct(value)}%`,
        },
        legend: compact
          ? { display: true, position: 'bottom' as const, labels: { boxWidth: 10, font: { size: 11 } } }
          : { display: false },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const category = categories[context.dataIndex];
              return `${category.label}: ${eur(category.value)} (${pct(category.value)}%)`;
            },
          },
        },
      },
    };
  }

  get costBreakdownRows() {
    return this.constructionDetails?.costBreakdownByItem ?? [];
  }

  costBreakdownTotals = { materials: 0, labor: 0, externalServices: 0, indirect: 0, subtotal: 0 };

  private computeBreakdownTotals() {
    return this.costBreakdownRows
      .filter(row => row.level === 0)
      .reduce(
        (acc, row) => ({
          materials: acc.materials + row.materials,
          labor: acc.labor + row.labor,
          externalServices: acc.externalServices + row.externalServices,
          indirect: acc.indirect + row.indirect,
          subtotal: acc.subtotal + row.subtotal,
        }),
        { materials: 0, labor: 0, externalServices: 0, indirect: 0, subtotal: 0 }
      );
  }

  sharePct(row: { subtotal: number }): number {
    const total = this.costBreakdownTotals.subtotal;
    return total > 0 ? Math.min(100, Math.max(0, (row.subtotal / total) * 100)) : 0;
  }

  cell(value: number): string {
    return value ? this.fmtEUR(value) : '–';
  }
}
