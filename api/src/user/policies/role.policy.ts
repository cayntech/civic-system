
import { Action } from '../../constants';
import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Role } from '../../role/schemas/role.schema';

export const CreateRolePolicy = createPolicyHandler(Action.Create, Role.name);

export const ReadRolePolicy = createPolicyHandler(Action.Read, Role.name);

export const UpdateRolePolicy = createPolicyHandler(Action.Update, Role.name);

export const DeleteRolePolicy = createPolicyHandler(Action.Delete, Role.name);

export const ManageRolePolicy = createPolicyHandler(Action.Manage, Role.name);
