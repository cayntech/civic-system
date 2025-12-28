/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable prettier/prettier */
import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { MailConfig } from '../schemas/mail-config.schema';

export const CreateMailConfigPolicy = createPolicyHandler(
  Action.Create,
  MailConfig.name,
);

export const ReadMailConfigPolicy = createPolicyHandler(
  Action.Read,
  MailConfig.name,
);

export const UpdateMailConfigPolicy = createPolicyHandler(
  Action.Update,
  MailConfig.name,
);

export const DeleteMailConfigPolicy = createPolicyHandler(
  Action.Delete,
  MailConfig.name,
);

export const ManageMailConfigPolicy = createPolicyHandler(
  Action.Manage,
  MailConfig.name,
);
