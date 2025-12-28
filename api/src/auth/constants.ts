import { SetMetadata } from '@nestjs/common';
import { Action } from '../constants/roles.enum';

export const IS_PUBLIC_KEY = 'isPublic';
export const PUBLIC_ABILITIES_KEY = 'publicAbilities';

const publicAbilities = [
  { action: Action.Read, subject: 'class' },
  { action: Action.Read, subject: 'curriculum' },
  { action: Action.Read, subject: 'level' },
  { action: Action.Read, subject: 'subject' },
  { action: Action.Read, subject: 'chapter' },
];

export const Public = () => {
  return SetMetadata(IS_PUBLIC_KEY, {
    isPublic: true,
    abilities: publicAbilities,
  });
};

export const ROLES_KEY = 'roles';
export const ABILITIES_KEY = 'abilities';
