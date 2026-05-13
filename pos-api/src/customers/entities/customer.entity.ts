import {
    Entity, PrimaryGeneratedColumn, Column,
    CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
    OneToMany,
} from 'typeorm';
import { Sale } from '../../sales/entities/sale.entity';

@Entity('customers')
export class Customer {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ length: 120 })
    name!: string;

    @Column({ length: 20, nullable: true })
    phone!: string;

    @Column({ unique: true, nullable: true, length: 150 })
    email!: string;

    @Column({ nullable: true, length: 255 })
    address!: string;

    @Column({ default: true })
    isActive!: boolean;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt!: Date;

    @OneToMany(() => Sale, (sale) => sale.customer)
    sales!: Sale[];
}