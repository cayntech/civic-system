import { Action } from '../../constants';
import { createPolicyHandler } from '../../common/casl/policies/base.policy';

export const ReadReportPolicy = createPolicyHandler(Action.Read, 'Report');
export const ManageReportPolicy = createPolicyHandler(Action.Manage, 'Report');
