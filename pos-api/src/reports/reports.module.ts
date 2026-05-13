import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale }       from '../sales/entities/sale.entity';
import { SaleDetail } from '../sales/entities/sale-detail.entity';
import { Product }    from '../products/entities/product.entity';
import { ReportsService }    from './reports.service';
import { ReportsController } from './reports.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Sale, SaleDetail, Product])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}