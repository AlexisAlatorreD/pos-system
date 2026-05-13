import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
  ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { Category } from './category.entity';
import { InventoryMovement } from '../../inventory/entities/inventory-movement.entity';
import { SaleDetail } from '../../sales/entities/sale-detail.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 150 })
  name!: string;

  @Column({ unique: true, nullable: true, length: 100 })
  barcode!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: number;

  @Column({ type: 'int', default: 0 })
  stock!: number;

  @Column({ nullable: true, length: 255 })
  imageUrl!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ type: 'uuid' })
  categoryId!: string;

  @ManyToOne(() => Category, (category) => category.products, { eager: true })
  @JoinColumn({ name: 'categoryId' })
  category!: Category;

  @OneToMany(() => InventoryMovement, (inv) => inv.product)
  inventoryMovements!: InventoryMovement[];

  @OneToMany(() => SaleDetail, (detail) => detail.product)
  saleDetails!: SaleDetail[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt!: Date;
}