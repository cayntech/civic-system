import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsArray, IsString, IsDateString, IsInt, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class SmsReportFilterDto {
    @ApiPropertyOptional({ type: [String], description: 'Filter by Campaign IDs' })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
    campaigns?: string[];

    @ApiPropertyOptional({ type: [String], description: 'Filter by Delivery Status' })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
    status?: string[];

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

export class SmsSummaryDto {
    @ApiProperty()
    totalMessages: number;

    @ApiProperty()
    deliveredCount: number;

    @ApiProperty()
    failedCount: number;

    @ApiProperty()
    sentCount: number;

    @ApiProperty()
    pendingCount: number;

    @ApiProperty()
    deliveryRate: number;

    @ApiProperty({ type: [Object] })
    byCampaign: Array<{ campaignId: string; campaignName: string; count: number; deliveryRate: number }>;
}

export class SmsReportResponseDto {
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

    @ApiProperty({ type: SmsSummaryDto })
    summary: SmsSummaryDto;
}
