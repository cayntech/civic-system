import { Action } from '../../constants';
import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { User } from '../schemas/user.schema';

export const CreateUserPolicy = createPolicyHandler(Action.Create, User.name);

export const ReadUserPolicy = createPolicyHandler(Action.Read, User.name);

export const UpdateUserPolicy = createPolicyHandler(Action.Update, User.name);

export const DeleteUserPolicy = createPolicyHandler(Action.Delete, User.name);

export const ManageUserPolicy = createPolicyHandler(Action.Manage, User.name);
