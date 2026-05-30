import { IsArray, IsBoolean, IsMongoId, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RecipientFilterDto {
    @ApiPropertyOptional({ example: 'Active', description: 'Active | Inactive' })
    @IsOptional()
    @IsString()
    activeStatus?: string;

    @ApiPropertyOptional({ example: 'Opted In', description: 'Opted In | Opted Out' })
    @IsOptional()
    @IsString()
    optInStatus?: string;

    @ApiPropertyOptional({ example: 'so' })
    @IsOptional()
    @IsString()
    languageCode?: string;

    @ApiPropertyOptional({ example: 'male' })
    @IsOptional()
    @IsString()
    gender?: string;
}

/**
 * Shared recipient selection used by bulk-trigger, schedule and preview.
 * Provide ONE of: recipientIds, targetAll(+location/group), or filter.
 */
export class RecipientSelectionDto {
    @ApiPropertyOptional({ type: [String], description: 'Explicit recipient ids' })
    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    recipientIds?: string[];

    @ApiPropertyOptional({ type: [String], description: 'Recipient group ids' })
    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    groups?: string[];

    @ApiPropertyOptional({ type: [String], description: 'Location ids' })
    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    locations?: string[];

    @ApiPropertyOptional({ description: 'Send to all opted-in active recipients' })
    @IsOptional()
    @IsBoolean()
    targetAll?: boolean;

    @ApiPropertyOptional({ type: RecipientFilterDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => RecipientFilterDto)
    filter?: RecipientFilterDto;
}
