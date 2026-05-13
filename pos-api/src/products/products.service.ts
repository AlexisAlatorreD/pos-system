import {
  Injectable, NotFoundException,
  ConflictException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CategoriesService } from './categories.service';
import { CreateProductDto, UpdateProductDto, QueryProductDto } from './dto';
import { PaginatedResult } from '../users/users.service';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly categoriesService: CategoriesService,
  ) {}

  // ─── Crear ──────────────────────────────────────────────────
  async create(dto: CreateProductDto): Promise<Product> {
    // Verifica que la categoría exista
    await this.categoriesService.findOne(dto.categoryId);

    if (dto.barcode) {
      const exists = await this.productRepository.findOne({
        where: { barcode: dto.barcode },
      });
      if (exists) throw new ConflictException(`El código de barras ${dto.barcode} ya está registrado`);
    }

    const product = this.productRepository.create(dto);
    return this.productRepository.save(product);
  }

  // ─── Listar con filtros y paginación ─────────────────────────
  async findAll(query: QueryProductDto): Promise<PaginatedResult<Product>> {
    const { search, categoryId, isActive, lowStock, page = 1, limit = 10 } = query;

    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    if (search) {
      qb.andWhere(
        '(product.name ILIKE :search OR product.barcode ILIKE :search)',
        { search: `%${search}%` },
      );
    }
    if (categoryId) qb.andWhere('product.categoryId = :categoryId', { categoryId });
    if (isActive !== undefined) qb.andWhere('product.isActive = :isActive', { isActive });
    if (lowStock)  qb.andWhere('product.stock <= :threshold', { threshold: 10 });

    qb.orderBy('product.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    return { data, total, page, lastPage: Math.ceil(total / limit) };
  }

  // ─── Buscar por barcode (para el POS) ────────────────────────
  async findByBarcode(search: string): Promise<Product> {
  const product = await this.productRepository.findOne({
    where: [
      { barcode: search, isActive: true },
      { name: ILike(`%${search}%`), isActive: true },
    ],
    relations: ['category'],
  });

  if (!product) {
    throw new NotFoundException(
      `Producto ${search} no encontrado`,
    );
  }

  return product;
}

  // ─── Obtener uno ─────────────────────────────────────────────
  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!product) throw new NotFoundException(`Producto ${id} no encontrado`);
    return product;
  }

  // ─── Actualizar ──────────────────────────────────────────────
  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    if (dto.categoryId && dto.categoryId !== product.categoryId) {
      await this.categoriesService.findOne(dto.categoryId);
    }

    if (dto.barcode && dto.barcode !== product.barcode) {
      const exists = await this.productRepository.findOne({
        where: { barcode: dto.barcode },
      });
      if (exists) throw new ConflictException(`El barcode ${dto.barcode} ya existe`);
    }

    Object.assign(product, dto);
    return this.productRepository.save(product);
  }

  // ─── Actualizar stock directamente (uso interno) ──────────────
  async updateStock(id: string, quantity: number): Promise<void> {
    const product = await this.findOne(id);
    const newStock = product.stock + quantity;

    if (newStock < 0) {
      throw new BadRequestException(
        `Stock insuficiente para "${product.name}". Disponible: ${product.stock}`,
      );
    }

    await this.productRepository.update(id, { stock: newStock });
  }

  // ─── Soft delete ─────────────────────────────────────────────
  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.softRemove(product);
  }
}