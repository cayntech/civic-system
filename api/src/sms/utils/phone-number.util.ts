import { SmsProvider, PhoneFormat } from '../enums';

/**
 * Map of provider prefixes to company names.
 */
const PROVIDER_PREFIXES: Record<string, SmsProvider> = {
  '61': SmsProvider.HORMUUD,
  '77': SmsProvider.HORMUUD,
  '62': SmsProvider.SOMTEL,
  '65': SmsProvider.SOMTEL,
  '66': SmsProvider.SOMTEL,
  '76': SmsProvider.SOMTEL,
  '63': SmsProvider.TELESOM,
  '64': SmsProvider.SOMLINK,
  '68': SmsProvider.SOMNET,
  '69': SmsProvider.NATIONLINK,
  '71': SmsProvider.AMTEL,
  '90': SmsProvider.GOLIS,
};

/**
 * Normalize a Somali phone number into different formats
 */
export function normalizePhoneNumber(
  rawPhoneNumber: string,
  format: PhoneFormat = PhoneFormat.E164,
): string | null {
  const shortNumber = toShortNumber(rawPhoneNumber);

  if (shortNumber === null) {
    return null;
  }

  switch (format) {
    case PhoneFormat.SHORT:
      return shortNumber;
    case PhoneFormat.NATIONAL:
      return '0' + shortNumber;
    case PhoneFormat.E164:
      return '+252' + shortNumber;
    case PhoneFormat.INTERNATIONAL:
      return '252' + shortNumber;
    default:
      return '+252' + shortNumber;
  }
}

/**
 * Check if a phone number is valid.
 */
export function isValidPhoneNumber(phone: string): boolean {
  const shortNumber = toShortNumber(phone);
  return shortNumber !== null;
}

/**
 * Detect the SMS provider from a phone number.
 */
export function detectProviderFromPhoneNumber(
  phone: string,
): SmsProvider | null {
  const shortNumber = toShortNumber(phone);
  return shortNumber ? companyByPrefix(shortNumber.substring(0, 2)) : null;
}

/**
 * Convert phone number to 9-digit short format and validate.
 */
function toShortNumber(raw: string): string | null {
  const digits = raw.replace(/\D+/g, '');

  if (digits.length < 8 || digits.length > 15) {
    return null;
  }

  // Remove country code +252 or 00252
  let cleanDigits = digits.replace(/^(\+?252|00?252)/, '');

  // Remove leading zero from national format
  cleanDigits = cleanDigits.replace(/^0+/, '');

  // Must be exactly 9 digits with a known prefix
  if (!/^\d{9}$/.test(cleanDigits)) {
    return null;
  }

  return companyByPrefix(cleanDigits.substring(0, 2)) ? cleanDigits : null;
}

/**
 * Get company name for a given prefix.
 */
function companyByPrefix(prefix: string): SmsProvider | null {
  return PROVIDER_PREFIXES[prefix] || SmsProvider.OTHER;
}

/**
 * eDahab valid prefixes (Somtel only: 62, 65, 66, 76)
 */
const EDAHAB_VALID_PREFIXES = ['62', '65', '66', '76'];

/**
 * Waafi Pay valid prefixes (Hormuud: 61, 77 | Telesom: 63 | Golis: 90 | Somnet: 68)
 */
const WAAFI_PAY_VALID_PREFIXES = ['61', '77', '63', '90', '68'];

/**
 * Validate if a phone number is valid for eDahab payment gateway
 */
export function isValidForEdahab(phoneNumber: string): boolean {
  const shortNumber = toShortNumber(phoneNumber);

  if (shortNumber === null) {
    return false;
  }

  // eDahab numbers must be 9 digits and start with valid prefixes
  if (shortNumber.length !== 9) {
    return false;
  }

  const prefix = shortNumber.substring(0, 2);
  return EDAHAB_VALID_PREFIXES.includes(prefix);
}

/**
 * Validate if a phone number is valid for Waafi Pay payment gateway
 */
export function isValidForWaafiPay(phoneNumber: string): boolean {
  const shortNumber = toShortNumber(phoneNumber);

  if (shortNumber === null) {
    return false;
  }

  // Waafi Pay accepts 9 digit formats
  if (shortNumber.length !== 9) {
    return false;
  }

  // Check if the prefix belongs to allowed providers
  const prefix = shortNumber.substring(0, 2);
  return WAAFI_PAY_VALID_PREFIXES.includes(prefix);
}

/**
 * Get allowed prefixes for eDahab as a formatted string
 */
export function getEdahabAllowedPrefixesString(): string {
  return EDAHAB_VALID_PREFIXES.join(', ');
}

/**
 * Get allowed prefixes for Waafi Pay as a formatted string
 */
export function getWaafiPayAllowedPrefixesString(): string {
  return WAAFI_PAY_VALID_PREFIXES.join(', ');
}

/**
 * Check if phone number is a Somali number
 */
export function isSomaliNumber(phoneNumber: string): boolean {
  return /^(?:\+?252|00?252)/.test(phoneNumber) || /^0?[6-9]/.test(phoneNumber);
}
