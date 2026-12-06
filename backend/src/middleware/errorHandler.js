class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const status = err.status || 500;
  const code = err.code || 'internal_error';
  const message = status >= 500 ? 'Something went wrong' : err.message;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: { code, message, requestId: req.id } });
}

module.exports = { ApiError, errorHandler };
