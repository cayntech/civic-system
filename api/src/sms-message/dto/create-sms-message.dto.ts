import { IsBoolean, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SmsMessageType } from '../enums/sms-message-type.enum';
import { SmsMessageStatus } from '../enums/sms-message-status.enum';

export class CreateSmsMessageDto {
    @ApiProperty({ example: '507f1f77bcf86cd799439011' })
    @IsNotEmpty()
    @IsMongoId()
    campaign: string;

    @ApiProperty({ example: 'Voter Registration Reminder' })
    @IsNotEmpty()
    @IsString()
    title: string;

    @ApiProperty({ example: 'Hello, this is an important update.' })
    @IsNotEmpty()
    @IsString()
    content: string;

    @ApiProperty({ enum: SmsMessageType })
    @IsNotEmpty()
    @IsEnum(SmsMessageType)
    messageType: SmsMessageType;

    @ApiProperty({ required: false, default: 'so', example: 'so' })
    @IsOptional()
    @IsString()
    languageCode?: string;

    @ApiProperty({ required: false, enum: SmsMessageStatus, default: SmsMessageStatus.DRAFT })
    @IsOptional()
    @IsEnum(SmsMessageStatus)
    status?: SmsMessageStatus;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
