/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable prettier/prettier */
import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { Role } from '../schemas/role.schema';

export const CreateRolePolicy = createPolicyHandler(Action.Create, Role.name);

export const ReadRolePolicy = createPolicyHandler(Action.Read, Role.name);

export const UpdateRolePolicy = createPolicyHandler(Action.Update, Role.name);

export const DeleteRolePolicy = createPolicyHandler(Action.Delete, Role.name);

export const ManageRolePolicy = createPolicyHandler(Action.Manage, Role.name);
