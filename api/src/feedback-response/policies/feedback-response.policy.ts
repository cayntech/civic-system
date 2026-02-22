import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { FeedbackResponse } from '../schemas/feedback-response.schema';

export const ReadFeedbackResponsePolicy = createPolicyHandler(Action.Read, FeedbackResponse.name);
export const DeleteFeedbackResponsePolicy = createPolicyHandler(Action.Delete, FeedbackResponse.name);
export const ManageFeedbackResponsePolicy = createPolicyHandler(Action.Manage, FeedbackResponse.name);
