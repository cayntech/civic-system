import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { SmsDeliveryLog } from '../schemas/sms-delivery-log.schema';

export const ReadSmsDeliveryLogPolicy = createPolicyHandler(Action.Read, SmsDeliveryLog.name);
export const DeleteSmsDeliveryLogPolicy = createPolicyHandler(Action.Delete, SmsDeliveryLog.name);
export const ManageSmsDeliveryLogPolicy = createPolicyHandler(Action.Manage, SmsDeliveryLog.name);
