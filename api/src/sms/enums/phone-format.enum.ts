/**
 * Phone number format enum
 */
export enum PhoneFormat {
  SHORT = 'short', // 611234567 (9 digits)
  NATIONAL = 'national', // 0611234567 (0 + 9 digits)
  E164 = 'e164', // +252611234567 (+252 + 9 digits)
  INTERNATIONAL = 'international', // 252611234567 (252 + 9 digits)
}
