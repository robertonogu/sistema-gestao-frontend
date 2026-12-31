import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService, TreeNode } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TreeSelectModule } from 'primeng/treeselect';
import { WorkType } from 'src/app/demo/api/workType';
import { WorkTypeService } from 'src/app/demo/service/people/workType.service';

const ROOT_KEY = 'root';

interface ViewNode {
  type: WorkType;
  children: ViewNode[];
}
const LEVEL_NAMES = ['Item', 'Subitem', 'Tarefa'];
const COMMON_UNITS = ['m²', 'm³', 'm', 'un', 'kg', 'h'];

@Component({
  selector: 'app-work-types',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, ConfirmDialogModule, DialogModule, InputTextModule, TagModule, ToastModule, TreeSelectModule],
  providers: [ConfirmationService, MessageService],
  templateUrl: './work-types.component.html'
})
export class WorkTypesComponent implements OnInit {

  loading = true;
  saving = false;
  types: WorkType[] = [];
  view: ViewNode[] = [];
  search = '';
  private expandedKeys = new Set<number>();

  dialog = false;
  submitted = false;
  editing: WorkType | null = null;
  name = '';
  parentOptions: TreeNode[] = [];
  parentNode: TreeNode | null = null;
  unit = '';
  unitSuggestions: string[] = COMMON_UNITS;

  constructor(private service: WorkTypeService, private confirmationService: ConfirmationService, private messageService: MessageService) { }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.getAll().subscribe({
      next: (types) => {
        this.types = types;
        this.unitSuggestions = [...new Set([...COMMON_UNITS, ...types.map(type => type.unit).filter((unit): unit is string => !!unit)])];
        this.rebuildView();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível carregar os tipos de trabalho.' });
      }
    });
  }

  levelName(level: number): string {
    return LEVEL_NAMES[Math.min(level, 3) - 1];
  }

  childLabel(level: number): string {
    return level === 1 ? 'Novo subitem' : 'Nova tarefa';
  }

  private height(id: number): number {
    const children = this.types.filter(type => type.parentId === id);
    return 1 + (children.length ? Math.max(...children.map(child => this.height(child.workTypeId))) : 0);
  }

  get resultingLevel(): number {
    const level = this.parentNode?.key && this.parentNode.key !== ROOT_KEY ? (this.parentNode.data as WorkType).level : 0;
    return level + 1;
  }

  private buildTree(types: WorkType[], excluded: Set<number> | null, parentId: number | null, forParent = false, movingHeight = 1): TreeNode[] {
    const compare = (a: WorkType, b: WorkType) => a.name.localeCompare(b.name, 'pt', { numeric: true, sensitivity: 'base' });
    return types
      .filter(type => type.parentId === parentId && !excluded?.has(type.workTypeId) && !(forParent && type.level >= 3))
      .sort(compare)
      .map(type => ({
        key: String(type.workTypeId),
        label: type.name,
        data: type,
        expanded: forParent || this.expandedKeys.has(type.workTypeId),
        selectable: !forParent || type.level + movingHeight <= 3,
        children: this.buildTree(types, excluded, type.workTypeId, forParent, movingHeight)
      }));
  }

  private compare = (a: WorkType, b: WorkType) => a.name.localeCompare(b.name, 'pt', { numeric: true, sensitivity: 'base' });

  rebuildView(): void {
    const term = this.search.trim().toLowerCase();
    const build = (parentId: number | null, ancestorMatches: boolean): ViewNode[] => this.types
      .filter(type => type.parentId === parentId)
      .sort(this.compare)
      .map(type => {
        const matches = !term || type.name.toLowerCase().includes(term) || (type.unit ?? '').toLowerCase().includes(term);
        const children = build(type.workTypeId, ancestorMatches || matches);
        return { node: { type, children } as ViewNode, keep: ancestorMatches || matches || children.length > 0 };
      })
      .filter(entry => entry.keep)
      .map(entry => entry.node);
    this.view = build(null, false);
  }

  isOpen(id: number): boolean {
    return !!this.search.trim() || this.expandedKeys.has(id);
  }

  toggle(id: number): void {
    if (!this.expandedKeys.delete(id)) this.expandedKeys.add(id);
  }

  count(node: ViewNode, level: number): number {
    let total = 0;
    const walk = (current: ViewNode) => current.children.forEach(child => {
      if (child.type.level === level) total++;
      walk(child);
    });
    walk(node);
    return total;
  }

  get totals(): { items: number, subitems: number, tasks: number } {
    return {
      items: this.types.filter(type => type.level === 1).length,
      subitems: this.types.filter(type => type.level === 2).length,
      tasks: this.types.filter(type => type.level === 3).length
    };
  }

  expandAll(): void {
    this.types.forEach(type => this.expandedKeys.add(type.workTypeId));
  }

  collapseAll(): void {
    this.expandedKeys.clear();
  }

  private descendantsOf(id: number): Set<number> {
    const result = new Set<number>([id]);
    let added = true;
    while (added) {
      added = false;
      for (const type of this.types) {
        if (type.parentId != null && result.has(type.parentId) && !result.has(type.workTypeId)) {
          result.add(type.workTypeId);
          added = true;
        }
      }
    }
    return result;
  }

  private openDialog(editing: WorkType | null, parentId: number | null): void {
    this.editing = editing;
    this.name = editing?.name ?? '';
    this.unit = editing?.unit ?? '';
    this.submitted = false;
    const excluded = editing ? this.descendantsOf(editing.workTypeId) : null;
    const options = this.buildTree(this.types, excluded, null, true, editing ? this.height(editing.workTypeId) : 1);
    this.parentOptions = [{ key: ROOT_KEY, label: 'Nenhum, é um item', data: null, selectable: true }, ...options];
    this.parentNode = parentId == null ? this.parentOptions[0] : this.findNode(this.parentOptions, String(parentId)) ?? this.parentOptions[0];
    this.dialog = true;
  }

  private findNode(nodes: TreeNode[], key: string): TreeNode | null {
    for (const node of nodes) {
      if (node.key === key) return node;
      const found = node.children ? this.findNode(node.children, key) : null;
      if (found) return found;
    }
    return null;
  }

  openNew(parent: WorkType | null = null): void {
    if (parent) this.expandedKeys.add(parent.workTypeId);
    this.openDialog(null, parent?.workTypeId ?? null);
  }

  openEdit(type: WorkType): void {
    this.openDialog(type, type.parentId);
  }

  dialogTitle(): string {
    const level = this.resultingLevel;
    if (this.editing) return `Editar ${this.levelName(level).toLowerCase()}`;
    return level === 1 ? 'Novo item' : level === 2 ? 'Novo subitem' : 'Nova tarefa';
  }

  save(): void {
    this.submitted = true;
    if (!this.name.trim()) return;
    if (this.resultingLevel === 3 && !this.unit.trim()) return;
    const parentId = this.parentNode?.key && this.parentNode.key !== ROOT_KEY ? Number(this.parentNode.key) : null;
    const call = this.editing
      ? this.service.update(this.editing.workTypeId, { name: this.name, parentId, unit: this.unit, active: this.editing.active })
      : this.service.create({ name: this.name, parentId, unit: this.unit });
    this.saving = true;
    call.subscribe({
      next: (saved) => {
        this.saving = false;
        this.dialog = false;
        if (saved.parentId != null) this.expandedKeys.add(saved.parentId);
        this.messageService.add({ severity: 'success', summary: this.editing ? 'Guardado' : 'Criado', detail: saved.name });
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível guardar.' });
      }
    });
  }

  toggleActive(type: WorkType): void {
    this.service.update(type.workTypeId, { name: type.name, parentId: type.parentId, unit: type.unit, active: !type.active }).subscribe({
      next: () => this.load(),
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível alterar.' })
    });
  }

  remove(type: WorkType): void {
    this.confirmationService.confirm({
      header: `Eliminar ${this.levelName(type.level).toLowerCase()}`,
      message: `Eliminar "${type.name}"? Se quiser apenas deixar de o oferecer, desative-o.`,
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.service.delete(type.workTypeId).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Eliminado', detail: type.name });
          this.load();
        },
        error: (err) => this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível eliminar.' })
      })
    });
  }
}
