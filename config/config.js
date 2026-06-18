require('dotenv').config();
const path = require('path');

module.exports = {
  DISCORD_TOKEN: process.env.DISCORD_BOT_TOKEN,
  GUILD_ID: process.env.GUILD_ID || null,
  PORT: process.env.PORT || 3000,
  SESSION_SECRET: process.env.SESSION_SECRET || 'superSecretSession2024!',
  JWT_SECRET: process.env.JWT_SECRET || 'superSecretJWT2024!',
  ADMIN_USER: process.env.ADMIN_USER || 'admin',
  ADMIN_PASS: process.env.ADMIN_PASS || 'Admin@12345',
  BOT_PREFIX: process.env.BOT_PREFIX || '!',
  BOT_ACTIVITY: process.env.BOT_ACTIVITY || 'Gestionado por Panel Web',
  COMMANDS_FILE: path.join(__dirname, 'commands.json'),
  LOGS_DIR: path.join(__dirname, '..', 'logs')
};
