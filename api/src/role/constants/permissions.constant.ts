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



  // User - full CRUD with separate read permissions
  ...createFullCrudPermissions('User'),


  // Role - full CRUD with separate read permissions
  ...createFullCrudPermissions('Role'),



  // Settings - read only (global)
  { action: Action.Read, subject: 'Settings' },


  // AppSetting - manage only
  { action: Action.Manage, subject: 'MobileSetting' },

  // SmsSetting - manage only
  { action: Action.Manage, subject: 'SmsSetting' },

  // Location - full CRUD
  ...createFullCrudPermissions('Location'),

  // Campaign - full CRUD
  ...createFullCrudPermissions('Campaign'),

  // SmsMessage - full CRUD (also gates triggering & scheduling via Update)
  ...createFullCrudPermissions('SmsMessage'),
];
