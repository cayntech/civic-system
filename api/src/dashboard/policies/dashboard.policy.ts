


import { Action } from '../../constants';
import { createPolicyHandler } from '../../common/casl/policies/base.policy';

export const ReadDashboardPolicy = createPolicyHandler(Action.Read, 'Dashboard'); 
