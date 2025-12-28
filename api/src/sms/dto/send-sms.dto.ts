import { IsString, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
}
