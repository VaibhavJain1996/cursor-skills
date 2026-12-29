/** Spec Sec 8.2 deterministic slug. */
export function deriveSlug(title) {
  const raw = String(title ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!raw) return 'story';
  let slug = raw.slice(0, 40).replace(/-+$/g, '');
  return slug || 'story';
}
