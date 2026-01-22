/**
 * Standard Error Middleware
 * Handles all errors in the application
 */

const { logError } = require('./loggingMiddleware');

const errorMiddleware = (err, req, res, next) => {
  // Default error
  let error = { ...err };
  error.message = err.message;

  // Log error with colored output (req might be undefined in some error cases)
  logError(err, req || {});

  // Sequelize validation error
  if (err.name === 'SequelizeValidationError') {
    const message = err.errors.map(e => e.message).join(', ');
    error = {
      statusCode: 400,
      message: 'Validation Error: ' + message
    };
  }

  // Sequelize unique constraint error
  if (err.name === 'SequelizeUniqueConstraintError') {
    const message = 'Duplicate field value entered';
    error = {
      statusCode: 400,
      message: message
    };
  }

  // Sequelize database error
  if (err.name === 'SequelizeDatabaseError') {
    error = {
      statusCode: 500,
      message: 'Database error occurred'
    };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = {
      statusCode: 401,
      message: 'Invalid token'
    };
  }

  if (err.name === 'TokenExpiredError') {
    error = {
      statusCode: 401,
      message: 'Token expired'
    };
  }

  // Handle runtime errors (TypeError, ReferenceError, etc.)
  if (err instanceof TypeError || err instanceof ReferenceError) {
    error = {
      statusCode: 500,
      message: process.env.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : err.message
    };
  }

  // Default to 500 server error
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Server Error';

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorMiddleware;
