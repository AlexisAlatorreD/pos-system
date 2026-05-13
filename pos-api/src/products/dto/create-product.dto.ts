import {
  IsString, MinLength, IsOptional,
  IsNumber, IsPositive, IsUUID, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'Coca-Cola 600ml' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiPropertyOptional({ example: '7501055300227' })
  @IsOptional()
  @IsString()
  barcode?: string;

  @ApiPropertyOptional({ example: 'Refresco de cola 600ml' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 18.50 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  price!: number;

  @ApiPropertyOptional({ example: 100, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 'uuid-de-categoria' })
  @IsUUID()
  categoryId!: string;
}