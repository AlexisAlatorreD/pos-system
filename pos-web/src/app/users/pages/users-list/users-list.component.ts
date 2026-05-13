import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

// PrimeNG
import { TableModule }         from 'primeng/table';
import { ButtonModule }        from 'primeng/button';
import { InputTextModule }     from 'primeng/inputtext';
import { DialogModule }        from 'primeng/dialog';
import { SelectModule }        from 'primeng/select';
import { TagModule }           from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule }         from 'primeng/toast';
import { TooltipModule }         from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { UsersService } from '../../../core/services/users.service';
import { User, UserRole, UserFilters } from '../../../core/models/user.model';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    TableModule, ButtonModule, InputTextModule, DialogModule,
    SelectModule, TagModule, ConfirmDialogModule, ToastModule, TooltipModule,
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './users-list.component.html',
})
export class UsersListComponent implements OnInit {
  users   = signal<User[]>([]);
  total   = signal(0);
  loading = signal(false);

  // paginación
  page: number = 1;
  limit: number = 10;

  // filtros
  searchTerm: string = '';
  selectedRole: UserRole | null = null;
  private searchInput$ = new Subject<string>();

  // modal
  showDialog    = signal(false);
  editingUser   = signal<User | null>(null);
  dialogLoading = signal(false);

  roleOptions = [
    { label: 'Admin',      value: UserRole.ADMIN },
    { label: 'Moderador',  value: UserRole.MODERATOR },
    { label: 'Cliente',    value: UserRole.CLIENT },
  ];

  filterRoleOptions = [
    { label: 'Todos los roles', value: null },
    ...this.roleOptions,
  ];

  form: FormGroup;

  constructor(
    private usersService: UsersService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private fb: FormBuilder,
  ) {
    this.form = this.fb.group({
        name:     ['', [Validators.required, Validators.minLength(2)]],
        email:    ['', [Validators.required, Validators.email]],
        password: ['', [Validators.minLength(6)]],
        role:     [UserRole.CLIENT, Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadUsers();

    // debounce en búsqueda
    this.searchInput$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
    ).subscribe(() => {
      this.page = 1;
      this.loadUsers();
    });
  }

  loadUsers(): void {
    this.loading.set(true);

    const filters: UserFilters = {
      page: this.page,
      limit: this.limit,
      ...(this.searchTerm  && { search: this.searchTerm }),
      ...(this.selectedRole && { role: this.selectedRole }),
    };

    console.warn("Filtros: ", filters)

    this.usersService.getAll(filters).subscribe({
      next: (res) => {
        this.users.set(res.data);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSearch(value: string): void {
    this.searchTerm = value;
    this.searchInput$.next(value);
  }

  onPageChange(event: any): void {
    console.log('event:', event);

    this.page = Math.floor(event.first / event.rows) + 1;
    this.limit = event.rows;

    this.loadUsers();
  }

  // ─── Modal crear / editar ──────────────────────────────────
  openCreate(): void {
    this.editingUser.set(null);
    this.form.reset({ role: UserRole.CLIENT });
    this.form.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.get('password')?.updateValueAndValidity();
    this.showDialog.set(true);
  }

  openEdit(user: User): void {
    this.editingUser.set(user);
    this.form.patchValue({ name: user.name, email: user.email, role: user.role });
    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();
    this.showDialog.set(true);
  }

  saveUser(): void {
    if (this.form.invalid) return;
    this.dialogLoading.set(true);
    const value = this.form.value;
    const user  = this.editingUser();

    const obs = user
      ? this.usersService.update(user.id, { name: value.name!, email: value.email!, role: value.role! })
      : this.usersService.create({ name: value.name!, email: value.email!, password: value.password!, role: value.role! });

    obs.subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: user ? 'Usuario actualizado' : 'Usuario creado',
          detail: user ? `${value.name} fue actualizado` : `${value.name} fue creado correctamente`,
        });
        this.showDialog.set(false);
        this.dialogLoading.set(false);
        this.loadUsers();
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err.error?.message || 'Ocurrió un error',
        });
        this.dialogLoading.set(false);
      },
    });
  }

  // ─── Toggle estado ─────────────────────────────────────────
  toggleStatus(user: User): void {
    this.usersService.toggleStatus(user.id).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'info',
          summary: 'Estado actualizado',
          detail: `${user.name} fue ${user.isActive ? 'desactivado' : 'activado'}`,
        });
        this.loadUsers();
      },
    });
  }

  // ─── Eliminar ──────────────────────────────────────────────
  confirmDelete(user: User): void {
    this.confirmationService.confirm({
      message: `¿Eliminar a <strong>${user.name}</strong>? Esta acción no se puede deshacer.`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.usersService.remove(user.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'warn', summary: 'Eliminado', detail: `${user.name} fue eliminado` });
            this.loadUsers();
          },
        });
      },
    });
  }

  getRoleSeverity(role: UserRole): "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined {
    const map: Record<UserRole, "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined> = {
      [UserRole.ADMIN]:     'danger',
      [UserRole.MODERATOR]: 'warn',
      [UserRole.CLIENT]:    'info',
    };
    return map[role];
  }
}