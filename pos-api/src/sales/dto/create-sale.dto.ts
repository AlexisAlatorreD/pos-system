import {
  IsUUID, IsOptional, IsArray,
  ValidateNested, IsInt, IsPositive,
  IsString, ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SaleDetailDto {
  @ApiProperty({ example: 'uuid-producto' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @IsPositive()
  quantity!: number;
}

export class CreateSaleDto {
  @ApiPropertyOptional({ example: 'uuid-cliente' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ type: [SaleDetailDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SaleDetailDto)
  items!: SaleDetailDto[];

  @ApiPropertyOptional({ example: 'Pago en efectivo' })
  @IsOptional()
  @IsString()
  notes?: string;
}