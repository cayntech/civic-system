import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { RecipientGroup } from '../schemas/recipient-group.schema';

export const CreateRecipientGroupPolicy = createPolicyHandler(Action.Create, RecipientGroup.name);

export const ReadRecipientGroupPolicy = createPolicyHandler(Action.Read, RecipientGroup.name);

export const UpdateRecipientGroupPolicy = createPolicyHandler(Action.Update, RecipientGroup.name);

export const DeleteRecipientGroupPolicy = createPolicyHandler(Action.Delete, RecipientGroup.name);

export const ManageRecipientGroupPolicy = createPolicyHandler(Action.Manage, RecipientGroup.name);
