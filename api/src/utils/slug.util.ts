/**
 * Generates a URL-friendly slug from a given name
 * @param name - The name to convert into a slug
 * @param options - Optional configuration for slug generation
 * @returns A URL-friendly slug
 */
export function generateSlug(
  name: string,
  options: {
    lowercase?: boolean;
    separator?: string;
    maxLength?: number;
  } = {},
): string {
  const { lowercase = true, separator = '-', maxLength = 100 } = options;

  let slug = name
    // Convert to lowercase if specified
    .toString()
    .trim()
    // Replace spaces and special characters with separator
    .replace(/[\s\W-]+/g, separator)
    // Remove accents/diacritics
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Remove leading/trailing separators
    .replace(new RegExp(`^${separator}+|${separator}+$`, 'g'), '')
    // Ensure safe characters only
    .replace(/[^a-zA-Z0-9-]/g, '');

  if (lowercase) {
    slug = slug.toLowerCase();
  }

  // Truncate to maxLength while avoiding cutting in the middle of a word
  if (slug.length > maxLength) {
    const lastSeparatorIndex = slug
      .substring(0, maxLength)
      .lastIndexOf(separator);
    slug = slug.substring(
      0,
      lastSeparatorIndex > 0 ? lastSeparatorIndex : maxLength,
    );
  }

  return slug;
}

/**
 * Validates if a string is a valid slug
 * @param slug - The string to validate
 * @returns boolean indicating if the string is a valid slug
 */
export function isValidSlug(slug: string): boolean {
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  return slugRegex.test(slug);
}
