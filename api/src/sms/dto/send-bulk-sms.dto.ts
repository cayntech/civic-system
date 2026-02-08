import { IsString, IsNotEmpty, IsArray, ArrayMinSize, ArrayMaxSize, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { HormuudApiType } from './send-sms.dto';

export class SendBulkSmsDto {
    @ApiProperty({
        example: ['+252611234567', '+252619876543'],
        description: 'Array of phone numbers to send SMS to',
    })
    @IsArray()
    @IsString({ each: true })
    @ArrayMinSize(1)
    @ArrayMaxSize(100)
    phoneNumbers: string[];

    @ApiProperty({
        example: 'Hello, this is a bulk message',
        description: 'SMS message content',
    })
    @IsString()
    @IsNotEmpty()
    message: string;

    @ApiProperty({
        enum: HormuudApiType,
        example: HormuudApiType.BEARER,
        description: 'Type of Hormuud API to use (basic is not recommended for bulk)',
        required: false,
        default: HormuudApiType.BEARER,
    })
    @IsEnum(HormuudApiType)
    @IsOptional()
    apiType?: HormuudApiType = HormuudApiType.BEARER;
}
