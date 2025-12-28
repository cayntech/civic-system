/* eslint-disable prettier/prettier */
import { IsString, IsOptional, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class GlobalSearchDto {
  @ApiProperty({
    description: 'Search query string',
    example: 'mathematics',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @Transform(({ value }) => value?.trim())
  q: string;

  @ApiPropertyOptional({
    description: 'Limit per entity type',
    example: 10,
    minimum: 1,
    maximum: 50,
    default: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  @Transform(({ value }) => parseInt(value))
  limit_per_type?: number = 10;
}

export class EntitySearchDto {
  @ApiProperty({
    description: 'Search query string',
    example: 'mathematics',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @Transform(({ value }) => value?.trim())
  q: string;

  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Transform(({ value }) => parseInt(value))
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 15,
    minimum: 1,
    maximum: 100,
    default: 15,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Transform(({ value }) => parseInt(value))
  per_page?: number = 15;
}
