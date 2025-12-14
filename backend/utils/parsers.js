const toInteger = (value, fallback = 0) => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return fallback;
  }

  return parsed;
};

const toFloat = (value, fallback = undefined) => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = parseFloat(value);
  if (Number.isNaN(parsed)) {
    return fallback;
  }

  return parsed;
};

module.exports = {
  toInteger,
  toFloat,
};
