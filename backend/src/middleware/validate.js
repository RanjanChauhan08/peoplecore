const { ApiError } = require('./errorHandler');

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new ApiError(400, 'validation_error', result.error.issues.map((i) => i.message).join('; ')));
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
