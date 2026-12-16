/**
 * Prisma passes "contains" to MongoDB as a regular expression without escaping it:
 * "(" would crash the query and "." would match any character.
 */
export function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
