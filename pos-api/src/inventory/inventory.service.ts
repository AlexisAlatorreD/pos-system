import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { InventoryMovement, MovementType } from './entities/inventory-movement.entity';
import { Product } from '../products/entities/product.entity';
import { CreateMovementDto, QueryMovementDto } from './dto';
import { PaginatedResult } from '../users/users.service';

export interface KardexEntry {
  date: Date;
  type: MovementType;
  quantity: number;
  reason: string;
  stockBefore: number;
  stockAfter: number;
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryMovement)
    private readonly movementRepository: Repository<InventoryMovement>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly dataSource: DataSource,
  ) {}

  // ─── Registrar movimiento manual ──────────────────────────
  async createMovement(
    dto: CreateMovementDto,
    userId: string,
  ): Promise<InventoryMovement> {
    const product = await this.productRepository.findOne({
      where: { id: dto.productId },
    });
    if (!product) throw new NotFoundException(`Producto ${dto.productId} no encontrado`);

    // Validar stock en salidas
    if (dto.type === MovementType.OUT && product.stock < dto.quantity) {
      throw new BadRequestException(
        `Stock insuficiente para "${product.name}". ` +
        `Disponible: ${product.stock}, solicitado: ${dto.quantity}`,
      );
    }

    // Transacción: movimiento + actualización de stock atómica
    return this.dataSource.transaction(async (manager) => {
      const delta = dto.type === MovementType.IN ? dto.quantity : -dto.quantity;
      await manager.update(Product, dto.productId, {
        stock: () => `stock + ${delta}`,
      });

      const movement = manager.create(InventoryMovement, {
        ...dto,
        userId,
      });
      return manager.save(InventoryMovement, movement);
    });
  }

  // ─── Movimiento interno — usado por Ventas ─────────────────
  // Recibe un manager de transacción existente para ejecutarse
  // dentro de la misma transacción de la venta
  async createMovementInTransaction(
    manager: any,
    productId: string,
    type: MovementType,
    quantity: number,
    reason: string,
    userId: string,
  ): Promise<void> {
    const movement = manager.create(InventoryMovement, {
      productId,
      type,
      quantity,
      reason,
      userId,
    });
    await manager.save(InventoryMovement, movement);
  }

  // ─── Listar movimientos con filtros ───────────────────────
  async findAll(query: QueryMovementDto): Promise<PaginatedResult<InventoryMovement>> {
    const { productId, type, dateFrom, dateTo, page = 1, limit = 20 } = query;

    const qb = this.movementRepository
      .createQueryBuilder('movement')
      .leftJoinAndSelect('movement.product', 'product')
      .leftJoinAndSelect('movement.user', 'user');

    if (productId) qb.andWhere('movement.productId = :productId', { productId });
    if (type)      qb.andWhere('movement.type = :type', { type });

    if (dateFrom && dateTo) {
      qb.andWhere('movement.createdAt BETWEEN :from AND :to', {
        from: new Date(dateFrom),
        to:   new Date(dateTo + 'T23:59:59'),
      });
    } else if (dateFrom) {
      qb.andWhere('movement.createdAt >= :from', { from: new Date(dateFrom) });
    } else if (dateTo) {
      qb.andWhere('movement.createdAt <= :to', { to: new Date(dateTo + 'T23:59:59') });
    }

    qb.orderBy('movement.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, lastPage: Math.ceil(total / limit) };
  }

  // ─── Kardex de un producto ────────────────────────────────
  async getKardex(productId: string): Promise<{
    product: Product;
    currentStock: number;
    movements: KardexEntry[];
  }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException(`Producto ${productId} no encontrado`);

    const movements = await this.movementRepository.find({
      where: { productId },
      order: { createdAt: 'ASC' },
    });

    let runningStock = 0;
    const kardex: KardexEntry[] = movements.map((m) => {
      const before = runningStock;
      runningStock += m.type === MovementType.IN ? m.quantity : -m.quantity;
      return {
        date:        m.createdAt,
        type:        m.type,
        quantity:    m.quantity,
        reason:      m.reason ?? '—',
        stockBefore: before,
        stockAfter:  runningStock,
      };
    });

    return {
      product,
      currentStock: product.stock,
      movements: kardex.reverse(), // más reciente primero
    };
  }

  // ─── Resumen de stock actual ──────────────────────────────
  async getStockSummary(): Promise<{
    totalProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    products: Product[];
  }> {
    const products = await this.productRepository.find({
      where: { isActive: true },
      relations: ['category'],
      order: { stock: 'ASC' },
    });

    return {
      totalProducts:      products.length,
      lowStockProducts:   products.filter(p => p.stock > 0 && p.stock <= 10).length,
      outOfStockProducts: products.filter(p => p.stock === 0).length,
      products,
    };
  }
}