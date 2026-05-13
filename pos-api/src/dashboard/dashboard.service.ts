import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sale } from '../sales/entities/sale.entity';
import { Product } from '../products/entities/product.entity';
import { SaleDetail } from '../sales/entities/sale-detail.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(SaleDetail)
    private readonly saleDetailRepository: Repository<SaleDetail>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // ─── Métricas generales ───────────────────────────────────
  async getMetrics() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const firstDayMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Ventas del día
    const [dailySales, monthlySales, totalProducts, lowStockProducts] =
      await Promise.all([
        this.saleRepository
          .createQueryBuilder('sale')
          .where('sale.createdAt >= :today', { today })
          .andWhere('sale.createdAt < :tomorrow', { tomorrow })
          .andWhere("sale.status = 'COMPLETED'")
          .select([
            'COUNT(sale.id) AS count',
            'COALESCE(SUM(sale.total), 0) AS revenue',
          ])
          .getRawOne(),

        this.saleRepository
          .createQueryBuilder('sale')
          .where('sale.createdAt >= :firstDay', { firstDay: firstDayMonth })
          .andWhere("sale.status = 'COMPLETED'")
          .select([
            'COUNT(sale.id) AS count',
            'COALESCE(SUM(sale.total), 0) AS revenue',
          ])
          .getRawOne(),

        this.productRepository.count({ where: { isActive: true } }),

        this.productRepository
          .createQueryBuilder('p')
          .where('p.isActive = true')
          .andWhere('p.stock <= 10')
          .getCount(),
      ]);

    return {
      daily: {
        sales:   Number(dailySales.count),
        revenue: Number(dailySales.revenue),
      },
      monthly: {
        sales:   Number(monthlySales.count),
        revenue: Number(monthlySales.revenue),
      },
      totalProducts,
      lowStockProducts,
    };
  }

  // ─── Ventas por día (últimos 7 días) ─────────────────────
  async getSalesLast7Days() {
    const result = await this.saleRepository
      .createQueryBuilder('sale')
      .where("sale.createdAt >= NOW() - INTERVAL '7 days'")
      .andWhere("sale.status = 'COMPLETED'")
      .select([
        "DATE(sale.createdAt AT TIME ZONE 'America/Mexico_City') AS date",
        'COUNT(sale.id) AS count',
        'COALESCE(SUM(sale.total), 0) AS revenue',
      ])
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    return result.map(r => ({
      date:    r.date,
      count:   Number(r.count),
      revenue: Number(r.revenue),
    }));
  }

  // ─── Ventas por mes (últimos 6 meses) ────────────────────
  async getSalesLast6Months() {
    const result = await this.saleRepository
      .createQueryBuilder('sale')
      .where("sale.createdAt >= NOW() - INTERVAL '6 months'")
      .andWhere("sale.status = 'COMPLETED'")
      .select([
        "TO_CHAR(sale.createdAt, 'YYYY-MM') AS month",
        'COUNT(sale.id) AS count',
        'COALESCE(SUM(sale.total), 0) AS revenue',
      ])
      .groupBy('month')
      .orderBy('month', 'ASC')
      .getRawMany();

    return result.map(r => ({
      month:   r.month,
      count:   Number(r.count),
      revenue: Number(r.revenue),
    }));
  }

  async getTopProducts(limit = 10) {
  const result = await this.saleDetailRepository
    .createQueryBuilder('detail')
    .leftJoin('detail.product', 'product')
    .leftJoin('detail.sale', 'sale')
    .where("sale.status = 'COMPLETED'")
    .select([
      'product.id AS id',
      'product.name AS name',
      'SUM(detail.quantity) AS "totalQuantity"',
      'SUM(detail.subtotal) AS "totalRevenue"',
    ])
    .groupBy('product.id')
    .addGroupBy('product.name')
    .orderBy('SUM(detail.quantity)', 'DESC')
    .limit(limit)
    .getRawMany();

  return result.map(r => ({
    id: r.id,
    name: r.name,
    totalQuantity: Number(r.totalQuantity),
    totalRevenue: Number(r.totalRevenue),
  }));
}

  // ─── Productos con stock bajo ─────────────────────────────
  async getLowStockProducts() {
    return this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.isActive = true')
      .andWhere('product.stock <= 10')
      .orderBy('product.stock', 'ASC')
      .limit(10)
      .getMany();
  }

  // ─── Ventas por hora (hoy) ────────────────────────────────
  async getSalesByHourToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const result = await this.saleRepository
      .createQueryBuilder('sale')
      .where('sale.createdAt >= :today', { today })
      .andWhere('sale.createdAt < :tomorrow', { tomorrow })
      .andWhere("sale.status = 'COMPLETED'")
      .select([
        "EXTRACT(HOUR FROM sale.createdAt AT TIME ZONE 'America/Mexico_City') AS hour",
        'COUNT(sale.id) AS count',
        'COALESCE(SUM(sale.total), 0) AS revenue',
      ])
      .groupBy('hour')
      .orderBy('hour', 'ASC')
      .getRawMany();

    return result.map(r => ({
      hour:    Number(r.hour),
      count:   Number(r.count),
      revenue: Number(r.revenue),
    }));
  }
}