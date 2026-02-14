import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsArray, IsString, IsDateString, IsInt, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class CampaignReportFilterDto {
    @ApiPropertyOptional({ type: [String], description: 'Filter by status' })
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

export class CampaignSummaryDto {
    @ApiProperty()
    totalCampaigns: number;

    @ApiProperty()
    activeCampaigns: number;

    @ApiProperty()
    completedCampaigns: number;

    @ApiProperty()
    draftCampaigns: number;

    @ApiProperty({ type: [Object] })
    byStatus: Array<{ status: string; count: number; percentage: number }>;
}

export class CampaignReportResponseDto {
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

    @ApiProperty({ type: CampaignSummaryDto })
    summary: CampaignSummaryDto;
}
