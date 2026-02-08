import { createPolicyHandler } from '../../common/casl/policies/base.policy';
import { Action } from '../../constants/roles.enum';
import { AutoReplyRule } from '../schemas/auto-reply-rule.schema';

export const CreateAutoReplyRulePolicy = createPolicyHandler(Action.Create, AutoReplyRule.name);
export const ReadAutoReplyRulePolicy = createPolicyHandler(Action.Read, AutoReplyRule.name);
export const UpdateAutoReplyRulePolicy = createPolicyHandler(Action.Update, AutoReplyRule.name);
export const DeleteAutoReplyRulePolicy = createPolicyHandler(Action.Delete, AutoReplyRule.name);
export const ManageAutoReplyRulePolicy = createPolicyHandler(Action.Manage, AutoReplyRule.name);
