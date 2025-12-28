import { Action } from '../../constants/roles.enum';

export interface Permission {
  action: Action | Action[];
  subject: string;
  condition?: {
    own?: boolean;
    [key: string]: any;
  };
}

// Helper function to create read permissions for a subject
const createReadPermissions = (subject: string, hasOwn = true) => {
  const permissions: any[] = [];
  permissions.push({ action: Action.Read, subject, condition: undefined }); // Read (Global)
  if (hasOwn) {
    permissions.push({
      action: Action.Read,
      subject,
      condition: { own: true },
    }); // Read (Own)
  }
  return permissions;
};

// Helper function to create full CRUD permissions for a subject
const createFullCrudPermissions = (subject: string) => [
  ...createReadPermissions(subject),
  { action: Action.Create, subject },
  { action: Action.Update, subject },
  { action: Action.Delete, subject },
];

export const AVAILABLE_PERMISSIONS: Permission[] = [
  // Dashboard - read only (global)
  { action: Action.Read, subject: 'Dashboard' },

  // Student - full CRUD with separate read permissions
  ...createFullCrudPermissions('Student'),

  // User - full CRUD with separate read permissions
  ...createFullCrudPermissions('User'),

  // Instructor - full CRUD with separate read permissions
  ...createFullCrudPermissions('Instructor'),

  // Curriculum - full CRUD with separate read permissions
  ...createFullCrudPermissions('Curriculum'),

  // Level - full CRUD with separate read permissions
  ...createFullCrudPermissions('Level'),

  // Class - full CRUD with separate read permissions
  ...createFullCrudPermissions('Class'),

  // Subject - full CRUD with separate read permissions
  ...createFullCrudPermissions('Subject'),

  // Chapter - full CRUD with separate read permissions
  ...createFullCrudPermissions('Chapter'),

  // Lesson - full CRUD with separate read permissions
  ...createFullCrudPermissions('Lesson'),

  // Quiz - full CRUD with separate read permissions
  ...createFullCrudPermissions('Quiz'),

  // NationalExam - full CRUD with separate read permissions
  ...createFullCrudPermissions('NationalExam'),

  // Book - full CRUD with separate read permissions
  ...createFullCrudPermissions('Book'),

  // Review - read and update only with separate read permissions
  ...createReadPermissions('Review', false),
  { action: Action.Update, subject: 'Review' },

  // Role - full CRUD with separate read permissions
  ...createFullCrudPermissions('Role'),

  // Media - full CRUD with separate read permissions
  ...createFullCrudPermissions('Media'),

  // Order - full CRUD with separate read permissions
  ...createFullCrudPermissions('Order'),
  { action: Action.Process, subject: 'Order' },
  { action: Action.MarkAsPaid, subject: 'Order' },
  { action: Action.Complete, subject: 'Order' },
  { action: Action.Cancel, subject: 'Order' },

  // Enrollment - full CRUD with separate read permissions
  ...createFullCrudPermissions('Enrollment'),

  // Payment - full CRUD with separate read permissions
  ...createFullCrudPermissions('Payment'),

  // Settings - read only (global)
  { action: Action.Read, subject: 'Settings' },

  // PaymentMethod - manage only
  { action: Action.Manage, subject: 'PaymentMethod' },

  // AppSetting - manage only
  { action: Action.Manage, subject: 'MobileSetting' },

  // SmsSetting - manage only
  { action: Action.Manage, subject: 'SmsSetting' },
];
