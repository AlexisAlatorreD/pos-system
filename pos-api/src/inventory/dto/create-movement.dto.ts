import {
  IsUUID, IsEnum, IsInt,
  IsPositive, IsOptional, IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MovementType } from '../entities/inventory-movement.entity';

export class CreateMovementDto {
  @ApiProperty({ example: 'uuid-del-producto' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ enum: MovementType, example: MovementType.IN })
  @IsEnum(MovementType)
  type!: MovementType;

  @ApiProperty({ example: 50 })
  @IsInt()
  @IsPositive()
  quantity!: number;

  @ApiPropertyOptional({ example: 'Compra a proveedor XYZ' })
  @IsOptional()
  @IsString()
  reason?: string;
}