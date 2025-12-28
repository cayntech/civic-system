import { ForbiddenError } from '@casl/ability';

type Actions = 'manage' | 'create' | 'read' | 'update' | 'delete';
type Subjects = 'all' | 'User' | 'Role' | 'Course' | string;

export interface AppAbility {
  can(action: Actions, subject: Subjects): boolean;
  cannot(action: Actions, subject: Subjects): boolean;
}

export function createAbilityForUser(abilities: any[]): AppAbility {
  const rules = new Map<string, Set<string>>();

  // Process abilities
  abilities.forEach(({ action, subject }) => {
    if (action === 'manage' && subject === 'all') {
      // Admin has all permissions
      rules.set('all', new Set(['manage']));
    } else {
      const subjects = rules.get(subject) || new Set();
      subjects.add(action);
      rules.set(subject, subjects);
    }
  });

  return {
    can(action: Actions, subject: Subjects): boolean {
      // Admin check
      if (rules.has('all') && rules.get('all')!.has('manage')) {
        return true;
      }

      // Specific permission check
      const subjectPermissions = rules.get(subject);
      return subjectPermissions ? subjectPermissions.has(action) : false;
    },

    cannot(action: Actions, subject: Subjects): boolean {
      return !this.can(action, subject);
    },
  };
}
