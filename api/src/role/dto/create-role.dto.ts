import {
  IsString,
  IsArray,
  IsEnum,
  IsNotEmpty,
  ValidateNested,
  ArrayMinSize,
  IsOptional,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from '../../constants/roles.enum';
import { ValidateIf } from 'class-validator';

export class AbilityDto {
  @ApiProperty({
    example: 'read',
    description: 'The action to be performed',
    oneOf: [
      { type: 'string', enum: Object.values(Action) },
      { type: 'array', items: { type: 'string', enum: Object.values(Action) } },
    ],
  })
  @IsNotEmpty()
  @ValidateIf((o) => typeof o.action === 'string')
  @IsEnum(Action)
  @ValidateIf((o) => Array.isArray(o.action))
  @IsArray()
  @IsEnum(Action, { each: true })
  action: Action | Action[];

  @ApiProperty({
    example: 'course',
    description: 'The subject of the action',
  })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({
    example: 'You can only access the courses you are enrolled in.',
    description: 'The reason for this permission',
  })
  @IsOptional()
  reason: string;

  @ApiProperty({
    example: { own: true },
    description:
      'Condition for the permission (e.g., { own: true } for read own)',
    required: false,
  })
  @IsOptional()
  @IsObject()
  condition?: {
    own?: boolean;
    [key: string]: any;
  };
}

export class CreateRoleDto {
  @ApiProperty({
    example: 'Student',
    description: 'The name of the role',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    type: [AbilityDto],
    description: 'List of permissions',
    example: [
      {
        action: 'read',
        subject: 'course',
        reason: 'You can only access the courses you are enrolled in.',
      },
    ],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(0)
  @ValidateNested({ each: true })
  @Type(() => AbilityDto)
  ability?: AbilityDto[];

  @ApiProperty({
    enum: ['active', 'inactive'],
    default: 'active',
    description: 'Role status',
  })
  @IsOptional()
  @IsString()
  status?: string;
}
