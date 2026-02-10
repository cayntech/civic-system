import { IsBoolean, IsMongoId, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMessageTargetDto {
    @ApiProperty({ required: false, example: '507f1f77bcf86cd799439011' })
    @IsOptional()
    @IsMongoId()
    smsMessage?: string;

    @ApiProperty({ required: false, type: [String] })
    @IsOptional()
    @IsMongoId({ each: true })
    locations?: string[];

    @ApiProperty({ required: false, type: [String] })
    @IsOptional()
    @IsMongoId({ each: true })
    groups?: string[];

    @ApiProperty({ required: false, type: [String] })
    @IsOptional()
    @IsMongoId({ each: true })
    recipients?: string[];

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    onlyOptedIn?: boolean;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    onlyActive?: boolean;

    @ApiProperty({ required: false, default: false, description: 'Target all recipients (deletes all other targets)' })
    @IsOptional()
    @IsBoolean()
    targetAll?: boolean;
}
