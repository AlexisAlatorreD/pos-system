import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TableModule }   from 'primeng/table';
import { ButtonModule }  from 'primeng/button';
import { TagModule }     from 'primeng/tag';
import { DialogModule }  from 'primeng/dialog';
import { ToastModule }   from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { SalesService, SaleFilters } from '../../../core/services/sales.service';
import { Sale } from '../../../core/models/sale.model';

@Component({
  selector: 'app-sales-history',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    TableModule, ButtonModule, TagModule, DialogModule, ToastModule,
  ],
  providers: [MessageService],
  template: `
    <p-toast />
    <div class="p-4">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-2xl font-medium text-gray-800">Historial de Ventas</h2>
          <p class="text-sm text-gray-500 mt-1">{{ total() }} ventas registradas</p>
        </div>
      </div>

      <!-- Filtros fecha -->
      <div class="flex gap-3 mb-4">
        <input type="date" [(ngModel)]="filterFrom"
               (change)="load()"
               class="border rounded px-3 py-2 text-sm" />
        <input type="date" [(ngModel)]="filterTo"
               (change)="load()"
               class="border rounded px-3 py-2 text-sm" />
        <p-button icon="pi pi-refresh" [text]="true"
                  severity="secondary" (onClick)="load()" />
      </div>

      <p-table
        [value]="sales()" [loading]="loading()"
        [paginator]="true" [rows]="limit"
        [totalRecords]="total()" [lazy]="true"
        (onLazyLoad)="onPageChange($event)"
        styleClass="p-datatable-sm p-datatable-striped"
        responsiveLayout="scroll">

        <ng-template pTemplate="header">
          <tr>
            <th>Folio</th>
            <th>Fecha</th>
            <th>Cliente</th>
            <th>Cajero</th>
            <th class="text-right">Subtotal</th>
            <th class="text-right">IVA</th>
            <th class="text-right">Total</th>
            <th class="text-center">Estado</th>
            <th class="w-16"></th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-sale>
          <tr>
            <td class="font-mono text-xs text-gray-500">
              #{{ sale.id.slice(0, 8).toUpperCase() }}
            </td>
            <td class="text-sm text-gray-500 whitespace-nowrap">
              {{ sale.createdAt | date:'dd/MM/yyyy HH:mm' }}
            </td>
            <td>{{ sale.customer?.name || '— Público general —' }}</td>
            <td class="text-sm text-gray-500">{{ sale.user?.name }}</td>
            <td class="text-right">
              {{ sale.subtotal | currency:'MXN':'symbol-narrow' }}
            </td>
            <td class="text-right text-gray-500">
              {{ sale.tax | currency:'MXN':'symbol-narrow' }}
            </td>
            <td class="text-right font-semibold">
              {{ sale.total | currency:'MXN':'symbol-narrow' }}
            </td>
            <td class="text-center">
              <p-tag
                [value]="sale.status"
                [severity]="sale.status === 'COMPLETED' ? 'success' : 'danger'" />
            </td>
            <td>
              <p-button
                icon="pi pi-eye"
                [text]="true" size="small"
                severity="info"
                (onClick)="viewDetail(sale.id)" />
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <!-- Modal detalle -->
    <p-dialog header="Detalle de venta"
              [(visible)]="showDetail"
              [modal]="true" [style]="{ width: '500px' }">
      @if (selectedSale()) {
        <div class="space-y-2 pt-2">
          <p class="text-sm text-gray-500 font-mono">
            #{{ selectedSale()!.id.slice(0, 8).toUpperCase() }}
            · {{ selectedSale()!.createdAt | date:'dd/MM/yyyy HH:mm' }}
          </p>
          @for (d of selectedSale()!.details; track d.id) {
            <div class="flex justify-between text-sm border-b pb-2">
              <span>{{ d.product?.name }} × {{ d.quantity }}</span>
              <span>{{ d.subtotal | currency:'MXN':'symbol-narrow' }}</span>
            </div>
          }
          <div class="flex justify-between text-sm text-gray-500">
            <span>Subtotal</span>
            <span>{{ selectedSale()!.subtotal | currency:'MXN':'symbol-narrow' }}</span>
          </div>
          <div class="flex justify-between text-sm text-gray-500">
            <span>IVA 16%</span>
            <span>{{ selectedSale()!.tax | currency:'MXN':'symbol-narrow' }}</span>
          </div>
          <div class="flex justify-between font-bold text-gray-900">
            <span>Total</span>
            <span>{{ selectedSale()!.total | currency:'MXN':'symbol-narrow' }}</span>
          </div>
        </div>
      }
    </p-dialog>
  `,
})
export class SalesHistoryComponent implements OnInit {
  sales   = signal<Sale[]>([]);
  total   = signal(0);
  loading = signal(false);
  page    = 1;
  limit   = 20;

  filterFrom = '';
  filterTo   = '';

  showDetail   = false;
  selectedSale = signal<Sale | null>(null);

  constructor(
    private salesService: SalesService,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    const filters: SaleFilters = {
      page: this.page, limit: this.limit,
      ...(this.filterFrom && { dateFrom: this.filterFrom }),
      ...(this.filterTo   && { dateTo:   this.filterTo }),
    };
    this.salesService.getAll(filters).subscribe({
      next: (res) => {
        this.sales.set(res.data);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onPageChange(event: any): void {
    this.page  = event.page + 1;
    this.limit = event.rows;
    this.load();
  }

  viewDetail(id: string): void {
    this.salesService.getOne(id).subscribe({
      next: (sale) => {
        this.selectedSale.set(sale);
        this.showDetail = true;
      },
    });
  }
}