import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { TabsModule } from 'primeng/tabs';
import { MessageService } from 'primeng/api';

import { InventoryService } from '../../../core/services/inventory.service';
import { ProductsService } from '../../../core/services/products.service';
import {
    InventoryMovement, MovementType,
    KardexResponse, StockSummary, MovementFilters,
} from '../../../core/models/inventory.model';
import { Product } from '../../../core/models/product.model';

@Component({
    selector: 'app-inventory',
    standalone: true,
    imports: [
        CommonModule, FormsModule, ReactiveFormsModule,
        TableModule, ButtonModule, InputTextModule, DialogModule,
        SelectModule, TagModule, ToastModule, TooltipModule,
        DatePickerModule, InputNumberModule, TabsModule,
    ],
    providers: [MessageService],
    templateUrl: './inventory.component.html',
})
export class InventoryComponent implements OnInit {
    // tabs
    activeTab = 0;

    // movimientos
    movements = signal<InventoryMovement[]>([]);
    total = signal(0);
    loading = signal(false);
    page = 1;
    limit = 20;

    // filtros
    filterType: MovementType | null = null;
    filterDateFrom = '';
    filterDateTo = '';

    // stock summary
    summary = signal<StockSummary | null>(null);

    // kardex
    kardex = signal<KardexResponse | null>(null);
    loadingKardex = signal(false);
    selectedProduct = signal<Product | null>(null);

    // productos para el dropdown
    products = signal<Product[]>([]);

    // modal nuevo movimiento
    showDialog = signal(false);
    dialogLoading = signal(false);

    MovementType = MovementType;

    typeOptions = [
        { label: 'Entrada (IN)', value: MovementType.IN },
        { label: 'Salida (OUT)', value: MovementType.OUT },
    ];

    filterTypeOptions = [
        { label: 'Todos los tipos', value: null },
        ...this.typeOptions,
    ];

    form: FormGroup;

    constructor(
        private inventoryService: InventoryService,
        private productsService: ProductsService,
        private messageService: MessageService,
        private fb: FormBuilder,
    ) {
        this.form = this.fb.group({
            productId: ['', Validators.required],
            type: [MovementType.IN, Validators.required],
            quantity: [1, [Validators.required, Validators.min(1)]],
            reason: [''],
        });
     }

    ngOnInit(): void {
        this.loadMovements();
        this.loadSummary();
        this.loadProducts();
    }

    // ─── Carga de datos ────────────────────────────────────────
    loadProducts(): void {
        this.productsService.getAll({ limit: 100, isActive: true }).subscribe({
            next: (res) => this.products.set(res.data),
        });
    }

    loadMovements(): void {
        this.loading.set(true);
        const filters: MovementFilters = {
            page: this.page,
            limit: this.limit,
            ...(this.filterType && { type: this.filterType }),
            ...(this.filterDateFrom && { dateFrom: this.filterDateFrom }),
            ...(this.filterDateTo && { dateTo: this.filterDateTo }),
        };

        this.inventoryService.getMovements(filters).subscribe({
            next: (res) => {
                this.movements.set(res.data);
                this.total.set(res.total);
                this.loading.set(false);
            },
            error: () => this.loading.set(false),
        });
    }

    loadSummary(): void {
        this.inventoryService.getStockSummary().subscribe({
            next: (s) => this.summary.set(s),
        });
    }

    loadKardex(product: Product): void {
        this.selectedProduct.set(product);
        this.loadingKardex.set(true);
        this.activeTab = 2;

        this.inventoryService.getKardex(product.id).subscribe({
            next: (k) => {
                this.kardex.set(k);
                this.loadingKardex.set(false);
            },
            error: () => this.loadingKardex.set(false),
        });
    }

    onPageChange(event: any): void {
        this.page = Math.floor(event.first / event.rows) + 1;
        this.limit = event.rows;
        this.loadMovements();
    }

    // ─── Nuevo movimiento ──────────────────────────────────────
    openDialog(): void {
        this.form.reset({ type: MovementType.IN, quantity: 1 });
        this.showDialog.set(true);
    }

    saveMovement(): void {
        if (this.form.invalid) return;
        this.dialogLoading.set(true);
        const value = this.form.value;

        this.inventoryService.createMovement({
            productId: value.productId!,
            type: value.type!,
            quantity: value.quantity!,
            reason: value.reason ?? undefined,
        }).subscribe({
            next: () => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Movimiento registrado',
                    detail: `${value.type === MovementType.IN ? 'Entrada' : 'Salida'} de ${value.quantity} unidades`,
                });
                this.showDialog.set(false);
                this.dialogLoading.set(false);
                this.loadMovements();
                this.loadSummary();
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

    // ─── Helpers ───────────────────────────────────────────────
    getStockSeverity(stock: number): "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined {
        if (stock === 0) return 'danger';
        if (stock <= 10) return 'warn';
        return 'success';
    }

    get productOptions() {
        return this.products().map(p => ({
            label: `${p.name} ${p.barcode ? '(' + p.barcode + ')' : ''}`,
            value: p.id,
        }));
    }
}