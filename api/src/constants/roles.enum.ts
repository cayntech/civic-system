import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export enum Action {
  Manage = 'manage',
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
  Execute = 'execute',
  Cancel = 'cancel',
  Process = 'process',
  MarkAsPaid = 'markAsPaid',
  Complete = 'complete',
}

export const ROLES_KEY = 'roles';
export const ABILITIES_KEY = 'abilities';
