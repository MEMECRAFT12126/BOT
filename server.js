const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const session = require('express-session');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./config/config');
const logger = require('./utils/logger');
const bot = require('./bot/index');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });

// Expose io globally for bot
global.io = io;

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'web/public')));
app.use(session({
  secret: config.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 86400000 }
}));

// Rate limiting
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Demasiados intentos, espera 15 minutos' } }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 100 }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/api'));

// Serve panel
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/public/index.html'));
});

// Socket.io
io.on('connection', (socket) => {
  logger.info('Panel web conectado: ' + socket.id);
  // Send current state on connect
  const state = bot.getState();
  const client = bot.getClient();
  socket.emit('botStatus', { ...state, ping: client?.ws?.ping || 0 });
  socket.on('disconnect', () => logger.info('Panel desconectado: ' + socket.id));
});

// Start bot
bot.startBot();

// Start server
server.listen(config.PORT, () => {
  logger.info(`🌐 Panel web en http://localhost:${config.PORT}`);
});

// Keep alive
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception: ' + err.message);
  if (global.io) global.io.emit('notification', { type: 'error', title: 'Error Crítico', message: err.message });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection: ' + reason);
});
