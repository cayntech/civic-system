import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsEnum,
  IsBoolean,
  IsOptional,
  IsNotEmpty,
  IsArray,
  ArrayMinSize,
} from 'class-validator';
import { MailAction, MailEncryption } from '../enums/mail-actions.enum';

export class CreateMailConfigDto {
  @ApiProperty({ description: 'Name of the mail configuration' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Sender name' })
  @IsString()
  @IsNotEmpty()
  fromName: string;

  @ApiProperty({ description: 'Sender email address' })
  @IsString()
  fromEmail: string;

  @ApiProperty({ description: 'SMTP host' })
  @IsString()
  @IsNotEmpty()
  host: string;

  @ApiProperty({ description: 'SMTP port' })
  @IsNumber()
  @IsNotEmpty()
  port: number;

  @ApiProperty({ description: 'SMTP username' })
  @IsString()
  @IsNotEmpty()
  user: string;

  @ApiProperty({ description: 'SMTP password' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiProperty({ description: 'Mail Sender Config', type: Boolean })
  @IsBoolean()
  @IsNotEmpty()
  secure: boolean;

  @ApiProperty({
    description: 'Whether the configuration is active',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'Allowed mail actions',
    enum: MailAction,
    isArray: true,
    example: [MailAction.WELCOME_MESSAGE, MailAction.RESET_PASSWORD],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one allowed action is required' })
  @IsEnum(MailAction, {
    each: true,
    message: `Each action must be one of: ${Object.values(MailAction).join(', ')}`,
  })
  allowedActions: MailAction[];
}
