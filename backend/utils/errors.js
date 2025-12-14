class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

const assertCondition = (condition, message, statusCode = 400) => {
  if (!condition) {
    throw new AppError(message, statusCode);
  }
};

module.exports = {
  AppError,
  assertCondition,
};
