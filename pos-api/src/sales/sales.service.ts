import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Sale }       from './entities/sale.entity';
import { SaleDetail } from './entities/sale-detail.entity';
import { Product }    from '../products/entities/product.entity';
import { InventoryMovement, MovementType } from '../inventory/entities/inventory-movement.entity';
import { CreateSaleDto, QuerySaleDto } from './dto';
import { PaginatedResult } from '../users/users.service';

const TAX_RATE = 0.16; // IVA 16%

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,
    private readonly dataSource: DataSource,
  ) {}

  // ─── Registrar venta ─────────────────────────────────────────
  // Todo ocurre en una transacción:
  // 1. Validar stock de cada producto
  // 2. Crear Sale
  // 3. Crear SaleDetail por cada item
  // 4. Descontar stock de cada producto
  // 5. Crear movimiento OUT en inventario
  async create(dto: CreateSaleDto, userId: string): Promise<Sale> {
    return this.dataSource.transaction(async (manager) => {

      // ── 1. Validar productos y stock ──────────────────────
      const enrichedItems: Array<{
        product: Product;
        quantity: number;
        unitPrice: number;
        subtotal: number;
      }> = [];

      for (const item of dto.items) {
        const product = await manager.findOne(Product, {
          where: { id: item.productId, isActive: true },
        });

        if (!product) {
          throw new NotFoundException(
            `Producto ${item.productId} no encontrado o inactivo`,
          );
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Stock insuficiente para "${product.name}". ` +
            `Disponible: ${product.stock}, solicitado: ${item.quantity}`,
          );
        }

        const unitPrice = Number(product.price);
        const subtotal  = unitPrice * item.quantity;

        enrichedItems.push({ product, quantity: item.quantity, unitPrice, subtotal });
      }

      // ── 2. Calcular totales ───────────────────────────────
      const subtotal = enrichedItems.reduce((sum, i) => sum + i.subtotal, 0);
      const tax      = Number((subtotal * TAX_RATE).toFixed(2));
      const total    = Number((subtotal + tax).toFixed(2));

      // ── 3. Crear Sale ─────────────────────────────────────
      const sale = manager.create(Sale, {
        customerId: dto.customerId,
        userId,
        subtotal,
        taxRate: TAX_RATE,
        tax,
        total,
        notes: dto.notes,
      });
      await manager.save(Sale, sale);

      // ── 4. Crear SaleDetails + descontar stock + movimiento ─
      for (const item of enrichedItems) {
        // SaleDetail
        const detail = manager.create(SaleDetail, {
          saleId:    sale.id,
          productId: item.product.id,
          quantity:  item.quantity,
          unitPrice: item.unitPrice,
          subtotal:  item.subtotal,
        });
        await manager.save(SaleDetail, detail);

        // Descontar stock
        await manager.decrement(
          Product,
          { id: item.product.id },
          'stock',
          item.quantity,
        );

        // Movimiento OUT en inventario
        const movement = manager.create(InventoryMovement, {
          productId: item.product.id,
          type:      MovementType.OUT,
          quantity:  item.quantity,
          reason:    `Venta #${sale.id.slice(0, 8)}`,
          userId,
        });
        await manager.save(InventoryMovement, movement);
      }

      // ── 5. Regresar venta completa con relaciones ──────────
      return manager.findOne(Sale, {
        where: { id: sale.id },
        relations: ['details', 'details.product', 'customer', 'user'],
      }) as Promise<Sale>;
    });
  }

  // ─── Listar ventas ────────────────────────────────────────
  async findAll(query: QuerySaleDto): Promise<PaginatedResult<Sale>> {
    const { customerId, userId, status, dateFrom, dateTo, page = 1, limit = 20 } = query;

    const qb = this.saleRepository
      .createQueryBuilder('sale')
      .leftJoinAndSelect('sale.customer', 'customer')
      .leftJoinAndSelect('sale.user', 'user');

    if (customerId) qb.andWhere('sale.customerId = :customerId', { customerId });
    if (userId)     qb.andWhere('sale.userId = :userId',         { userId });
    if (status)     qb.andWhere('sale.status = :status',         { status });

    if (dateFrom && dateTo) {
      qb.andWhere('sale.createdAt BETWEEN :from AND :to', {
        from: new Date(dateFrom),
        to:   new Date(dateTo + 'T23:59:59'),
      });
    } else if (dateFrom) {
      qb.andWhere('sale.createdAt >= :from', { from: new Date(dateFrom) });
    } else if (dateTo) {
      qb.andWhere('sale.createdAt <= :to', { to: new Date(dateTo + 'T23:59:59') });
    }

    qb.orderBy('sale.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, lastPage: Math.ceil(total / limit) };
  }

  // ─── Detalle de una venta ─────────────────────────────────
  async findOne(id: string): Promise<Sale> {
    const sale = await this.saleRepository.findOne({
      where: { id },
      relations: ['details', 'details.product', 'details.product.category', 'customer', 'user'],
    });
    if (!sale) throw new NotFoundException(`Venta ${id} no encontrada`);
    return sale;
  }

  // ─── Estadísticas del día ─────────────────────────────────
  async getDailyStats(): Promise<{
    totalSales: number;
    totalRevenue: number;
    totalItems: number;
    salesByHour: { hour: number; count: number; revenue: number }[];
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const sales = await this.saleRepository
      .createQueryBuilder('sale')
      .leftJoinAndSelect('sale.details', 'details')
      .where('sale.createdAt >= :today', { today })
      .andWhere('sale.createdAt < :tomorrow', { tomorrow })
      .andWhere("sale.status = 'COMPLETED'")
      .getMany();

    const totalRevenue = sales.reduce((s, sale) => s + Number(sale.total), 0);
    const totalItems   = sales.reduce(
      (s, sale) => s + sale.details.reduce((d, det) => d + det.quantity, 0), 0,
    );

    // Agrupar por hora
    const hourMap = new Map<number, { count: number; revenue: number }>();
    sales.forEach((sale) => {
      const hour = new Date(sale.createdAt).getHours();
      const prev = hourMap.get(hour) ?? { count: 0, revenue: 0 };
      hourMap.set(hour, {
        count:   prev.count + 1,
        revenue: prev.revenue + Number(sale.total),
      });
    });

    const salesByHour = Array.from(hourMap.entries())
      .map(([hour, data]) => ({ hour, ...data }))
      .sort((a, b) => a.hour - b.hour);

    return {
      totalSales:   sales.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalItems,
      salesByHour,
    };
  }
}