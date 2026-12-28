/**
 * Dependency-free slug normalization core.
 * Kept in JavaScript so Node's built-in test runner can exercise production logic directly.
 */
export function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}
