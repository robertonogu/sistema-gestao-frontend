import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleButtonModule } from 'primeng/togglebutton';
import { RippleModule } from 'primeng/ripple';
import { MultiSelectModule } from 'primeng/multiselect';
import { DropdownModule } from 'primeng/dropdown';
import { ProgressBarModule } from 'primeng/progressbar';
import { ToastModule } from 'primeng/toast';
import { SliderModule } from 'primeng/slider';
import { RatingModule } from 'primeng/rating';
import { DetailsConstructionComponent } from './details-construction.component';
import { MaterialDetailsComponent } from './material-details/material-details.component';
import { WorkLogDetailsComponent } from './worklog-details/worklog-details.component';
import { ExternalServiceDetailsComponent } from './external-service-details/external-service-details.component';
import { ObraHeaderComponent } from './components/obra-header/obra-header.component';
import { ObraFinancialSummaryComponent } from './components/obra-financial-summary/obra-financial-summary.component';
import { ObraCostChartComponent } from './components/obra-cost-chart/obra-cost-chart.component';
import { ObraCostTableComponent } from './components/obra-cost-table/obra-cost-table.component';
import { ObraSourceCostsComponent } from './components/obra-source-costs/obra-source-costs.component';
import { ObraLoadStateComponent } from './components/obra-load-state/obra-load-state.component';
import { DetailsConstructionRoutingModule } from './details-construction-routing.module';
import { TimelineModule } from 'primeng/timeline';
import { TooltipModule } from 'primeng/tooltip';
import { ChartModule } from 'primeng/chart';
import { CardModule } from "primeng/card";
import { TagModule } from "primeng/tag";
import { TreeSelectModule } from 'primeng/treeselect';
import { SkeletonModule } from 'primeng/skeleton';

@NgModule({
	imports: [
    CommonModule,
    FormsModule,
    TableModule,
    RatingModule,
    ButtonModule,
    SliderModule,
    InputTextModule,
    ToggleButtonModule,
    RippleModule,
    MultiSelectModule,
    TooltipModule,
    TimelineModule,
    DropdownModule,
    ProgressBarModule,
    ChartModule,
    ToastModule,
    DetailsConstructionRoutingModule,
    CardModule,
    TagModule,
    TreeSelectModule,
    SkeletonModule
],
	declarations: [DetailsConstructionComponent, MaterialDetailsComponent, WorkLogDetailsComponent, ExternalServiceDetailsComponent, ObraHeaderComponent, ObraFinancialSummaryComponent, ObraCostChartComponent, ObraCostTableComponent, ObraSourceCostsComponent, ObraLoadStateComponent]
})
export class DetailsConstructionModule { }
