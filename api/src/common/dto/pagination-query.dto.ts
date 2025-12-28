import {
  IsOptional,
  IsNumber,
  Min,
  IsString,
  IsArray,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class SearchQueryDto {
  @ApiPropertyOptional({ description: 'Search keyword' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: 'Fields to search in', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fields?: string[];
}

export class PopulateDto {
  @ApiPropertyOptional({ description: 'Path to populate' })
  @IsString()
  path: string;

  @ApiPropertyOptional({ description: 'Fields to select' })
  @IsOptional()
  @IsString()
  select?: string;

  @ApiPropertyOptional({ description: 'Population direction' })
  @IsOptional()
  @IsString()
  dir?: string;

  @ApiPropertyOptional({ description: 'Nested populate options' })
  @IsOptional()
  @ValidateNested()
  @Type(() => PopulateDto)
  populate?: PopulateDto | PopulateDto[];
}

export class PaginationOptionsDto {
  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Sort options' })
  @IsOptional()
  @IsObject()
  sort?: Record<string, 1 | -1>;

  @ApiPropertyOptional({
    description: 'Population options',
    type: [PopulateDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PopulateDto)
  populate?: PopulateDto[];
}

export class PaginationQueryDto {
  @ApiPropertyOptional({ type: () => PaginationOptionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PaginationOptionsDto)
  options?: PaginationOptionsDto;

  @ApiPropertyOptional({ type: () => SearchQueryDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SearchQueryDto)
  search?: SearchQueryDto;

  @ApiPropertyOptional({ description: 'Query filters' })
  @IsOptional()
  @IsObject()
  query?: Record<string, any>;
}
