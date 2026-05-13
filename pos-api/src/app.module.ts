import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthModule }      from './auth/auth.module';
import { UsersModule }     from './users/users.module';
import { ProductsModule }  from './products/products.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule }     from './sales/sales.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule }   from './reports/reports.module';

// Entidades explícitas — evita problemas de glob en Docker
import { User }              from './users/entities/user.entity';
import { Customer }          from './customers/entities/customer.entity';
import { Category }          from './products/entities/category.entity';
import { Product }           from './products/entities/product.entity';
import { InventoryMovement } from './inventory/entities/inventory-movement.entity';
import { Sale }              from './sales/entities/sale.entity';
import { SaleDetail }        from './sales/entities/sale-detail.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),

    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host:     configService.get('DB_HOST'),
        port:     configService.get<number>('DB_PORT'),
        username: configService.get('DB_USER'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_NAME'),

        // Entidades explícitas en lugar de glob
        entities: [
          User, Customer, Category, Product,
          InventoryMovement, Sale, SaleDetail,
        ],

        // Migraciones apuntan al compilado
        migrations: ['dist/database/migrations/*.js'],

        synchronize: false,
        logging: configService.get('NODE_ENV') === 'development',
      }),
      inject: [ConfigService],
    }),

    AuthModule,
    UsersModule,
    ProductsModule,
    InventoryModule,
    SalesModule,
    DashboardModule,
    ReportsModule,
  ],
})
export class AppModule {}