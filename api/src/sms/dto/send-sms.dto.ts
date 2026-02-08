import { IsString, IsNotEmpty, IsOptional, Length, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum HormuudApiType {
  BASIC = 'basic',
  BEARER = 'bearer',
}

export class SendSmsDto {
  @ApiProperty({
    example: '+252611234567',
    description: 'Phone number to send SMS to',
  })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({
    example: 'Hello, this is a test message',
    description: 'SMS message content',
    minLength: 1,
    maxLength: 160,
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 160, { message: 'Message must be between 1 and 160 characters' })
  message: string;

  @ApiProperty({
    example: 'custom-ref-123',
    description: 'Custom reference ID for tracking',
    required: false,
  })
  @IsString()
  @IsOptional()
  refId?: string;

  @ApiProperty({
    enum: HormuudApiType,
    example: HormuudApiType.BASIC,
    description: 'Type of Hormuud API to use (basic or bearer)',
    required: false,
    default: HormuudApiType.BASIC,
  })
  @IsEnum(HormuudApiType)
  @IsOptional()
  apiType?: HormuudApiType = HormuudApiType.BASIC;
}
