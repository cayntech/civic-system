import { IPolicyHandler } from '../guards/policy.guard';
import { Action } from '../../../constants/roles.enum';
import { AppAbility } from '../types/ability.types';
import { Logger } from '@nestjs/common';

export class BasePolicyHandler implements IPolicyHandler {
  constructor(
    protected readonly action: Action,
    protected readonly subject: string,
  ) {}

  handle(ability: AppAbility): boolean {
    Logger.debug(
      `Checking policy: ${this.action} ${this.subject} : ${ability.can(
        this.action,
        this.subject,
      )}`,
      BasePolicyHandler.name,
    );

    if (!ability) {
      return false;
    }
    return ability.can(this.action, this.subject);
  }
}

export function createPolicyHandler(
  action: Action,
  subject: string,
): IPolicyHandler {
  return new BasePolicyHandler(action, subject);
}
