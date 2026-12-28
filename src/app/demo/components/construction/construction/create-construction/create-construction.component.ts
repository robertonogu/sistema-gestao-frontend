import { Location } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, NgZone, ViewChild } from '@angular/core';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { FormArray, FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { MenuItem, MessageService } from 'primeng/api';
import { FileUpload } from 'primeng/fileupload';
import { ConstructionNames } from 'src/app/demo/api/constructionNames';
import { ItemName } from 'src/app/demo/api/itemName';
import { Unit } from 'src/app/demo/data/enum/unit';
import { Construction } from 'src/app/demo/data/model/construction.model';
import { Location as PlaceLocation } from 'src/app/demo/api/location';
import { BudgetItem } from 'src/app/demo/data/model/budgetItem.model';
import { ClientCreation } from 'src/app/demo/data/model/clientCreation.model';
import { VehicleCostCreation } from 'src/app/demo/data/model/vehicleCostCreation';
import { PlaceSelection } from 'src/app/demo/directives/google-place-autocomplete.directive';
import { ClientService } from 'src/app/demo/service/company/clientService';
import { ConstructionService } from 'src/app/demo/service/construction/constructionService';
import { VehicleCostService } from 'src/app/demo/service/construction/vehicleCostService';
import { VehicleService } from 'src/app/demo/service/inventory/vehicle.service';

@Component({
  templateUrl: './create-construction.component.html',
  providers: [MessageService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`:host {
  --bg: #fff;
  --surface-2: #fafbfc;
  --border: #e6e8ec;
  --text: #1a1d23;
  --text-2: #555a63;
  --text-3: #8a8f99;
  --accent: oklch(0.62 0.13 250);
  --accent-soft: oklch(0.96 0.025 250);
  --accent-border: oklch(0.85 0.07 250);
  --danger: oklch(0.62 0.18 25);
  --radius: 10px;
  --radius-sm: 6px;
  --font-mono: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
}

.orcamento {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg);
  font-size: 14px;
}

.orc-head, .orc-row {
  display: grid;
  grid-template-columns: 20px 32px 1fr 125px 125px 132px 125px 120px 60px 44px;
  align-items: center;
}

.orc-head {
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  font-size: 11px;
  font-weight: 500;
  color: var(--text-3);
  text-transform: uppercase;
  letter-spacing: 0.05em;

  > div { padding: 10px 12px; }
}

.orc-row {
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  transition: background 0.1s;

  &:hover { background: var(--surface-2); }

  &.parent {
    background: var(--accent-soft);
    &:hover { background: oklch(0.94 0.03 250); }
    .parent-input { font-weight: 600; }
  }

  &.sub-sub {
    background: #f8f9fb;
    &:hover { background: #f2f4f7; }
  }

  &.add-row { background: var(--surface-2); border-bottom: 1px solid var(--border); }

  > div { padding: 8px 12px; }
}

.col-num { text-align: right; font-family: var(--font-mono); }
.col-num.muted { color: var(--text-3); }
.col-num.strong { font-weight: 600; }
.col-num.small { font-size: 11px; }
.col-actions { display: flex; gap: 4px; justify-content: center; }

.col-grip { padding-left: 6px !important; padding-right: 0 !important; display: flex; align-items: center; }
.grip {
  display: flex; align-items: center; justify-content: center;
  width: 16px; height: 24px;
  color: var(--text-3);
  cursor: grab;
  border-radius: 4px;
  svg { fill: currentColor; }
  &:hover { color: var(--text); background: rgba(0,0,0,0.05); }
  &:active { cursor: grabbing; }
}

.drag-block.cdk-drag-preview {
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  background: var(--bg);
  opacity: 0.95;
}
.drag-block.cdk-drag-placeholder { opacity: 0.3; }
.drag-block.cdk-drag-animating,
.cdk-drop-list-dragging .drag-block:not(.cdk-drag-placeholder) {
  transition: transform 200ms cubic-bezier(0, 0, 0.2, 1);
}
.col-extra { display: flex; justify-content: center; }

.col-desc.indent { padding-left: 32px; position: relative; }
.col-desc.indent::before {
  content: '';
  position: absolute;
  left: 16px; top: 50%;
  width: 12px; height: 1px;
  background: var(--border);
}

.col-desc.indent-2 { padding-left: 64px; position: relative; }
.col-desc.indent-2::before {
  content: '';
  position: absolute;
  left: 48px; top: 50%;
  width: 12px; height: 1px;
  background: var(--border);
}

.toggle {
  width: 22px; height: 22px;
  border: none; background: transparent;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-3); cursor: pointer;
  border-radius: 4px;
  transition: transform 0.15s, background 0.15s;
  &:hover { background: rgba(0,0,0,0.05); color: var(--text); }
  &.expanded { transform: rotate(90deg); }
}

:host ::ng-deep .orc-row {
  input.p-inputtext,
  .p-inputnumber input,
  .p-dropdown {
    border: 1px solid transparent !important;
    background: transparent !important;
    box-shadow: none !important;
    width: 100% !important;
    transition: border-color 0.15s, background 0.15s;
  }
  input.p-inputtext { padding: 6px 8px !important; }

  input.p-inputtext:hover,
  .p-inputnumber input:hover,
  .p-dropdown:hover {
    border-color: var(--border) !important;
    background: var(--bg) !important;
  }
  input.p-inputtext:focus,
  .p-inputnumber input:focus,
  .p-dropdown.p-focus {
    border-color: var(--accent) !important;
    background: var(--bg) !important;
    box-shadow: 0 0 0 3px var(--accent-soft) !important;
  }

  .cell-num input { text-align: right; font-family: var(--font-mono); }
  .p-dropdown { min-height: 32px; }
}

.orc-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--surface-2);
  border-top: 1px solid var(--border);
  gap: 12px;
}

.totals {
  display: flex; align-items: center; gap: 28px;
  font-family: var(--font-mono);

  .t-label {
    font-size: 11px; color: var(--text-3);
    text-transform: uppercase; letter-spacing: 0.05em;
  }
  .t-value { font-size: 13px; font-weight: 500; }
  .t-total { font-size: 16px; font-weight: 700; }
}

.btn-dashed {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 500;
  color: var(--accent);
  background: transparent;
  border: 1px dashed var(--accent-border);
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: inherit;
  &:hover { background: var(--accent-soft); }
  i { font-size: 11px; }
}
.orcamento {
  border-radius: 12px;
  overflow-x: auto;
  overflow-y: hidden;
  background: var(--surface-card, #fff);
}
.orcamento > * { min-width: 980px; }
.orc-head, .orc-row {
  grid-template-columns: 24px 32px minmax(220px, 1fr) 118px 118px 118px 118px 118px 56px 44px;
}
.orc-head {
  background: var(--surface-ground, #f7f8fa);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  > div { padding: 10px 10px; }
  .col-num { text-align: right; padding-right: 14px; }
  .col-extra { text-align: center; display: block; }
}
.orc-row {
  background: var(--surface-card, #fff);
  > div { padding: 6px 10px; }
  &:hover { background: var(--surface-ground, #f7f8fa); }
  &.parent {
    background: var(--surface-card, #fff);
    box-shadow: inset 3px 0 0 var(--accent);
    border-top: 1px solid var(--border);
    .parent-input { font-weight: 600; }
    &:hover { background: var(--accent-soft); }
  }
  &.sub { background: var(--surface-card, #fff); }
  &.sub-sub { background: var(--surface-ground, #f7f8fa); &:hover { background: #eef0f4; } }
  &.add-row { background: transparent; border-bottom: 1px solid var(--border); &:hover { background: transparent; } }
}
.col-num {
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  padding-right: 14px !important;
  &.strong { font-weight: 700; color: var(--text); }
}
.col-num .muted {
  display: block;
  padding: 6px 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}
:host ::ng-deep .orc-row {
  input.p-inputtext,
  .p-inputnumber input {
    border: 1px solid var(--border) !important;
    background: var(--surface-card, #fff) !important;
    border-radius: 8px !important;
  }
  input.p-inputtext:hover,
  .p-inputnumber input:hover { border-color: var(--accent-border) !important; }
  .cell-num input { font-family: inherit; font-variant-numeric: tabular-nums; }
  .p-inputnumber { width: 100%; }
}
.col-actions .p-button, .col-actions ::ng-deep .p-button { opacity: 0.45; transition: opacity .15s; }
.orc-row:hover .col-actions .p-button, .orc-row:hover .col-actions ::ng-deep .p-button { opacity: 1; }
.orc-foot {
  background: var(--surface-ground, #f7f8fa);
  padding: 14px 18px;
}
.totals .t-label { margin-right: 10px; }
.totals .t-block { display: flex; align-items: baseline; }
.totals .t-total { font-size: 20px; font-weight: 700; font-family: inherit; font-variant-numeric: tabular-nums; }
.btn-dashed { border-radius: 8px; padding: 7px 14px; }

.orcamento, .orcamento button, .orcamento input { font-family: 'Instrument Sans Variable', var(--font-family), sans-serif; }
.orcamento { font-size: 14px; }
.orc-row { border-bottom: 1px solid #eef0f3; }
:host ::ng-deep .orc-row {
  input.p-inputtext,
  .p-inputnumber input {
    border: 1px solid transparent !important;
    background: #f3f5f8 !important;
    border-radius: 8px !important;
    box-shadow: none !important;
  }
  input.p-inputtext:hover,
  .p-inputnumber input:hover { background: #eaedf2 !important; border-color: transparent !important; }
  input.p-inputtext:focus,
  .p-inputnumber input:focus {
    background: #fff !important;
    border-color: transparent !important;
    box-shadow: 0 0 0 2px var(--accent) !important;
  }
  input::placeholder { color: #9aa0ab; }
}
.orc-row.parent { background: #fafbfd; }
.orc-row.parent .parent-input { font-weight: 600; }
.orc-head { border-bottom: 1px solid #eef0f3; background: #fff; }
.orc-foot { background: #fff; border-top: 1px solid #eef0f3; }
.btn-dashed {
  border: none;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 13px;
  font-weight: 600;
  padding: 8px 14px;
  border-radius: 8px;
  transition: background .15s, color .15s;
  &:hover { background: var(--accent); color: #fff; }
  i { font-size: 12px; }
}
.add-row .btn-dashed { background: transparent; font-weight: 500; padding: 6px 10px; &:hover { background: var(--accent-soft); color: var(--accent); } }
.totals .t-label { font-size: 12px; font-weight: 600; }

:host ::ng-deep .orc-row {
  input.p-inputtext,
  .p-inputnumber input {
    background: transparent !important;
    border: 1px solid transparent !important;
    box-shadow: none !important;
  }
  input.p-inputtext:hover,
  .p-inputnumber input:hover {
    background: transparent !important;
    border-color: transparent !important;
  }
  input.p-inputtext:focus,
  .p-inputnumber input:focus {
    background: transparent !important;
    border-color: transparent !important;
    box-shadow: inset 0 -2px 0 var(--accent) !important;
    border-radius: 0 !important;
  }
}
.btn-dashed,
.add-row .btn-dashed {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 34px;
  padding: 0 14px;
  border: none;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: background .15s, color .15s;
  &:hover { background: var(--accent); color: #fff; }
  i {
    font-size: 11px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 11px;
    height: 11px;
  }
}
`]
})
export class CreateConstructionComponent {
  [x: string]: any;

  @ViewChild('fileUpload') fileUpload?: FileUpload;

  clientNames!: ItemName[];

  dynamicForm!: FormGroup;

  name!: string;
  locations: PlaceLocation[] = [{ name: '', address: '', placeId: '' }];
  selectedClient!: number;
  adjudicationDate!: Date;
  initialDate!: Date;
  estimatedDays!: number;

  construction!: Construction;

  selectedImageFile?: File;

  quickAddClientDialogVisible: boolean = false;
  quickAddClientSubmitted: boolean = false;
  quickAddClientName: string | null = null;
  quickAddClientNif: number | null = null;

  units: Record<string, string> = {
    un: 'un',
    m: 'm',
    m2: 'm²',
    m3: 'm³',
    kg: 'kg',
    h: 'h',
    vg: 'vg',
    tn: 'tn',
  };

  constructor(
    private constructionService: ConstructionService,
    private clientService: ClientService,
    private _location: Location,
    private messageService: MessageService,
    private vehicleCostService: VehicleCostService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.clientService.getClientNames().subscribe((clientNames) => {
      this.clientNames = clientNames;
    });

    this.dynamicForm = this.fb.group({
      inputs: this.fb.array([this.buildInput()]),
    });
  }

  back() {
    this._location.back();
  }


  onImageSelect(event: any): void {
    this.selectedImageFile = event.files?.[0];
  }

  openQuickAddClient(): void {
    this.quickAddClientSubmitted = false;
    this.quickAddClientName = null;
    this.quickAddClientNif = null;
    this.quickAddClientDialogVisible = true;
  }

  closeQuickAddClient(): void {
    this.quickAddClientDialogVisible = false;
  }

  saveQuickAddClient(): void {
    this.quickAddClientSubmitted = true;
    if (!this.quickAddClientName?.trim()) return;

    const name = this.quickAddClientName;
    const nif = this.quickAddClientNif as number;

    this.clientService.createClient({ name, nif } as ClientCreation).subscribe(client => {
      this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Cliente criado com sucesso.' });
      this.quickAddClientDialogVisible = false;
      this.clientService.getClientNames().subscribe(clientNames => {
        this.clientNames = clientNames;
        this.selectedClient = client.originId;
        this.cdr.markForCheck();
      });
    });
  }

  asFormGroup(c: any): FormGroup { return c as FormGroup; }

  get inputs(): FormArray { return this.dynamicForm.get('inputs') as FormArray; }

  getSubInputs(rowIndex: number): FormArray {
    return this.inputs.at(rowIndex).get('subInputs') as FormArray;
  }

  getSubSubInputs(rowIndex: number, subIndex: number): FormArray {
    return this.getSubInputs(rowIndex).at(subIndex).get('subSubInputs') as FormArray;
  }

  private buildInput(): FormGroup {
    return this.fb.group({
      name: ['', Validators.required],
      laborCost: [0],
      materialCost: [0],
      externalServiceCost: [0],
      indirectCost: [0],
      isExtra: [false],
      expanded: [true],
      subInputs: this.fb.array([] as FormGroup[]),
    });
  }

  private buildSubInput(): FormGroup {
    return this.fb.group({
      subName: ['', Validators.required],
      subLaborCost: [0],
      subMaterialCost: [0],
      subExternalServiceCost: [0],
      subIndirectCost: [0],
      isExtra: [false],
      expanded: [false],
      subSubInputs: this.fb.array([] as FormGroup[]),
    });
  }

  private buildSubSubInput(): FormGroup {
    return this.fb.group({
      subSubName: ['', Validators.required],
      subSubLaborCost: [0],
      subSubMaterialCost: [0],
      subSubExternalServiceCost: [0],
      subSubIndirectCost: [0],
      isExtra: [false],
    });
  }

  addInput(): void {
    this.inputs.push(this.buildInput());
    this.cdr.markForCheck();
  }

  private readonly capituloCostFields = ['laborCost', 'materialCost', 'externalServiceCost', 'indirectCost'];
  private readonly subItemCostFields = ['subLaborCost', 'subMaterialCost', 'subExternalServiceCost', 'subIndirectCost'];

  private setCapituloCostLock(rowIndex: number, locked: boolean): void {
    const grp = this.inputs.at(rowIndex) as FormGroup;
    this.capituloCostFields.forEach(f => locked ? grp.get(f)?.disable() : grp.get(f)?.enable());
  }

  private setSubItemCostLock(rowIndex: number, subIndex: number, locked: boolean): void {
    const grp = this.getSubInputs(rowIndex).at(subIndex) as FormGroup;
    this.subItemCostFields.forEach(f => locked ? grp.get(f)?.disable() : grp.get(f)?.enable());
  }

  addSubInput(rowIndex: number): void {
    const subGrp = this.buildSubInput();
    this.getSubInputs(rowIndex).push(subGrp);
    this.inputs.at(rowIndex).patchValue({ expanded: true });
    this.setCapituloCostLock(rowIndex, true);
    if (this.inputs.at(rowIndex).get('isExtra')?.value) {
      subGrp.get('isExtra')?.setValue(true);
      subGrp.get('isExtra')?.disable();
    }
    this.cdr.markForCheck();
  }

  addSubSubInput(rowIndex: number, subIndex: number): void {
    const subSubGrp = this.buildSubSubInput();
    this.getSubSubInputs(rowIndex, subIndex).push(subSubGrp);
    this.getSubInputs(rowIndex).at(subIndex).patchValue({ expanded: true });
    this.setSubItemCostLock(rowIndex, subIndex, true);
    const inherited = this.inputs.at(rowIndex).get('isExtra')?.value || this.getSubInputs(rowIndex).at(subIndex).get('isExtra')?.value;
    if (inherited) {
      subSubGrp.get('isExtra')?.setValue(true);
      subSubGrp.get('isExtra')?.disable();
    }
    this.cdr.markForCheck();
  }

  private setSubSubExtra(rowIndex: number, subIndex: number, value: boolean): void {
    this.getSubSubInputs(rowIndex, subIndex).controls.forEach(subSubGrp => {
      const ctrl = (subSubGrp as FormGroup).get('isExtra');
      ctrl?.setValue(value);
      value ? ctrl?.disable() : ctrl?.enable();
    });
  }

  onParentExtraChange(rowIndex: number): void {
    const isExtra = !!this.inputs.at(rowIndex).get('isExtra')?.value;
    this.getSubInputs(rowIndex).controls.forEach((subGrp, subIndex) => {
      const ctrl = (subGrp as FormGroup).get('isExtra');
      ctrl?.setValue(isExtra);
      isExtra ? ctrl?.disable() : ctrl?.enable();
      this.setSubSubExtra(rowIndex, subIndex, isExtra);
    });
    this.cdr.markForCheck();
  }

  onSubExtraChange(rowIndex: number, subIndex: number): void {
    const isExtra = !!this.getSubInputs(rowIndex).at(subIndex).get('isExtra')?.value;
    this.setSubSubExtra(rowIndex, subIndex, isExtra);
    this.cdr.markForCheck();
  }

  removeInput(rowIndex: number): void {
    this.inputs.removeAt(rowIndex);
    this.cdr.markForCheck();
  }

  removeSubInput(rowIndex: number, subIndex: number): void {
    this.getSubInputs(rowIndex).removeAt(subIndex);
    if (this.getSubInputs(rowIndex).length === 0) {
      this.setCapituloCostLock(rowIndex, false);
    }
    this.cdr.markForCheck();
  }

  removeSubSubInput(rowIndex: number, subIndex: number, subSubIndex: number): void {
    this.getSubSubInputs(rowIndex, subIndex).removeAt(subSubIndex);
    if (this.getSubSubInputs(rowIndex, subIndex).length === 0) {
      this.setSubItemCostLock(rowIndex, subIndex, false);
    }
    this.cdr.markForCheck();
  }

  private moveControl(arr: FormArray, from: number, to: number): void {
    if (from === to) return;
    const ctrl = arr.at(from);
    arr.removeAt(from);
    arr.insert(to, ctrl);
    this.cdr.markForCheck();
  }

  dropInput(event: CdkDragDrop<unknown>): void {
    this.moveControl(this.inputs, event.previousIndex, event.currentIndex);
  }

  dropSubInput(rowIndex: number, event: CdkDragDrop<unknown>): void {
    this.moveControl(this.getSubInputs(rowIndex), event.previousIndex, event.currentIndex);
  }

  dropSubSubInput(rowIndex: number, subIndex: number, event: CdkDragDrop<unknown>): void {
    this.moveControl(this.getSubSubInputs(rowIndex, subIndex), event.previousIndex, event.currentIndex);
  }

  toggleExpanded(rowIndex: number): void {
    const grp = this.inputs.at(rowIndex);
    grp.patchValue({ expanded: !grp.value.expanded });
    this.cdr.markForCheck();
  }

  toggleSubExpanded(rowIndex: number, subIndex: number): void {
    const grp = this.getSubInputs(rowIndex).at(subIndex);
    grp.patchValue({ expanded: !grp.value.expanded });
    this.cdr.markForCheck();
  }

  private subItemCategoryTotal(rowIndex: number, subIndex: number, subField: string, subSubField: string): number {
    const subSubs = this.getSubSubInputs(rowIndex, subIndex);
    if (subSubs.length === 0) {
      return Number(this.getSubInputs(rowIndex).at(subIndex).value[subField]) || 0;
    }
    return subSubs.controls.reduce((sum, c) => sum + (Number(c.value[subSubField]) || 0), 0);
  }

  private capituloCategory(rowIndex: number, field: string, subField: string, subSubField: string): number {
    const subs = this.getSubInputs(rowIndex);
    if (subs.length === 0) {
      return Number(this.inputs.at(rowIndex).value[field]) || 0;
    }
    return subs.controls.reduce((sum, _, subIndex) =>
      sum + this.subItemCategoryTotal(rowIndex, subIndex, subField, subSubField), 0);
  }

  subItemLaborCost(ri: number, si: number) { return this.subItemCategoryTotal(ri, si, 'subLaborCost', 'subSubLaborCost'); }
  subItemMaterialCost(ri: number, si: number) { return this.subItemCategoryTotal(ri, si, 'subMaterialCost', 'subSubMaterialCost'); }
  subItemExternalServiceCost(ri: number, si: number) { return this.subItemCategoryTotal(ri, si, 'subExternalServiceCost', 'subSubExternalServiceCost'); }
  subItemIndirectCost(ri: number, si: number) { return this.subItemCategoryTotal(ri, si, 'subIndirectCost', 'subSubIndirectCost'); }

  capituloLaborCost(i: number) { return this.capituloCategory(i, 'laborCost', 'subLaborCost', 'subSubLaborCost'); }
  capituloMaterialCost(i: number) { return this.capituloCategory(i, 'materialCost', 'subMaterialCost', 'subSubMaterialCost'); }
  capituloExternalServiceCost(i: number) { return this.capituloCategory(i, 'externalServiceCost', 'subExternalServiceCost', 'subSubExternalServiceCost'); }
  capituloIndirectCost(i: number) { return this.capituloCategory(i, 'indirectCost', 'subIndirectCost', 'subSubIndirectCost'); }

  subItemTotal(rowIndex: number, subIndex: number): number {
    return this.subItemLaborCost(rowIndex, subIndex)
      + this.subItemMaterialCost(rowIndex, subIndex)
      + this.subItemExternalServiceCost(rowIndex, subIndex)
      + this.subItemIndirectCost(rowIndex, subIndex);
  }

  capituloTotal(rowIndex: number): number {
    return this.capituloLaborCost(rowIndex)
      + this.capituloMaterialCost(rowIndex)
      + this.capituloExternalServiceCost(rowIndex)
      + this.capituloIndirectCost(rowIndex);
  }

  get total(): number {
    return this.inputs.controls.reduce((s, _, i) => s + this.capituloTotal(i), 0);
  }

  fmtEUR(n: number): string {
    return (n || 0).toLocaleString('pt-PT', {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }) + ' €';
  }

  newConstruction() {
    const budgetItems: BudgetItem[] = this.inputs.controls.map((input, rowIndex) => {
      const raw = (input as FormGroup).getRawValue();
      const subItems: BudgetItem[] = (input.get('subInputs') as FormArray).controls.map((subInput, subIndex) => {
        const subSubItems: BudgetItem[] = this.getSubSubInputs(rowIndex, subIndex).controls.map(subSubInput => ({
          name: subSubInput.value.subSubName,
          laborCost: subSubInput.value.subSubLaborCost,
          materialCost: subSubInput.value.subSubMaterialCost,
          externalServiceCost: subSubInput.value.subSubExternalServiceCost,
          indirectCost: subSubInput.value.subSubIndirectCost,
          isExtra: !!subSubInput.get('isExtra')?.value,
        }));
        return {
          name: subInput.value.subName,
          laborCost: this.subItemLaborCost(rowIndex, subIndex),
          materialCost: this.subItemMaterialCost(rowIndex, subIndex),
          externalServiceCost: this.subItemExternalServiceCost(rowIndex, subIndex),
          indirectCost: this.subItemIndirectCost(rowIndex, subIndex),
          isExtra: !!subInput.get('isExtra')?.value,
          children: subSubItems,
        };
      });
      return {
        name: raw.name,
        laborCost: this.capituloLaborCost(rowIndex),
        materialCost: this.capituloMaterialCost(rowIndex),
        externalServiceCost: this.capituloExternalServiceCost(rowIndex),
        indirectCost: this.capituloIndirectCost(rowIndex),
        isExtra: raw.isExtra,
        children: subItems
      };
    });

    console.log('raw form value (inputs):', this.dynamicForm.getRawValue());
    console.log('budgetItems built for submission:', JSON.parse(JSON.stringify(budgetItems)));

    this.construction = {
      name: this.name,
      locations: this.locations,
      clientId: this.selectedClient,
      adjudicationDate: this.adjudicationDate,
      initialDate: this.initialDate,
      estimatedDays: this.estimatedDays,
      budgetItems: budgetItems
    } as Construction;

    console.log('full construction payload sent to backend:', JSON.parse(JSON.stringify(this.construction)));

    this.constructionService.createConstruction(this.construction, this.selectedImageFile).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Construção adicionada com sucesso.' });
        this.resetForm();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Existem campos por preencher.' });
      }
    });
  }

  private resetForm(): void {
    this.name = undefined as any;
    this.locations = [{ name: '', address: '', placeId: '' }];
    this.selectedClient = undefined as any;
    this.adjudicationDate = undefined as any;
    this.initialDate = undefined as any;
    this.estimatedDays = undefined as any;
    this.selectedImageFile = undefined;
    this.fileUpload?.clear();

    this.inputs.clear();
    this.inputs.push(this.buildInput());
    this.cdr.markForCheck();
  }

}
