import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormsModule,
  FormBuilder, Validators,
  FormGroup,
} from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

import { TableModule }         from 'primeng/table';
import { ButtonModule }        from 'primeng/button';
import { InputTextModule }     from 'primeng/inputtext';
import { InputNumberModule }   from 'primeng/inputnumber';
import { DialogModule }        from 'primeng/dialog';
import { SelectModule }      from 'primeng/select';
import { TagModule }           from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule }         from 'primeng/toast';
import { TooltipModule }       from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { ProductsService } from '../../../core/services/products.service';
import { Product, Category, ProductFilters } from '../../../core/models/product.model';

@Component({
  selector: 'app-products-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    TableModule, ButtonModule, InputTextModule, InputNumberModule,
    DialogModule, SelectModule, TagModule,
    ConfirmDialogModule, ToastModule, TooltipModule,
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './products-list.component.html',
})
export class ProductsListComponent implements OnInit {
  products    = signal<Product[]>([]);
  categories  = signal<Category[]>([]);
  total       = signal(0);
  loading     = signal(false);

  page  = 1;
  limit = 10;

  searchTerm       = '';
  selectedCategory = '';
  showLowStock     = false;

  private search$ = new Subject<string>();

  showDialog    = signal(false);
  editingProduct = signal<Product | null>(null);
  dialogLoading = signal(false);

  // modal categorías
  showCategoryDialog  = signal(false);
  categoryForm: FormGroup;
  form: FormGroup;

  constructor(
    private productsService: ProductsService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private fb: FormBuilder,
  ) {

    this.categoryForm = this.fb.group({
        name:        ['', [Validators.required, Validators.minLength(2)]],
        description: [''],
    });

    this.form = this.fb.group({
        name:        ['', [Validators.required, Validators.minLength(2)]],
        barcode:     [''],
        description: [''],
        price:       [0, [Validators.required, Validators.min(0.01)]],
        stock:       [0, [Validators.min(0)]],
        categoryId:  ['', Validators.required],
        imageUrl:    [''],
    });

  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();

    this.search$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
    ).subscribe(() => {
      this.page = 1;
      this.loadProducts();
    });
  }

  loadCategories(): void {
    this.productsService.getCategories().subscribe({
      next: (cats) => this.categories.set(cats),
    });
  }

  loadProducts(): void {
    this.loading.set(true);

    const filters: ProductFilters = {
      page:  this.page,
      limit: this.limit,
      ...(this.searchTerm       && { search:     this.searchTerm }),
      ...(this.selectedCategory && { categoryId: this.selectedCategory }),
      ...(this.showLowStock     && { lowStock:    true }),
    };

    this.productsService.getAll(filters).subscribe({
      next: (res) => {
        this.products.set(res.data);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSearch(value: string): void {
    this.searchTerm = value;
    this.search$.next(value);
  }

  onPageChange(event: any): void {
    console.log('event:', event);
    this.page = Math.floor(event.first / event.rows) + 1;
    this.limit = event.rows;

    this.loadProducts();
  }

  // ─── Producto modal ────────────────────────────────────────
  openCreate(): void {
    this.editingProduct.set(null);
    this.form.reset({ price: 0, stock: 0 });
    this.showDialog.set(true);
  }

  openEdit(product: Product): void {
    this.editingProduct.set(product);
    this.form.patchValue({
      name:        product.name,
      barcode:     product.barcode ?? '',
      description: product.description ?? '',
      price:       product.price,
      stock:       product.stock,
      categoryId:  product.categoryId,
      imageUrl:    product.imageUrl ?? '',
    });
    this.showDialog.set(true);
  }

  saveProduct(): void {
    if (this.form.invalid) return;
    this.dialogLoading.set(true);

    const value   = this.form.value;
    const editing = this.editingProduct();

    const payload = {
      name:        value.name!,
      price:       value.price!,
      categoryId:  value.categoryId!,
      stock:       value.stock ?? 0,
      ...(value.barcode     && { barcode:     value.barcode }),
      ...(value.description && { description: value.description }),
      ...(value.imageUrl    && { imageUrl:    value.imageUrl }),
    };

    const obs = editing
      ? this.productsService.update(editing.id, payload)
      : this.productsService.create(payload);

    obs.subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: editing ? 'Producto actualizado' : 'Producto creado',
          detail: value.name!,
        });
        this.showDialog.set(false);
        this.dialogLoading.set(false);
        this.loadProducts();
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

  // ─── Categoría modal ───────────────────────────────────────
  saveCategory(): void {
    if (this.categoryForm.invalid) return;
    const value = this.categoryForm.value;

    this.productsService.createCategory({
      name:        value.name!,
      description: value.description ?? undefined,
    }).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success', summary: 'Categoría creada', detail: value.name!,
        });
        this.showCategoryDialog.set(false);
        this.categoryForm.reset();
        this.loadCategories();
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error', summary: 'Error', detail: err.error?.message,
        });
      },
    });
  }

  confirmDelete(product: Product): void {
    this.confirmationService.confirm({
      message: `¿Eliminar <strong>${product.name}</strong>?`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.productsService.remove(product.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'warn', summary: 'Eliminado', detail: product.name,
            });
            this.loadProducts();
          },
        });
      },
    });
  }

  getStockSeverity(stock: number): "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined {
    if (stock === 0)  return 'danger';
    if (stock <= 10)  return 'warn';
    return 'success';
  }

  get categoryOptions() {
    return this.categories().map(c => ({ label: c.name, value: c.id }));
  }

  get categoryFilterOptions() {
    return [
      { label: 'Todas las categorías', value: '' },
      ...this.categoryOptions,
    ];
  }
}