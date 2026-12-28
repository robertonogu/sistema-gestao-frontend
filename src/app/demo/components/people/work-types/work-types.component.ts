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
import { TooltipModule } from 'primeng/tooltip';
import { TreeModule } from 'primeng/tree';
import { TreeSelectModule } from 'primeng/treeselect';
import { WorkType } from 'src/app/demo/api/workType';
import { WorkTypeService } from 'src/app/demo/service/people/workType.service';

const ROOT_KEY = 'root';

@Component({
  selector: 'app-work-types',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, ConfirmDialogModule, DialogModule, InputTextModule, TagModule, ToastModule, TooltipModule, TreeModule, TreeSelectModule],
  providers: [ConfirmationService, MessageService],
  templateUrl: './work-types.component.html'
})
export class WorkTypesComponent implements OnInit {

  loading = true;
  saving = false;
  types: WorkType[] = [];
  tree: TreeNode[] = [];
  private expandedKeys = new Set<number>();

  dialog = false;
  submitted = false;
  editing: WorkType | null = null;
  name = '';
  parentOptions: TreeNode[] = [];
  parentNode: TreeNode | null = null;

  constructor(private service: WorkTypeService, private confirmationService: ConfirmationService, private messageService: MessageService) { }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.getAll().subscribe({
      next: (types) => {
        this.types = types;
        this.tree = this.buildTree(types, null, null);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível carregar os tipos de trabalho.' });
      }
    });
  }

  private buildTree(types: WorkType[], excluded: Set<number> | null, parentId: number | null): TreeNode[] {
    const compare = (a: WorkType, b: WorkType) => a.name.localeCompare(b.name, 'pt', { numeric: true, sensitivity: 'base' });
    return types
      .filter(type => type.parentId === parentId && !excluded?.has(type.workTypeId))
      .sort(compare)
      .map(type => ({
        key: String(type.workTypeId),
        label: type.name,
        data: type,
        expanded: this.expandedKeys.has(type.workTypeId),
        children: this.buildTree(types, excluded, type.workTypeId)
      }));
  }

  childCount(node: TreeNode): number {
    return node.children?.length ?? 0;
  }

  onExpand(node: TreeNode): void {
    this.expandedKeys.add((node.data as WorkType).workTypeId);
  }

  onCollapse(node: TreeNode): void {
    this.expandedKeys.delete((node.data as WorkType).workTypeId);
  }

  expandAll(): void {
    this.types.forEach(type => this.expandedKeys.add(type.workTypeId));
    this.tree = this.buildTree(this.types, null, null);
  }

  collapseAll(): void {
    this.expandedKeys.clear();
    this.tree = this.buildTree(this.types, null, null);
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
    this.submitted = false;
    const excluded = editing ? this.descendantsOf(editing.workTypeId) : null;
    const options = this.buildTree(this.types, excluded, null);
    this.parentOptions = [{ key: ROOT_KEY, label: 'Nível principal (sem item pai)', data: null, selectable: true }, ...options];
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
    if (this.editing) return 'Editar tipo de trabalho';
    return this.parentNode?.key && this.parentNode.key !== ROOT_KEY ? 'Novo subitem' : 'Novo tipo de trabalho';
  }

  save(): void {
    this.submitted = true;
    if (!this.name.trim()) return;
    const parentId = this.parentNode?.key && this.parentNode.key !== ROOT_KEY ? Number(this.parentNode.key) : null;
    const call = this.editing
      ? this.service.update(this.editing.workTypeId, { name: this.name, parentId, active: this.editing.active })
      : this.service.create({ name: this.name, parentId });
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
    this.service.update(type.workTypeId, { name: type.name, parentId: type.parentId, active: !type.active }).subscribe({
      next: () => this.load(),
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.message ?? 'Não foi possível alterar.' })
    });
  }

  remove(type: WorkType): void {
    this.confirmationService.confirm({
      header: 'Eliminar tipo de trabalho',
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
