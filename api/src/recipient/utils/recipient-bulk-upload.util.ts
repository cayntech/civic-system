import { BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { PhoneFormat } from '../../sms/enums';
import { normalizePhoneNumber } from '../../sms/utils/phone-number.util';
import {
  BULK_UPLOAD_ALLOWED_ACTIVE_STATUSES,
  BULK_UPLOAD_ALLOWED_EXTENSIONS,
  BULK_UPLOAD_ALLOWED_GENDERS,
  BULK_UPLOAD_ALLOWED_LANGUAGE_CODES,
  BULK_UPLOAD_ALLOWED_MIME_TYPES,
  BULK_UPLOAD_ALLOWED_OPT_IN_STATUSES,
  BULK_UPLOAD_ALL_COLUMNS,
  BULK_UPLOAD_DEFAULT_ACTIVE_STATUS,
  BULK_UPLOAD_DEFAULT_OPT_IN_STATUS,
  BULK_UPLOAD_MAX_CELL_LENGTH,
  BULK_UPLOAD_MAX_ROWS,
  BULK_UPLOAD_REQUIRED_COLUMNS,
} from '../constants/bulk-upload.constants';
import {
  BulkUploadErrorDto,
  BulkUploadResponseDto,
  BulkUploadSummaryDto,
} from '../dto/bulk-upload-response.dto';

export interface ParsedRecipientRow {
  name?: string;
  phoneNumber: string;
  languageCode: string;
  gender: string;
  optInStatus: boolean;
  isActive: boolean;
}

export interface ValidatedRow {
  excelRow: number;
  phoneDisplay: string;
  doc: ParsedRecipientRow;
}

function sanitizeCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value)
    .replace(/[\x00-\x1F\x7F]/g, '')
    .trim()
    .slice(0, BULK_UPLOAD_MAX_CELL_LENGTH);
}

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function isRowEmpty(row: Record<string, string>): boolean {
  return BULK_UPLOAD_ALL_COLUMNS.every((col) => !row[col]);
}

function mapLanguageCode(value: string): string | null {
  const upper = value.toUpperCase();
  if (!BULK_UPLOAD_ALLOWED_LANGUAGE_CODES.includes(upper as (typeof BULK_UPLOAD_ALLOWED_LANGUAGE_CODES)[number])) {
    return null;
  }
  return upper.toLowerCase();
}

function mapGender(value: string): string | null {
  if (!BULK_UPLOAD_ALLOWED_GENDERS.includes(value as (typeof BULK_UPLOAD_ALLOWED_GENDERS)[number])) {
    return null;
  }
  return value.toLowerCase();
}

function mapOptInStatus(value: string): boolean | null {
  const normalized = value || BULK_UPLOAD_DEFAULT_OPT_IN_STATUS;
  if (normalized === 'Opted In') return true;
  if (normalized === 'Opted Out') return false;
  return null;
}

function mapActiveStatus(value: string): boolean | null {
  const normalized = value || BULK_UPLOAD_DEFAULT_ACTIVE_STATUS;
  if (normalized === 'Active') return true;
  if (normalized === 'Inactive') return false;
  return null;
}

export function validateExcelFile(file: Express.Multer.File): void {
  if (!file || !file.buffer?.length) {
    throw new BadRequestException('No file uploaded. Please select an Excel file.');
  }

  const extension = file.originalname
    .slice(file.originalname.lastIndexOf('.'))
    .toLowerCase();

  if (!BULK_UPLOAD_ALLOWED_EXTENSIONS.includes(extension as (typeof BULK_UPLOAD_ALLOWED_EXTENSIONS)[number])) {
    throw new BadRequestException('Invalid file type. Only .xlsx and .xls files are allowed.');
  }

  const mimeType = file.mimetype?.toLowerCase() ?? '';
  if (
    mimeType &&
    !BULK_UPLOAD_ALLOWED_MIME_TYPES.includes(mimeType as (typeof BULK_UPLOAD_ALLOWED_MIME_TYPES)[number])
  ) {
    throw new BadRequestException('Invalid file type. Only Excel files (.xlsx, .xls) are allowed.');
  }
}

export function parseExcelRows(buffer: Buffer): Array<{ excelRow: number; row: Record<string, string> }> {
  let workbook: XLSX.WorkBook;

  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch {
    throw new BadRequestException('Unable to read Excel file. Please upload a valid .xlsx or .xls file.');
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new BadRequestException('Excel file contains no sheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  if (rawRows.length === 0) {
    throw new BadRequestException('Excel file contains no data rows.');
  }

  const headerMap = new Map<string, string>();
  for (const key of Object.keys(rawRows[0] ?? {})) {
    headerMap.set(normalizeHeader(key), key);
  }

  const missingColumns = BULK_UPLOAD_REQUIRED_COLUMNS.filter((col) => !headerMap.has(col));
  if (missingColumns.length > 0) {
    throw new BadRequestException(
      `Missing required columns: ${missingColumns.join(', ')}`,
    );
  }

  const parsedRows: Array<{ excelRow: number; row: Record<string, string> }> = [];

  rawRows.forEach((rawRow, index) => {
    const normalized: Record<string, string> = {};
    for (const col of BULK_UPLOAD_ALL_COLUMNS) {
      const originalKey = headerMap.get(col);
      normalized[col] = originalKey ? sanitizeCell(rawRow[originalKey]) : '';
    }

    if (isRowEmpty(normalized)) {
      return;
    }

    parsedRows.push({
      excelRow: index + 2,
      row: normalized,
    });
  });

  if (parsedRows.length === 0) {
    throw new BadRequestException('Excel file contains no valid data rows.');
  }

  if (parsedRows.length > BULK_UPLOAD_MAX_ROWS) {
    throw new BadRequestException(
      `Too many rows. Maximum allowed is ${BULK_UPLOAD_MAX_ROWS} rows per upload.`,
    );
  }

  return parsedRows;
}

export function validateParsedRows(
  parsedRows: Array<{ excelRow: number; row: Record<string, string> }>,
): {
  validRows: ValidatedRow[];
  errors: BulkUploadErrorDto[];
  duplicates: number;
  invalidRows: number;
} {
  const errors: BulkUploadErrorDto[] = [];
  const validRows: ValidatedRow[] = [];
  const seenPhones = new Set<string>();
  let duplicates = 0;
  let invalidRows = 0;

  for (const { excelRow, row } of parsedRows) {
    const phoneDisplay = row.phone_number;
    const rowErrors: string[] = [];

    if (!phoneDisplay) {
      rowErrors.push('Phone number is required');
    }

    if (!row.language_code) {
      rowErrors.push('Language code is required');
    }

    if (!row.gender) {
      rowErrors.push('Gender is required');
    }

    if (rowErrors.length > 0) {
      invalidRows++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: rowErrors.join('; '),
      });
      continue;
    }

    const normalizedPhone = normalizePhoneNumber(phoneDisplay, PhoneFormat.E164);
    if (!normalizedPhone) {
      invalidRows++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: 'Invalid phone number',
      });
      continue;
    }

    if (seenPhones.has(normalizedPhone)) {
      duplicates++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: 'Duplicate phone number in file',
      });
      continue;
    }

    const languageCode = mapLanguageCode(row.language_code);
    if (!languageCode) {
      invalidRows++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: 'Invalid language code. Allowed values: SO, EN, AR',
      });
      continue;
    }

    const gender = mapGender(row.gender);
    if (!gender) {
      invalidRows++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: 'Invalid gender. Allowed values: Male, Female',
      });
      continue;
    }

    const optInStatus = mapOptInStatus(row.opt_in_status);
    if (optInStatus === null) {
      invalidRows++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: 'Invalid opt-in status. Allowed values: Opted In, Opted Out',
      });
      continue;
    }

    const isActive = mapActiveStatus(row.active_status);
    if (isActive === null) {
      invalidRows++;
      errors.push({
        row: excelRow,
        phone_number: phoneDisplay,
        error: 'Invalid active status. Allowed values: Active, Inactive',
      });
      continue;
    }

    seenPhones.add(normalizedPhone);
    validRows.push({
      excelRow,
      phoneDisplay,
      doc: {
        name: row.name || undefined,
        phoneNumber: normalizedPhone,
        languageCode,
        gender,
        optInStatus,
        isActive,
      },
    });
  }

  return { validRows, errors, duplicates, invalidRows };
}

export function buildBulkUploadResponse(
  totalRows: number,
  inserted: number,
  duplicates: number,
  invalidRows: number,
  errors: BulkUploadErrorDto[],
): BulkUploadResponseDto {
  const skipped = duplicates + invalidRows;
  const summary: BulkUploadSummaryDto = {
    total_rows: totalRows,
    inserted,
    skipped,
    duplicates,
    invalid_rows: invalidRows,
  };

  return {
    success: true,
    message: 'Bulk upload completed',
    summary,
    errors,
  };
}
