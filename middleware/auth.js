/**
 * Authentication Middleware
 * Guards API routes that require an active session
 */

function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({
    success: false,
    message: 'Unauthorized. Please login to continue.'
  });
}

module.exports = { requireAuth };
