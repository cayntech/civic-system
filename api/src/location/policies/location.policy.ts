import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { Location } from '../schemas/location.schema';

export const CreateLocationPolicy = createPolicyHandler(Action.Create, Location.name);
export const ReadLocationPolicy = createPolicyHandler(Action.Read, Location.name);
export const UpdateLocationPolicy = createPolicyHandler(Action.Update, Location.name);
export const DeleteLocationPolicy = createPolicyHandler(Action.Delete, Location.name);
export const ManageLocationPolicy = createPolicyHandler(Action.Manage, Location.name);
