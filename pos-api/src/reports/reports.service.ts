import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sale }       from '../sales/entities/sale.entity';
import { SaleDetail } from '../sales/entities/sale-detail.entity';
import { Product }    from '../products/entities/product.entity';

export interface ReportFilters {
  dateFrom?: string;
  dateTo?: string;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,
    @InjectRepository(SaleDetail)
    private readonly detailRepository: Repository<SaleDetail>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  // ─── Reporte ventas por fecha ─────────────────────────────
  async getSalesReport(filters: ReportFilters) {
    const qb = this.saleRepository
      .createQueryBuilder('sale')
      .leftJoinAndSelect('sale.customer', 'customer')
      .leftJoinAndSelect('sale.user', 'user')
      .leftJoinAndSelect('sale.details', 'details')
      .leftJoinAndSelect('details.product', 'product')
      .where("sale.status = 'COMPLETED'");

    if (filters.dateFrom) {
      qb.andWhere('sale.createdAt >= :from', { from: new Date(filters.dateFrom) });
    }
    if (filters.dateTo) {
      qb.andWhere('sale.createdAt <= :to', {
        to: new Date(filters.dateTo + 'T23:59:59'),
      });
    }

    const sales = await qb.orderBy('sale.createdAt', 'DESC').getMany();

    const totalRevenue = sales.reduce((s, sale) => s + Number(sale.total), 0);
    const totalTax     = sales.reduce((s, sale) => s + Number(sale.tax),   0);

    return {
      summary: {
        totalSales:   sales.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalTax:     Number(totalTax.toFixed(2)),
      },
      sales,
    };
  }

  // ─── Reporte top productos ────────────────────────────────
  async getTopProductsReport(filters: ReportFilters) {
    const qb = this.detailRepository
      .createQueryBuilder('detail')
      .leftJoin('detail.product',  'product')
      .leftJoin('detail.sale',     'sale')
      .leftJoin('product.category', 'category')
      .where("sale.status = 'COMPLETED'");

    if (filters.dateFrom) {
      qb.andWhere('sale.createdAt >= :from', { from: new Date(filters.dateFrom) });
    }
    if (filters.dateTo) {
      qb.andWhere('sale.createdAt <= :to', {
        to: new Date(filters.dateTo + 'T23:59:59'),
      });
    }

    const result = await qb
      .select([
        'product.id            AS id',
        'product.name          AS name',
        'category.name         AS category',
        'product.price         AS price',
        'product.stock         AS currentStock',
        'SUM(detail.quantity)  AS totalSold',
        'SUM(detail.subtotal)  AS totalRevenue',
      ])
      .groupBy('product.id, product.name, category.name, product.price, product.stock')
      .orderBy('SUM(detail.quantity)', 'DESC')
      .getRawMany();

    return result.map(r => ({
      id:           r.id,
      name:         r.name,
      category:     r.category,
      price:        Number(r.price),
      currentStock: Number(r.currentstock),
      totalSold:    Number(r.totalsold),
      totalRevenue: Number(r.totalrevenue),
    }));
  }

  // ─── Reporte inventario actual ────────────────────────────
  async getInventoryReport() {
    const products = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.isActive = true')
      .orderBy('category.name', 'ASC')
      .addOrderBy('product.name', 'ASC')
      .getMany();

    const totalValue = products.reduce(
      (s, p) => s + Number(p.price) * p.stock, 0,
    );

    return {
      summary: {
        totalProducts:      products.length,
        totalValue:         Number(totalValue.toFixed(2)),
        lowStockCount:      products.filter(p => p.stock > 0 && p.stock <= 10).length,
        outOfStockCount:    products.filter(p => p.stock === 0).length,
      },
      products,
    };
  }
}