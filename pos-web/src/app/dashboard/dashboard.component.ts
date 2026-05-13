import {
  Component, OnInit, AfterViewInit,
  signal, OnDestroy, ElementRef, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink }   from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule }    from 'primeng/tag';
import { ToastModule }  from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Chart, registerables } from 'chart.js';
import { forkJoin } from 'rxjs';

import { AuthService }        from '../core/services/auth.service';
import { DashboardApiService } from '../core/services/dashboard.service';
import {
  DashboardMetrics, TopProduct, LowStockProduct,
} from '../core/models/dashboard.model';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, TagModule, ToastModule],
  providers: [MessageService],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('revenueChart') revenueChartRef!: ElementRef;
  @ViewChild('topChart')     topChartRef!:     ElementRef;
  @ViewChild('hourChart')    hourChartRef!:    ElementRef;

  metrics    = signal<DashboardMetrics | null>(null);
  topProducts = signal<TopProduct[]>([]);
  lowStock    = signal<LowStockProduct[]>([]);
  loading     = signal(true);

  navLinks = [
    { path: '/sales',          label: 'Punto de venta', desc: 'Registrar ventas',    icon: 'pi pi-shopping-cart', color: 'text-purple-500' },
    { path: '/sales/history',  label: 'Historial',      desc: 'Ventas registradas',  icon: 'pi pi-history',       color: 'text-indigo-500' },
    { path: '/products',       label: 'Productos',      desc: 'Catálogo',            icon: 'pi pi-box',           color: 'text-green-500'  },
    { path: '/inventory',      label: 'Inventario',     desc: 'Movimientos y stock', icon: 'pi pi-warehouse',     color: 'text-amber-500'  },
    { path: '/users',          label: 'Usuarios',       desc: 'Gestión de accesos',  icon: 'pi pi-users',         color: 'text-blue-500'   },
    { path: '/reports',        label: 'Reportes',       desc: 'Excel y PDF',         icon: 'pi pi-file-export',   color: 'text-rose-500'   },
  ];

  private charts: Chart[] = [];

  constructor(
    public authService: AuthService,
    private dashboardService: DashboardApiService,
  ) {}

  ngOnInit(): void {
    forkJoin({
      metrics:     this.dashboardService.getMetrics(),
      last7Days:   this.dashboardService.getLast7Days(),
      last6Months: this.dashboardService.getLast6Months(),
      topProducts: this.dashboardService.getTopProducts(),
      lowStock:    this.dashboardService.getLowStock(),
      byHour:      this.dashboardService.getSalesByHour(),
    }).subscribe({
      next: (data) => {
        this.metrics.set(data.metrics);
        this.topProducts.set(data.topProducts);
        this.lowStock.set(data.lowStock);
        this.loading.set(false);

        // espera a que el DOM renderice los canvas
        setTimeout(() => {
          this.buildRevenueChart(data.last7Days);
          this.buildTopChart(data.topProducts.slice(0, 5));
          this.buildHourChart(data.byHour);
        }, 0);
      },
      error: () => this.loading.set(false),
    });
  }

  ngAfterViewInit(): void {}

  ngOnDestroy(): void {
    this.charts.forEach(c => c.destroy());
  }

  // ─── Gráfica: ingresos últimos 7 días ────────────────────
  private buildRevenueChart(data: any[]): void {
    if (!this.revenueChartRef) return;
    const ctx = this.revenueChartRef.nativeElement.getContext('2d');

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels:   data.map(d => d.date ?? d.month),
        datasets: [{
          label:           'Ingresos ($)',
          data:            data.map(d => d.revenue),
          borderColor:     '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.08)',
          borderWidth:     2,
          tension:         0.4,
          fill:            true,
          pointRadius:     4,
          pointHoverRadius: 6,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` $${ctx.parsed.y?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: v => `$${Number(v).toLocaleString('es-MX')}`,
            },
          },
        },
      },
    });

    this.charts.push(chart);
  }

  // ─── Gráfica: top 5 productos ─────────────────────────────
  private buildTopChart(data: TopProduct[]): void {
    if (!this.topChartRef) return;
    const ctx = this.topChartRef.nativeElement.getContext('2d');

    const colors = ['#6366f1','#06b6d4','#10b981','#f59e0b','#ef4444'];

    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels:   data.map(d => d.name),
        datasets: [{
          data:            data.map(d => d.totalQuantity),
          backgroundColor: colors,
          borderWidth:     0,
          hoverOffset:     6,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'right', labels: { font: { size: 12 } } },
        },
      },
    });

    this.charts.push(chart);
  }

  // ─── Gráfica: ventas por hora ─────────────────────────────
  private buildHourChart(data: any[]): void {
    if (!this.hourChartRef) return;
    const ctx = this.hourChartRef.nativeElement.getContext('2d');

    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels:   data.map(d => `${d.hour}:00`),
        datasets: [{
          label:           'Ventas',
          data:            data.map(d => d.count),
          backgroundColor: 'rgba(16,185,129,0.7)',
          borderRadius:    6,
        }],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales:  { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
      },
    });

    this.charts.push(chart);
  }

  getStockSeverity(stock: number): "success" | "secondary" | "info" | "warn" | "danger" | "contrast" | null | undefined {
    return stock === 0 ? 'danger' : 'warn';
  }
}