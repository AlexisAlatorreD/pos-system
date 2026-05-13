import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ButtonModule }      from 'primeng/button';
import { InputTextModule }   from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule }      from 'primeng/dialog';
import { ToastModule }       from 'primeng/toast';
import { TooltipModule }     from 'primeng/tooltip';
import { DividerModule }     from 'primeng/divider';
import { TableModule }       from 'primeng/table';
import { TagModule }         from 'primeng/tag';
import { MessageService }    from 'primeng/api';

import { ProductsService } from '../../../core/services/products.service';
import { SalesService } from '../../../core/services/sales.service';
import { CartItem }        from '../../../core/models/sale.model';
import { Product }         from '../../../core/models/product.model';

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, InputTextModule, InputNumberModule,
    DialogModule, ToastModule, TooltipModule,
    DividerModule, TableModule, TagModule,
  ],
  providers: [MessageService],
  templateUrl: './pos.component.html',
})
export class PosComponent implements OnInit {
  // ─── Búsqueda ─────────────────────────────────────────────
  searchQuery    = '';
  searchResults  = signal<Product[]>([]);
  searchLoading  = signal(false);

  // ─── Carrito ──────────────────────────────────────────────
  cart = signal<CartItem[]>([]);

  subtotal = computed(() =>
    this.cart().reduce((s, i) => s + i.subtotal, 0),
  );
  tax = computed(() =>
    Number((this.subtotal() * 0.16).toFixed(2)),
  );
  total = computed(() =>
    Number((this.subtotal() + this.tax()).toFixed(2)),
  );

  // ─── Confirmación y ticket ────────────────────────────────
  showConfirmDialog = signal(false);
  showTicketDialog  = signal(false);
  processingSale    = signal(false);
  lastSale          = signal<any>(null);
  saleNotes         = '';

  constructor(
    private productsService: ProductsService,
    private salesService: SalesService,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void {}

  // ─── Búsqueda de productos ────────────────────────────────
  onSearch(): void {
    const q = this.searchQuery.trim();
    if (!q) { this.searchResults.set([]); return; }

    this.searchLoading.set(true);

    // Intenta por barcode primero, si falla busca por nombre
    this.productsService.getByBarcode(q).subscribe({
      next: (product) => {
        this.addToCart(product);
        this.searchQuery = '';
        this.searchResults.set([]);
        this.searchLoading.set(false);
      },
      error: () => {
        // Barcode no encontrado — buscar por nombre
        this.productsService.getAll({ search: q, limit: 8, isActive: true }).subscribe({
          next: (res) => {
            this.searchResults.set(res.data);
            this.searchLoading.set(false);
          },
          error: () => this.searchLoading.set(false),
        });
      },
    });
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.onSearch();
    if (event.key === 'Escape') this.clearSearch();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.searchResults.set([]);
  }

  // ─── Carrito ──────────────────────────────────────────────
  addToCart(product: Product): void {
    if (product.stock === 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Sin stock',
        detail: `"${product.name}" no tiene stock disponible`,
      });
      return;
    }

    const existing = this.cart().find(i => i.product.id === product.id);

    if (existing) {
      if (existing.quantity >= product.stock) {
        this.messageService.add({
          severity: 'warn',
          summary: 'Stock máximo',
          detail: `Solo hay ${product.stock} unidades de "${product.name}"`,
        });
        return;
      }
      this.updateQuantity(product.id, existing.quantity + 1);
    } else {
      const item: CartItem = {
        product,
        quantity:  1,
        unitPrice: Number(product.price),
        subtotal:  Number(product.price),
      };
      this.cart.update(cart => [...cart, item]);
    }

    this.clearSearch();
  }

  updateQuantity(productId: string, quantity: number): void {
    if (quantity < 1) { this.removeFromCart(productId); return; }

    this.cart.update(cart =>
      cart.map(item => {
        if (item.product.id !== productId) return item;

        if (quantity > item.product.stock) {
          this.messageService.add({
            severity: 'warn',
            summary: 'Stock insuficiente',
            detail: `Máximo disponible: ${item.product.stock}`,
          });
          return item;
        }

        return {
          ...item,
          quantity,
          subtotal: Number((item.unitPrice * quantity).toFixed(2)),
        };
      }),
    );
  }

  removeFromCart(productId: string): void {
    this.cart.update(cart => cart.filter(i => i.product.id !== productId));
  }

  clearCart(): void {
    this.cart.set([]);
    this.saleNotes = '';
  }

  // ─── Proceso de venta ─────────────────────────────────────
  openConfirm(): void {
    if (this.cart().length === 0) return;
    this.showConfirmDialog.set(true);
  }

  confirmSale(): void {
    this.processingSale.set(true);

    const payload = {
      items: this.cart().map(i => ({
        productId: i.product.id,
        quantity:  i.quantity,
      })),
      ...(this.saleNotes && { notes: this.saleNotes }),
    };

    this.salesService.create(payload).subscribe({
      next: (sale) => {
        this.lastSale.set(sale);
        this.processingSale.set(false);
        this.showConfirmDialog.set(false);
        this.showTicketDialog.set(true);
        this.clearCart();
        this.messageService.add({
          severity: 'success',
          summary:  'Venta registrada',
          detail:   `Total: $${sale.total}`,
        });
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary:  'Error al registrar venta',
          detail:   err.error?.message || 'Ocurrió un error',
        });
        this.processingSale.set(false);
      },
    });
  }

  // ─── Ticket ───────────────────────────────────────────────
  printTicket(): void {
    window.print();
  }

  newSale(): void {
    this.showTicketDialog.set(false);
    this.lastSale.set(null);
  }

  // ─── Helpers ──────────────────────────────────────────────
  getStockSeverity(stock: number): "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined {
    if (stock === 0)  return 'danger';
    if (stock <= 10)  return 'warn';
    return 'success';
  }

  get cartIsEmpty(): boolean { return this.cart().length === 0; }
}