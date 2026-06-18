const { Client, GatewayIntentBits, Collection, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const logger = require('../utils/logger');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
  ]
});

client.commands = new Collection();
global.botStatus = {
  online: false,
  ping: 0,
  guilds: 0,
  uptime: 0,
  startTime: null,
  lastError: null
};

// Load commands from JSON
function loadCommands() {
  try {
    const raw = fs.readFileSync(config.COMMANDS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    logger.error('Error loading commands: ' + e.message);
    return [];
  }
}

client.on('ready', () => {
  logger.info(`Bot online: ${client.user.tag}`);
  global.botStatus.online = true;
  global.botStatus.startTime = Date.now();
  global.botStatus.guilds = client.guilds.cache.size;

  client.user.setPresence({
    status: 'online',
    activities: [{ name: config.BOT_ACTIVITY, type: ActivityType.Playing }]
  });

  // Emit to panel via global event emitter
  if (global.panelEmitter) {
    global.panelEmitter.emit('botStatus', { type: 'ready', tag: client.user.tag });
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(config.BOT_PREFIX)) return;

  const args = message.content.slice(config.BOT_PREFIX.length).trim().split(/ +/);
  const commandName = args.shift().toLowerCase();

  const commands = loadCommands();
  const cmd = commands.find(c => c.name === commandName && c.enabled);

  if (!cmd) return;

  // Track usage
  cmd.uses = (cmd.uses || 0) + 1;
  fs.writeFileSync(config.COMMANDS_FILE, JSON.stringify(commands, null, 2));

  // Build response with variables
  let response = cmd.response
    .replace('{ping}', client.ws.ping)
    .replace('{serverName}', message.guild?.name || 'DM')
    .replace('{memberCount}', message.guild?.memberCount || 0)
    .replace('{channelCount}', message.guild?.channels.cache.size || 0)
    .replace('{args}', args.join(' ') || '...')
    .replace('{user}', message.author.username)
    .replace('{commandList}', commands.filter(c => c.enabled).map(c => `\`${config.BOT_PREFIX}${c.name}\` - ${c.description}`).join('\n'));

  try {
    await message.reply(response);

    const logEntry = {
      timestamp: new Date().toISOString(),
      type: 'command',
      command: commandName,
      user: message.author.tag,
      guild: message.guild?.name || 'DM',
      channel: message.channel.name || 'DM'
    };
    logger.info(JSON.stringify(logEntry));

    if (global.panelEmitter) {
      global.panelEmitter.emit('commandUsed', logEntry);
    }
  } catch (err) {
    logger.error('Error responding to command: ' + err.message);
    global.botStatus.lastError = err.message;
  }
});

client.on('error', (err) => {
  logger.error('Discord client error: ' + err.message);
  global.botStatus.online = false;
  global.botStatus.lastError = err.message;
  if (global.panelEmitter) {
    global.panelEmitter.emit('botError', { message: err.message });
  }
});

client.on('disconnect', () => {
  logger.warn('Bot disconnected!');
  global.botStatus.online = false;
  if (global.panelEmitter) {
    global.panelEmitter.emit('botStatus', { type: 'disconnected' });
  }
});

// Ping updater
setInterval(() => {
  if (client.ws) {
    global.botStatus.ping = client.ws.ping;
    global.botStatus.uptime = global.botStatus.startTime ? Date.now() - global.botStatus.startTime : 0;
    global.botStatus.guilds = client.guilds.cache.size;
  }
}, 5000);

// Auto-reconnect
function startBot() {
  client.login(config.DISCORD_TOKEN).catch(err => {
    logger.error('Login failed: ' + err.message);
    global.botStatus.online = false;
    global.botStatus.lastError = err.message;
    setTimeout(startBot, 10000); // retry after 10s
  });
}

startBot();

module.exports = client;
