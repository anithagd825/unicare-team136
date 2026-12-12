const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies JWT Bearer token and attaches req.user.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'unicare_dev_jwt_secret_key_change_in_production_2026';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id).populate('department', 'name code isConfidentialUnit');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account is inactive or no longer exists.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token.' });
  }
}

module.exports = { authenticate };
