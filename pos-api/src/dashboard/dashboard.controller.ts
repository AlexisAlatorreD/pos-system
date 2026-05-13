import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard }   from '../common/guards/roles.guard';
import { Roles }        from '../common/decorators/roles.decorator';
import { UserRole }     from '../users/entities/user.entity';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MODERATOR)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  @ApiOperation({ summary: 'Métricas generales del sistema' })
  getMetrics() {
    return this.dashboardService.getMetrics();
  }

  @Get('sales-last-7-days')
  @ApiOperation({ summary: 'Ventas de los últimos 7 días' })
  getSalesLast7Days() {
    return this.dashboardService.getSalesLast7Days();
  }

  @Get('sales-last-6-months')
  @ApiOperation({ summary: 'Ventas de los últimos 6 meses' })
  getSalesLast6Months() {
    return this.dashboardService.getSalesLast6Months();
  }

  @Get('top-products')
  @ApiOperation({ summary: 'Top 10 productos más vendidos' })
  getTopProducts() {
    return this.dashboardService.getTopProducts();
  }

  @Get('low-stock')
  @ApiOperation({ summary: 'Productos con stock bajo o sin stock' })
  getLowStock() {
    return this.dashboardService.getLowStockProducts();
  }

  @Get('sales-by-hour')
  @ApiOperation({ summary: 'Ventas por hora del día actual' })
  getSalesByHour() {
    return this.dashboardService.getSalesByHourToday();
  }
}