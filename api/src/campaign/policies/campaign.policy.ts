import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { Campaign } from '../schemas/campaign.schema';

export const CreateCampaignPolicy = createPolicyHandler(Action.Create, Campaign.name);

export const ReadCampaignPolicy = createPolicyHandler(Action.Read, Campaign.name);

export const UpdateCampaignPolicy = createPolicyHandler(Action.Update, Campaign.name);

export const DeleteCampaignPolicy = createPolicyHandler(Action.Delete, Campaign.name);

export const ManageCampaignPolicy = createPolicyHandler(Action.Manage, Campaign.name);
