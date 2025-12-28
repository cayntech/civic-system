/* eslint-disable prettier/prettier */

import { createMongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { AbilityRule, AppAbility, AppRawRule } from './types/ability.types';

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: { role: { ability: AbilityRule[] } }): AppAbility {
    const { role } = user;

    const transformedAbilities: AppRawRule[] = role?.ability?.map(
      (ability) => ({
        action: ability.action,
        subject: ability.subject,
        ...(ability.fields?.length ? { fields: ability.fields } : {}),
        ...(ability.condition ? { condition: ability.condition } : {}),
      }),
    );

    return createMongoAbility(transformedAbilities);
  }
}
