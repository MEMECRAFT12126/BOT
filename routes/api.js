const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/config');
const logger = require('../utils/logger');
const bot = require('../bot/index');
const fs = require('fs');
const path = require('path');

// Auth middleware
function authMiddleware(req, res, next) {
  const token = req.session?.token || req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No autorizado' });
  try {
    req.user = jwt.verify(token, config.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido' });
  }
}

// ─── BOT STATUS ───
router.get('/status', authMiddleware, (req, res) => {
  const state = bot.getState();
  const client = bot.getClient();
  res.json({
    ...state,
    ping: client?.ws?.ping || 0,
    uptime: state.startTime ? Math.floor((Date.now() - new Date(state.startTime)) / 1000) : 0
  });
});

// ─── COMMANDS ───
router.get('/commands', authMiddleware, (req, res) => {
  res.json(bot.loadCommands());
});

router.post('/commands', authMiddleware, (req, res) => {
  const { name, description, response } = req.body;
  if (!name || !description || !response) return res.status(400).json({ error: 'Faltan campos obligatorios' });
  const commands = bot.loadCommands();
  if (commands.find(c => c.name.toLowerCase() === name.toLowerCase())) {
    return res.status(400).json({ error: 'Ya existe un comando con ese nombre' });
  }
  const newCmd = { id: 'cmd_' + uuidv4().slice(0,8), name: name.toLowerCase(), description, response, enabled: true, uses: 0, createdAt: new Date().toISOString() };
  commands.push(newCmd);
  bot.saveCommands(commands);
  logger.info(`Comando creado: ${name} por ${req.user.username}`);
  if (global.io) global.io.emit('log', { level: 'success', message: `Comando "${name}" creado por ${req.user.username}`, timestamp: new Date() });
  res.json({ success: true, command: newCmd });
});

router.put('/commands/:id', authMiddleware, (req, res) => {
  const commands = bot.loadCommands();
  const idx = commands.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Comando no encontrado' });
  const { name, description, response, enabled } = req.body;
  if (name) commands[idx].name = name.toLowerCase();
  if (description) commands[idx].description = description;
  if (response) commands[idx].response = response;
  if (enabled !== undefined) commands[idx].enabled = enabled;
  commands[idx].updatedAt = new Date().toISOString();
  bot.saveCommands(commands);
  logger.info(`Comando editado: ${commands[idx].name} por ${req.user.username}`);
  if (global.io) global.io.emit('log', { level: 'info', message: `Comando "${commands[idx].name}" editado`, timestamp: new Date() });
  res.json({ success: true, command: commands[idx] });
});

router.delete('/commands/:id', authMiddleware, (req, res) => {
  const commands = bot.loadCommands();
  const idx = commands.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Comando no encontrado' });
  const name = commands[idx].name;
  commands.splice(idx, 1);
  bot.saveCommands(commands);
  logger.info(`Comando eliminado: ${name} por ${req.user.username}`);
  if (global.io) global.io.emit('log', { level: 'warn', message: `Comando "${name}" eliminado`, timestamp: new Date() });
  res.json({ success: true });
});

// ─── LOGS ───
router.get('/logs', authMiddleware, (req, res) => {
  const logFile = path.join(config.LOGS_DIR, 'combined.log');
  if (!fs.existsSync(logFile)) return res.json({ logs: [] });
  const lines = fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean).slice(-100).reverse();
  res.json({ logs: lines });
});

// ─── SERVER INFO ───
router.get('/server', authMiddleware, (req, res) => {
  const client = bot.getClient();
  if (!client?.guilds) return res.json({ guilds: [] });
  const guilds = client.guilds.cache.map(g => ({
    id: g.id, name: g.name, memberCount: g.memberCount,
    icon: g.iconURL(), channels: g.channels.cache.size
  }));
  res.json({ guilds });
});

module.exports = router;
