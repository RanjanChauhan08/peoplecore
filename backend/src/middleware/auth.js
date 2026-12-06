const jwt = require('jsonwebtoken');
const { ApiError } = require('./errorHandler');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, 'unauthorized', 'Missing access token'));
  try {
    req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    next();
  } catch (err) {
    next(new ApiError(401, 'invalid_token', 'Access token is invalid or expired'));
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'forbidden', 'You do not have permission to perform this action'));
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
