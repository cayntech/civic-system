import { IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { AbilityDto } from './create-role.dto';

export class UpdateRolePermissionsDto {
  @ApiProperty({
    type: [AbilityDto],
    description: 'List of permissions to assign to the role',
    example: [
      {
        action: 'read',
        subject: 'Course',
      },
      {
        action: ['create', 'update'],
        subject: 'User',
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AbilityDto)
  ability: AbilityDto[];
}
