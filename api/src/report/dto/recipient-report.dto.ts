import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsArray, IsString, IsDateString, IsInt, Min, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class RecipientReportFilterDto {
    @ApiPropertyOptional({ type: [String], description: 'Filter by Location IDs' })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
    locations?: string[];

    @ApiPropertyOptional({ type: [String], description: 'Filter by Gender' })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
    genders?: string[];

    @ApiPropertyOptional({ description: 'Filter by active status' })
    @IsOptional()
    @Transform(({ value }) => value === 'true')
    @IsBoolean()
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'Start date (ISO 8601)' })
    @IsOptional()
    @IsDateString()
    startDate?: string;

    @ApiPropertyOptional({ description: 'End date (ISO 8601)' })
    @IsOptional()
    @IsDateString()
    endDate?: string;

    @ApiPropertyOptional({ description: 'Page number', default: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    @ApiPropertyOptional({ description: 'Items per page', default: 10 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    limit?: number = 10;
}

export class RecipientSummaryDto {
    @ApiProperty()
    totalRecipients: number;

    @ApiProperty()
    activeRecipients: number;

    @ApiProperty()
    optedOutCount: number;

    @ApiProperty({ type: [Object] })
    byLocation: Array<{ locationId: string; locationName: string; count: number }>;

    @ApiProperty({ type: [Object] })
    byGender: Array<{ gender: string; count: number; percentage: number }>;
}

export class RecipientReportResponseDto {
    @ApiProperty()
    totalCount: number;

    @ApiProperty()
    page: number;

    @ApiProperty()
    limit: number;

    @ApiProperty()
    totalPages: number;

    @ApiProperty({ type: [Object] })
    data: any[];

    @ApiProperty({ type: RecipientSummaryDto })
    summary: RecipientSummaryDto;
}
