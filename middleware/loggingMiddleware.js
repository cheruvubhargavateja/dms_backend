/**
 * Logging Middleware
 * Tracks all requests with colored console output using chalk
 */

let chalk;
try {
  chalk = require('chalk');
} catch (error) {
  // Fallback if chalk fails to load (e.g., ESM module issue)
  console.warn('Chalk failed to load, using fallback. Please run: npm install chalk@4.1.2');
  // Create a minimal chalk-like object
  chalk = {
    blue: { bold: (str) => str },
    green: { bold: (str) => str },
    yellow: { bold: (str) => str },
    magenta: { bold: (str) => str },
    red: { bold: (str) => str },
    cyan: { bold: (str) => str },
    gray: (str) => str,
    white: (str) => str
  };
}

// Color mapping for HTTP methods
const getMethodColor = (method) => {
  if (!method || typeof method !== 'string') {
    return chalk.cyan.bold;
  }
  switch (method.toUpperCase()) {
    case 'GET':
      return chalk.blue.bold;
    case 'POST':
      return chalk.green.bold;
    case 'PUT':
      return chalk.yellow.bold;
    case 'PATCH':
      return chalk.magenta.bold;
    case 'DELETE':
      return chalk.red.bold;
    default:
      return chalk.cyan.bold;
  }
};

// Color for status codes
const getStatusColor = (statusCode) => {
  if (statusCode >= 200 && statusCode < 300) {
    return chalk.green; // Success
  } else if (statusCode >= 300 && statusCode < 400) {
    return chalk.cyan; // Redirect
  } else if (statusCode >= 400 && statusCode < 500) {
    return chalk.yellow; // Client error
  } else {
    return chalk.red; // Server error
  }
};

// Format timestamp
const getTimestamp = () => {
  return new Date().toISOString();
};

const loggingMiddleware = (req, res, next) => {
  const startTime = Date.now();
  const method = req?.method || 'UNKNOWN';
  const path = req?.originalUrl || req?.url || 'N/A';
  const methodColor = getMethodColor(method);

  // Log request start
  console.log(
    chalk.gray(`[${getTimestamp()}]`),
    methodColor(method.padEnd(7)),
    chalk.white(path)
  );

  // Capture the original end function
  const originalEnd = res.end;
  const originalJson = res.json;

  // Override res.json to capture response data
  res.json = function (body) {
    res.locals.responseBody = body;
    return originalJson.call(this, body);
  };

  // Override res.end to log response
  res.end = function (chunk, encoding) {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const statusColor = getStatusColor(statusCode);
    const durationColor = duration > 1000 ? chalk.red : duration > 500 ? chalk.yellow : chalk.gray;

    // Log response
    if (statusCode >= 200 && statusCode < 400) {
      // Success
      console.log(
        chalk.gray(`[${getTimestamp()}]`),
        methodColor(method.padEnd(7)),
        chalk.white(path),
        statusColor(`✓ ${statusCode}`),
        durationColor(`(${duration}ms)`)
      );
    } else {
      // Error
      const errorMessage = res.locals.responseBody?.error || res.locals.responseBody?.message || 'Unknown error';
      console.log(
        chalk.gray(`[${getTimestamp()}]`),
        methodColor(method.padEnd(7)),
        chalk.white(path),
        statusColor(`✗ ${statusCode}`),
        durationColor(`(${duration}ms)`),
        chalk.red(`\n  Error: ${errorMessage}`)
      );
    }

    // Call original end
    originalEnd.call(this, chunk, encoding);
  };

  // Handle errors
  res.on('finish', () => {
    // This will be handled by the end override above
  });

  next();
};

// Error logging helper (to be used in error middleware)
const logError = (err, req) => {
  const method = req?.method || 'UNKNOWN';
  const path = req?.originalUrl || req?.url || 'N/A';
  const methodColor = getMethodColor(method);

  console.error(
    chalk.red.bold('\n═══════════════════════════════════════════════════════════'),
    chalk.red.bold('\n  ERROR OCCURRED'),
    chalk.gray(`\n[${getTimestamp()}]`),
    methodColor((method || 'UNKNOWN').padEnd(7)),
    chalk.white(path),
    chalk.red.bold('\n═══════════════════════════════════════════════════════════')
  );

  console.error(chalk.red.bold('  Error Name:'), chalk.white(err.name || 'Unknown'));
  console.error(chalk.red.bold('  Error Message:'), chalk.white(err.message || 'No message'));
  
  if (err.stack && process.env.NODE_ENV !== 'production') {
    console.error(chalk.red.bold('  Stack Trace:'));
    console.error(chalk.gray(err.stack));
  }

  if (err.errors && Array.isArray(err.errors)) {
    console.error(chalk.red.bold('  Validation Errors:'));
    err.errors.forEach((error, index) => {
      console.error(chalk.yellow(`    ${index + 1}. ${error.message || error}`));
    });
  }

  console.error(chalk.red.bold('═══════════════════════════════════════════════════════════\n'));
};

module.exports = { loggingMiddleware, logError };
