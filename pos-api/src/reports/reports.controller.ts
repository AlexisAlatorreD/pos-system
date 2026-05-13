import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard }   from '../common/guards/roles.guard';
import { Roles }        from '../common/decorators/roles.decorator';
import { UserRole }     from '../users/entities/user.entity';

class ReportQueryDto {
  @IsOptional() @IsString() dateFrom?: string;
  @IsOptional() @IsString() dateTo?: string;
}

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MODERATOR)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales')
  @ApiOperation({ summary: 'Reporte de ventas por rango de fechas' })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo',   required: false })
  getSales(@Query() query: ReportQueryDto) {
    return this.reportsService.getSalesReport(query);
  }

  @Get('top-products')
  @ApiOperation({ summary: 'Reporte de productos más vendidos' })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo',   required: false })
  getTopProducts(@Query() query: ReportQueryDto) {
    return this.reportsService.getTopProductsReport(query);
  }

  @Get('inventory')
  @ApiOperation({ summary: 'Reporte de inventario actual con valor total' })
  getInventory() {
    return this.reportsService.getInventoryReport();
  }
}