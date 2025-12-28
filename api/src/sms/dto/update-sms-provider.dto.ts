import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSmsProviderDto {
  @ApiProperty({
    example: 'active',
    description: 'The status of the SMS provider',
    enum: ['active', 'inactive'],
  })
  @IsOptional()
  @IsEnum(['active', 'inactive'])
  status?: string;

  @ApiProperty({
    example: {
      username: 'your-username',
      password: 'your-password',
    },
    description: 'The parameters/credentials for the SMS provider',
  })
  @IsOptional()
  @IsObject()
  parameters?: Record<string, any>;
}
