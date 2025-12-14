const DEFAULT_LOCALE = 'en-US';
const DEFAULT_CURRENCY = 'USD';

const ensureDate = (input) => {
  if (input instanceof Date) {
    return new Date(input.getTime());
  }

  if (typeof input === 'number') {
    const fromNumber = new Date(input);
    return Number.isNaN(fromNumber.getTime()) ? null : fromNumber;
  }

  if (typeof input === 'string') {
    const fromString = new Date(input);
    return Number.isNaN(fromString.getTime()) ? null : fromString;
  }

  return null;
};

export const formatCurrency = (
  value,
  {
    locale = DEFAULT_LOCALE,
    currency = DEFAULT_CURRENCY,
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
    fallback = '$0.00',
  } = {}
) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return fallback;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(amount);
  } catch (error) {
    return `$${amount.toFixed(Math.max(minimumFractionDigits, 0))}`;
  }
};

export const formatDateTime = (
  value,
  {
    locale = DEFAULT_LOCALE,
    dateStyle = 'medium',
    timeStyle,
    options = {},
    fallback = '',
  } = {}
) => {
  const date = ensureDate(value);
  if (!date) {
    return fallback;
  }

  try {
    return new Intl.DateTimeFormat(locale, { dateStyle, timeStyle, ...options }).format(date);
  } catch (error) {
    return date.toLocaleString();
  }
};

export const formatDate = (
  value,
  { locale = DEFAULT_LOCALE, dateStyle = 'medium', options = {}, fallback = '' } = {}
) =>
  formatDateTime(value, {
    locale,
    dateStyle,
    timeStyle: undefined,
    options,
    fallback,
  });

export const formatTime = (
  value,
  {
    locale = DEFAULT_LOCALE,
    hour = 'numeric',
    minute = '2-digit',
    hour12 = true,
    options = {},
    fallback = '',
  } = {}
) => {
  const date = ensureDate(value);
  if (!date) {
    return fallback;
  }

  try {
    return new Intl.DateTimeFormat(locale, { hour, minute, hour12, ...options }).format(date);
  } catch (error) {
    return date.toLocaleTimeString();
  }
};

export const formatDuration = (minutes, { fallback = '—' } = {}) => {
  const totalMinutes = Number(minutes);
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return fallback;
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);

  if (hours && mins) {
    return `${hours}h ${mins}m`;
  }

  if (hours) {
    return `${hours}h`;
  }

  return `${mins}m`;
};

export const formatCount = (value, { locale = DEFAULT_LOCALE } = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return '0';
  }

  try {
    return new Intl.NumberFormat(locale, { notation: 'compact' }).format(number);
  } catch (error) {
    return `${number}`;
  }
};

export default {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  formatCount,
};
