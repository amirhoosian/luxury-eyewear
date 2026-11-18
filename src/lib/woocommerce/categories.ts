/**
 * Sunglasses-only catalog rule (pure, no network / no server-only).
 *
 * ONYX SHOP sells sunglasses exclusively. These category slugs/names are
 * excluded so prescription/optical eyewear never appears. Categories are
 * sunglass STYLES (aviator, wayfarer, round, ...).
 */

const EXCLUDED_CATEGORY_SLUGS = ["optical", "prescription", "eyeglasses", "glasses", "reading", "rx", "optik"];
const EXCLUDED_CATEGORY_NAMES = ["optical", "prescription", "eyeglasses", "reading glasses", "عدسی", "طبی", "نسخه‌ای"];

export function isSunglassesCategory(term: { slug?: string; name?: string }): boolean {
  const slug = (term.slug ?? "").toLowerCase();
  const name = (term.name ?? "").toLowerCase();
  return (
    !EXCLUDED_CATEGORY_SLUGS.includes(slug) &&
    !EXCLUDED_CATEGORY_NAMES.some((blocked) => name.includes(blocked))
  );
}