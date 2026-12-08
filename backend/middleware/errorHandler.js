/**
 * 404 handler for unknown routes.
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global error handler registered last in the Express pipeline.
 * Maps Mongoose ValidationError, duplicate key (11000), and CastError to clean JSON
 * without ever exposing stack traces or raw database errors.
 */
const errorHandler = (err, req, res, _next) => {
  // Mongoose schema validation error -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  // MongoDB duplicate key error (code 11000) -> 409 Conflict
  if (err.code === 11000) {
    const duplicateField = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
    const message =
      duplicateField === 'email'
        ? 'An account with this email is already registered.'
        : duplicateField === 'doctorId'
        ? 'This doctor already has an appointment booked for the selected date and time slot.'
        : `Duplicate value for ${duplicateField}.`;

    return res.status(409).json({
      success: false,
      message,
    });
  }

  // Mongoose invalid ObjectId CastError -> 400 Bad Request
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid identifier format for ${err.path || 'parameter'}.`,
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 ? 'Internal server error.' : err.message || 'Request failed.';

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = { notFoundHandler, errorHandler };
