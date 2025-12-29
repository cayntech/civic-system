import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCampaignDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsDateString()
    startDate: Date;

    @ApiProperty()
    @IsNotEmpty()
    @IsDateString()
    endDate: Date;

    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    targetAudienceSize: number;

    @ApiProperty({ enum: ['active', 'inactive', 'paused', 'completed'] })
    @IsOptional()
    @IsEnum(['active', 'inactive', 'paused', 'completed'])
    status?: 'active' | 'inactive' | 'paused' | 'completed';
}
