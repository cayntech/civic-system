import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { Recipient } from '../schemas/recipient.schema';

export const CreateRecipientPolicy = createPolicyHandler(Action.Create, Recipient.name);

export const ReadRecipientPolicy = createPolicyHandler(Action.Read, Recipient.name);

export const UpdateRecipientPolicy = createPolicyHandler(Action.Update, Recipient.name);

export const DeleteRecipientPolicy = createPolicyHandler(Action.Delete, Recipient.name);

export const ManageRecipientPolicy = createPolicyHandler(Action.Manage, Recipient.name);
