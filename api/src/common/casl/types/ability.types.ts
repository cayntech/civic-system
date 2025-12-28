import { MongoAbility, SubjectRawRule, MongoQuery } from '@casl/ability';
import { Action } from '../../../constants/roles.enum';

export interface AbilityRule {
  action: Action | Action[];
  subject: string;
  fields?: string[];
  condition?: {
    own?: boolean;
    [key: string]: any;
  };
}

export interface UserWithRole {
  role: {
    ability: AbilityRule[];
  };
}

export type AppAbility = MongoAbility<[Action, string]>;
export type AppRawRule = SubjectRawRule<Action, string, MongoQuery>;
