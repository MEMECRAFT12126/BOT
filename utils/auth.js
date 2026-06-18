const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../config/config');

const ADMIN_HASH = bcrypt.hashSync(config.ADMIN_PASS, 10);

function verifyCredentials(username, password) {
  return username === config.ADMIN_USER && bcrypt.compareSync(password, ADMIN_HASH);
}

function generateToken(username) {
  return jwt.sign({ username, role: 'admin' }, config.JWT_SECRET, { expiresIn: '24h' });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, config.JWT_SECRET);
  } catch {
    return null;
  }
}

function authMiddleware(req, res, next) {
  const auth = req.headers['authorization'];
  const token = auth && auth.startsWith('Bearer ') ? auth.slice(7) : req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'No autorizado' });
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'Token inválido o expirado' });
  req.user = decoded;
  next();
}

module.exports = { verifyCredentials, generateToken, verifyToken, authMiddleware };
