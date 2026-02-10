import { IsBoolean, IsDateString, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SmsMessageType } from '../enums/sms-message-type.enum';

export class CreateSmsMessageDto {
    @ApiProperty({ example: '507f1f77bcf86cd799439011' })
    @IsNotEmpty()
    @IsMongoId()
    campaign: string;

    @ApiProperty({ example: 'Hello, this is an important update.' })
    @IsNotEmpty()
    @IsString()
    content: string;

    @ApiProperty({ enum: SmsMessageType })
    @IsNotEmpty()
    @IsEnum(SmsMessageType)
    messageType: SmsMessageType;

    @ApiProperty({ required: false, example: '2026-02-10T13:57:28Z' })
    @IsOptional()
    @IsString()
    scheduledAt?: string;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
