import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';

import { ButtonModule }      from 'primeng/button';
import { TableModule }       from 'primeng/table';
import { TabsModule }     from 'primeng/tabs';
import { ToastModule }       from 'primeng/toast';
import { TagModule }         from 'primeng/tag';
import { MessageService }    from 'primeng/api';

import { ReportsService } from '../../../core/services/reports.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, TabsModule,
    ToastModule, TagModule,
  ],
  providers: [MessageService],
  templateUrl: './reports.component.html',
})
export class ReportsComponent {
  activeTab = 0;

  // Filtros de fecha
  dateFrom = '';
  dateTo   = '';

  // Datos
  salesReport     = signal<any>(null);
  topReport       = signal<any[]>([]);
  inventoryReport = signal<any>(null);
  loading         = signal(false);

  constructor(
    private reportsService: ReportsService,
    private messageService: MessageService,
  ) {}

  // ─── Cargar reportes ──────────────────────────────────────
  loadSalesReport(): void {
    this.loading.set(true);
    this.reportsService.getSalesReport(this.dateFrom, this.dateTo).subscribe({
      next: (data) => { this.salesReport.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  loadTopReport(): void {
    this.loading.set(true);
    this.reportsService.getTopProductsReport(this.dateFrom, this.dateTo).subscribe({
      next: (data) => { this.topReport.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  loadInventoryReport(): void {
    this.loading.set(true);
    this.reportsService.getInventoryReport().subscribe({
      next: (data) => { this.inventoryReport.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  // ─── Exportar Excel ───────────────────────────────────────
  async exportExcel(type: 'sales' | 'top-products' | 'inventory'): Promise<void> {
    const XLSX = await import('xlsx');

    let rows:     any[]   = [];
    let filename: string  = '';

    if (type === 'sales' && this.salesReport()) {
      rows     = this.salesReport().sales.map((s: any) => ({
        Folio:      s.id.slice(0, 8).toUpperCase(),
        Fecha:      new Date(s.createdAt).toLocaleString('es-MX'),
        Cliente:    s.customer?.name ?? 'Público general',
        Cajero:     s.user?.name,
        Subtotal:   Number(s.subtotal),
        IVA:        Number(s.tax),
        Total:      Number(s.total),
      }));
      filename = `ventas_${this.dateFrom}_${this.dateTo}.xlsx`;
    }

    if (type === 'top-products') {
      rows     = this.topReport().map((p: any) => ({
        Producto:    p.name,
        Categoría:   p.category,
        'Precio unitario': p.price,
        'Unidades vendidas': p.totalSold,
        'Ingresos generados': p.totalRevenue,
        'Stock actual': p.currentStock,
      }));
      filename = 'top_productos.xlsx';
    }

    if (type === 'inventory' && this.inventoryReport()) {
      rows     = this.inventoryReport().products.map((p: any) => ({
        Producto:   p.name,
        Categoría:  p.category?.name,
        Precio:     Number(p.price),
        Stock:      p.stock,
        'Valor en inventario': Number((p.price * p.stock).toFixed(2)),
        Estado:     p.stock === 0 ? 'Sin stock' : p.stock <= 10 ? 'Stock bajo' : 'OK',
      }));
      filename = 'inventario_actual.xlsx';
    }

    if (!rows.length) {
      this.messageService.add({
        severity: 'warn', summary: 'Sin datos', detail: 'Genera el reporte primero',
      });
      return;
    }

    const ws  = XLSX.utils.json_to_sheet(rows);
    const wb  = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
    XLSX.writeFile(wb, filename);
  }

  // ─── Exportar PDF ─────────────────────────────────────────
  async exportPdf(type: 'sales' | 'inventory'): Promise<void> {
    const { default: pdfMake }  = await import('pdfmake/build/pdfmake');
    const { default: pdfFonts } = await import('pdfmake/build/vfs_fonts');
    (pdfMake as any).vfs = pdfFonts['vfs'];

    let docDef: any;

    if (type === 'sales' && this.salesReport()) {
      const report = this.salesReport();
      docDef = {
        content: [
          { text: 'Reporte de Ventas', style: 'header' },
          { text: `Generado: ${new Date().toLocaleString('es-MX')}`, style: 'subheader' },
          { text: ' ' },
          {
            table: {
              headerRows: 1,
              widths: ['auto', '*', '*', 'auto', 'auto', 'auto'],
              body: [
                ['Folio', 'Fecha', 'Cliente', 'Subtotal', 'IVA', 'Total'],
                ...report.sales.map((s: any) => [
                  s.id.slice(0, 8).toUpperCase(),
                  new Date(s.createdAt).toLocaleDateString('es-MX'),
                  s.customer?.name ?? 'Público general',
                  `$${Number(s.subtotal).toFixed(2)}`,
                  `$${Number(s.tax).toFixed(2)}`,
                  `$${Number(s.total).toFixed(2)}`,
                ]),
              ],
            },
          },
          { text: ' ' },
          { text: `Total ventas: ${report.summary.totalSales}`, bold: true },
          { text: `Total ingresos: $${report.summary.totalRevenue.toFixed(2)}`, bold: true },
        ],
        styles: {
          header:    { fontSize: 18, bold: true, marginBottom: 4 },
          subheader: { fontSize: 11, color: '#666', marginBottom: 8 },
        },
      };
    }

    if (type === 'inventory' && this.inventoryReport()) {
      const report = this.inventoryReport();
      docDef = {
        content: [
          { text: 'Reporte de Inventario', style: 'header' },
          { text: `Generado: ${new Date().toLocaleString('es-MX')}`, style: 'subheader' },
          { text: ' ' },
          {
            table: {
              headerRows: 1,
              widths: ['*', 'auto', 'auto', 'auto', 'auto'],
              body: [
                ['Producto', 'Categoría', 'Precio', 'Stock', 'Valor'],
                ...report.products.map((p: any) => [
                  p.name,
                  p.category?.name ?? '—',
                  `$${Number(p.price).toFixed(2)}`,
                  p.stock,
                  `$${(Number(p.price) * p.stock).toFixed(2)}`,
                ]),
              ],
            },
          },
          { text: ' ' },
          { text: `Valor total del inventario: $${report.summary.totalValue.toFixed(2)}`, bold: true },
        ],
        styles: {
          header:    { fontSize: 18, bold: true, marginBottom: 4 },
          subheader: { fontSize: 11, color: '#666', marginBottom: 8 },
        },
      };
    }

    if (docDef) pdfMake.createPdf(docDef).download();
  }

  getStockSeverity(stock: number): "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined {
    if (stock === 0)  return 'danger';
    if (stock <= 10)  return 'warn';
    return 'success';
  }
}   