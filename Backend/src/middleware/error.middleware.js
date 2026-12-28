const { error } = require('../utils/response');

/**
 * Global error handler middleware.
 * Must be registered LAST in the Express middleware chain.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('[ERROR]', err);

  // Prisma known errors
  if (err.code === 'P2002') {
    // Unique constraint violation
    const field = err.meta?.target?.join(', ') || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists`,
      errorCode: 'DUPLICATE_ENTRY',
    });
  }

  if (err.code === 'P2025') {
    // Record not found
    return res.status(404).json({
      success: false,
      message: err.meta?.cause || 'Record not found',
      errorCode: 'NOT_FOUND',
    });
  }

  if (err.code === 'P2003') {
    // Foreign key constraint
    return res.status(400).json({
      success: false,
      message: 'Related record not found or invalid reference',
      errorCode: 'INVALID_REFERENCE',
    });
  }

  // Zod validation errors
  if (err.name === 'ZodError') {
    const issues = err.issues || err.errors || [];
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errorCode: 'VALIDATION_ERROR',
      details: issues.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      errorCode: 'UNAUTHORIZED',
    });
  }

  // Generic server error
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message || 'Internal server error',
    errorCode: err.errorCode || 'SERVER_ERROR',
  });
};

module.exports = { errorHandler };

