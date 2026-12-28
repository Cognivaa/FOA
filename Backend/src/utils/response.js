// ============================================================
// Standard API response helpers
// ============================================================

/**
 * 200 OK – success with data
 */
const success = (res, message, data = null, statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

/**
 * 201 Created
 */
const created = (res, message, data = null) =>
  success(res, message, data, 201);

/**
 * Paginated list response
 */
const paginated = (res, data, pagination) =>
  res.status(200).json({ success: true, data, pagination });

/**
 * 400 Bad Request
 */
const badRequest = (res, message, details = null) =>
  res.status(400).json({
    success: false,
    message,
    errorCode: 'BAD_REQUEST',
    details,
  });

/**
 * 401 Unauthorized
 */
const unauthorized = (res, message = 'Unauthorized') =>
  res.status(401).json({
    success: false,
    message,
    errorCode: 'UNAUTHORIZED',
  });

/**
 * 403 Forbidden
 */
const forbidden = (res, message = 'Forbidden') =>
  res.status(403).json({
    success: false,
    message,
    errorCode: 'FORBIDDEN',
  });

/**
 * 404 Not Found
 */
const notFound = (res, message = 'Resource not found') =>
  res.status(404).json({
    success: false,
    message,
    errorCode: 'NOT_FOUND',
  });

/**
 * 409 Conflict
 */
const conflict = (res, message) =>
  res.status(409).json({
    success: false,
    message,
    errorCode: 'CONFLICT',
  });

/**
 * 422 Unprocessable Entity (validation)
 */
const validationError = (res, message, details = null) =>
  res.status(422).json({
    success: false,
    message,
    errorCode: 'VALIDATION_ERROR',
    details,
  });

/**
 * Generic error – pass through to error middleware
 */
const error = (res, message, statusCode = 500) =>
  res.status(statusCode).json({
    success: false,
    message,
    errorCode: 'SERVER_ERROR',
  });

module.exports = {
  success,
  created,
  paginated,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  validationError,
  error,
};

