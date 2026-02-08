import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { SmsMessage } from '../schemas/sms-message.schema';

export const CreateSmsMessagePolicy = createPolicyHandler(Action.Create, SmsMessage.name);

export const ReadSmsMessagePolicy = createPolicyHandler(Action.Read, SmsMessage.name);

export const UpdateSmsMessagePolicy = createPolicyHandler(Action.Update, SmsMessage.name);

export const DeleteSmsMessagePolicy = createPolicyHandler(Action.Delete, SmsMessage.name);

export const ManageSmsMessagePolicy = createPolicyHandler(Action.Manage, SmsMessage.name);
