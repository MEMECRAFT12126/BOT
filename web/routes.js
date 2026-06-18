const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const { verifyCredentials, generateToken, authMiddleware } = require('../utils/auth');
const config = require('../config/config');
const logger = require('../utils/logger');

// ── AUTH ──────────────────────────────────────────
router.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Credenciales requeridas' });
  if (verifyCredentials(username, password)) {
    const token = generateToken(username);
    logger.info(`Login exitoso: ${username}`);
    res.json({ success: true, token, username });
  } else {
    logger.warn(`Login fallido: ${username}`);
    res.status(401).json({ error: 'Credenciales incorrectas' });
  }
});

router.post('/api/logout', (req, res) => {
  res.json({ success: true });
});

// ── BOT STATUS ────────────────────────────────────
router.get('/api/status', authMiddleware, (req, res) => {
  const status = global.botStatus || {};
  res.json({
    online: status.online || false,
    ping: status.ping || 0,
    guilds: status.guilds || 0,
    uptime: status.uptime || 0,
    lastError: status.lastError || null,
    startTime: status.startTime || null
  });
});

// ── COMMANDS ─────────────────────────────────────
router.get('/api/commands', authMiddleware, (req, res) => {
  try {
    const raw = fs.readFileSync(config.COMMANDS_FILE, 'utf8');
    res.json(JSON.parse(raw));
  } catch (e) {
    res.status(500).json({ error: 'Error leyendo comandos' });
  }
});

router.post('/api/commands', authMiddleware, (req, res) => {
  try {
    const { name, description, response } = req.body;
    if (!name || !description || !response) return res.status(400).json({ error: 'Faltan campos' });
    const commands = JSON.parse(fs.readFileSync(config.COMMANDS_FILE, 'utf8'));
    if (commands.find(c => c.name === name)) return res.status(409).json({ error: 'Ya existe ese comando' });
    const newCmd = {
      id: 'cmd_' + Date.now(),
      name: name.toLowerCase().replace(/\s+/g, ''),
      description,
      response,
      enabled: true,
      uses: 0,
      createdAt: new Date().toISOString()
    };
    commands.push(newCmd);
    fs.writeFileSync(config.COMMANDS_FILE, JSON.stringify(commands, null, 2));
    logger.info(`Comando creado: ${name}`);
    res.status(201).json(newCmd);
  } catch (e) {
    res.status(500).json({ error: 'Error creando comando' });
  }
});

router.put('/api/commands/:id', authMiddleware, (req, res) => {
  try {
    const commands = JSON.parse(fs.readFileSync(config.COMMANDS_FILE, 'utf8'));
    const idx = commands.findIndex(c => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Comando no encontrado' });
    commands[idx] = { ...commands[idx], ...req.body, id: commands[idx].id };
    fs.writeFileSync(config.COMMANDS_FILE, JSON.stringify(commands, null, 2));
    logger.info(`Comando actualizado: ${commands[idx].name}`);
    res.json(commands[idx]);
  } catch (e) {
    res.status(500).json({ error: 'Error actualizando comando' });
  }
});

router.delete('/api/commands/:id', authMiddleware, (req, res) => {
  try {
    let commands = JSON.parse(fs.readFileSync(config.COMMANDS_FILE, 'utf8'));
    const cmd = commands.find(c => c.id === req.params.id);
    if (!cmd) return res.status(404).json({ error: 'Comando no encontrado' });
    commands = commands.filter(c => c.id !== req.params.id);
    fs.writeFileSync(config.COMMANDS_FILE, JSON.stringify(commands, null, 2));
    logger.info(`Comando eliminado: ${cmd.name}`);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Error eliminando comando' });
  }
});

// ── LOGS ─────────────────────────────────────────
router.get('/api/logs', authMiddleware, (req, res) => {
  try {
    const logFile = path.join(config.LOGS_DIR, 'combined.log');
    if (!fs.existsSync(logFile)) return res.json([]);
    const lines = fs.readFileSync(logFile, 'utf8')
      .split('\n')
      .filter(Boolean)
      .slice(-100)
      .reverse();
    res.json(lines);
  } catch (e) {
    res.json([]);
  }
});

module.exports = router;
