import { ApiProperty } from '@nestjs/swagger';
import { Action } from '../../constants/roles.enum';

export class PermissionDto {
  @ApiProperty({
    example: 'read',
    description: 'The action to be performed',
    oneOf: [
      { type: 'string', enum: Object.values(Action) },
      { type: 'array', items: { type: 'string', enum: Object.values(Action) } },
    ],
  })
  action: Action | Action[];

  @ApiProperty({
    example: 'Course',
    description: 'The subject of the action',
  })
  subject: string;
}
