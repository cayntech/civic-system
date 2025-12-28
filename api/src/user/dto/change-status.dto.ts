import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export class UserChangeStatusDto {
  @ApiProperty({
    enum: ['active', 'inactive', 'suspended'],
    description: 'The new status for the user',
  })
  @IsEnum(['active', 'inactive', 'suspended'])
  status: string;
}
