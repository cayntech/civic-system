import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { SmsProvider } from '../schemas/sms-provider.schema';

export const CreateSmsProviderPolicy = createPolicyHandler(
  Action.Create,
  SmsProvider.name,
);

export const ReadSmsProviderPolicy = createPolicyHandler(
  Action.Read,
  SmsProvider.name,
);

export const UpdateSmsProviderPolicy = createPolicyHandler(
  Action.Update,
  SmsProvider.name,
);

export const DeleteSmsProviderPolicy = createPolicyHandler(
  Action.Delete,
  SmsProvider.name,
);

export const ManageSmsProviderPolicy = createPolicyHandler(
  Action.Manage,
  SmsProvider.name,
);
