// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  // 1. Get the token from the request header
  // The header looks like: "Authorization: Bearer <token>"
  const authHeader = req.header('Authorization');

  // 2. Check if no token is provided
  if (!authHeader) {
    return res.status(401).json({ error: 'No token, authorization denied.' });
  }

  // 3. Check if the token is in the correct "Bearer" format
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Token format is incorrect, authorization denied.' });
  }

  try {
    // 4. Verify the token using your JWT_SECRET
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 5. Success! The token is valid.
    // We add the 'user' payload from the token to the request object.
    // Now, any protected route that uses this middleware
    // will have access to req.user.
    req.user = decoded.user;
    next(); // Move on to the next function (the actual route)
  } catch (err) {
    res.status(401).json({ error: 'Token is not valid.' });
  }
}

module.exports = authMiddleware;