export const BULK_UPLOAD_REQUIRED_COLUMNS = [
  'phone_number',
  'language_code',
  'gender',
] as const;

export const BULK_UPLOAD_OPTIONAL_COLUMNS = [
  'name',
  'opt_in_status',
  'active_status',
] as const;

export const BULK_UPLOAD_ALL_COLUMNS = [
  ...BULK_UPLOAD_REQUIRED_COLUMNS,
  ...BULK_UPLOAD_OPTIONAL_COLUMNS,
] as const;

/** Defaults when optional columns are omitted (matches single-recipient create form). */
export const BULK_UPLOAD_DEFAULT_OPT_IN_STATUS = 'Opted In';
export const BULK_UPLOAD_DEFAULT_ACTIVE_STATUS = 'Active';

export const BULK_UPLOAD_ALLOWED_LANGUAGE_CODES = ['SO', 'EN', 'AR'] as const;

export const BULK_UPLOAD_ALLOWED_GENDERS = ['Male', 'Female'] as const;

export const BULK_UPLOAD_ALLOWED_OPT_IN_STATUSES = ['Opted In', 'Opted Out'] as const;

export const BULK_UPLOAD_ALLOWED_ACTIVE_STATUSES = ['Active', 'Inactive'] as const;

export const BULK_UPLOAD_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const BULK_UPLOAD_MAX_ROWS = 5000;

export const BULK_UPLOAD_MAX_CELL_LENGTH = 255;

export const BULK_UPLOAD_ALLOWED_MIME_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/octet-stream',
] as const;

export const BULK_UPLOAD_ALLOWED_EXTENSIONS = ['.xlsx', '.xls'] as const;
