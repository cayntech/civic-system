import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';
import { Types } from 'mongoose';

export class ChangeRoleDto {
  @ApiProperty({
    description: 'The ID of the new role',
    example: '507f1f77bcf86cd799439011',
  })
  @IsMongoId()
  roleId: Types.ObjectId;
}
