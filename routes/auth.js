const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/config');
const logger = require('../utils/logger');

// Hash the admin password on first run
let adminPassHash = null;
async function getHash() {
  if (!adminPassHash) adminPassHash = await bcrypt.hash(config.ADMIN_PASS, 10);
  return adminPassHash;
}

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const hash = await getHash();
    const validUser = username === config.ADMIN_USER;
    const validPass = await bcrypt.compare(password, hash);

    if (!validUser || !validPass) {
      logger.warn(`Login fallido para usuario: ${username} desde IP: ${req.ip}`);
      return res.status(401).json({ success: false, message: 'Credenciales incorrectas' });
    }

    const token = jwt.sign({ username, role: 'admin' }, config.JWT_SECRET, { expiresIn: '24h' });
    req.session.token = token;
    req.session.user = username;
    logger.info(`Login exitoso: ${username}`);
    res.json({ success: true, token, username });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error interno' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

router.get('/check', (req, res) => {
  const token = req.session.token || req.headers['authorization']?.split(' ')[1];
  if (!token) return res.json({ authenticated: false });
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    res.json({ authenticated: true, user: decoded.username });
  } catch {
    res.json({ authenticated: false });
  }
});

module.exports = router;
