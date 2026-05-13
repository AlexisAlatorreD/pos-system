import {
  Controller, Get, Post, Body,
  Param, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { CreateMovementDto, QueryMovementDto } from './dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard }   from '../common/guards/roles.guard';
import { Roles }        from '../common/decorators/roles.decorator';
import { GetUser }      from '../common/decorators/get-user.decorator';
import { UserRole, User } from '../users/entities/user.entity';

@ApiTags('Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post('movements')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiOperation({ summary: 'Registrar movimiento de inventario (IN/OUT)' })
  createMovement(
    @Body() dto: CreateMovementDto,
    @GetUser() user: User,
  ) {
    return this.inventoryService.createMovement(dto, user.id);
  }

  @Get('movements')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiOperation({ summary: 'Listar movimientos con filtros' })
  findAll(@Query() query: QueryMovementDto) {
    return this.inventoryService.findAll(query);
  }

  @Get('kardex/:productId')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiOperation({ summary: 'Kardex de un producto' })
  getKardex(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.inventoryService.getKardex(productId);
  }

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiOperation({ summary: 'Resumen de stock actual' })
  getStockSummary() {
    return this.inventoryService.getStockSummary();
  }
}