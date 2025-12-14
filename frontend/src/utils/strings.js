const DEFAULT_FALLBACK = 'NA';

/**
 * Create safe initials for a provided name or label.
 * Collapses extraneous whitespace and supports single-word values.
 */
export const getInitials = (value = '', fallback = DEFAULT_FALLBACK) => {
  if (typeof value !== 'string') {
    return fallback;
  }

  const trimmed = value.trim();
  if (!trimmed.length) {
    return fallback;
  }

  const parts = trimmed
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (!parts.length) {
    return fallback;
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  const first = parts[0].charAt(0).toUpperCase();
  const last = parts[parts.length - 1].charAt(0).toUpperCase();

  return `${first}${last}`;
};

/**
 * Basic deterministic hash so we can map a string to a palette index.
 */
export const stringToNumber = (value = '') => {
  if (typeof value !== 'string' || value.length === 0) {
    return 0;
  }

  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
    hash &= hash; // Convert to 32bit integer
  }

  return Math.abs(hash);
};

export default {
  getInitials,
  stringToNumber,
};
