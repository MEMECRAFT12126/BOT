# 🤖 Discord Bot Panel

Panel web de gestión para tu bot de Discord.

## 🚀 Inicio rápido
```bash
npm install
npm start
```

## 🔐 Acceso al panel
- URL: http://localhost:3000
- Usuario: admin
- Contraseña: Admin@12345

## ⚙️ Variables de entorno (.env)
- DISCORD_BOT_TOKEN — Token del bot
- GUILD_ID — ID de tu servidor
- ADMIN_USER / ADMIN_PASS — Credenciales del panel
- PORT — Puerto (default: 3000)
- BOT_PREFIX — Prefijo de comandos (default: !)

## 📋 Comandos incluidos
- !ping — Latencia del bot
- !info — Info del servidor
- !ayuda — Lista de comandos
- !say <texto> — El bot repite el texto

## 🔧 Variables en respuestas
{user} {serverName} {memberCount} {channelCount} {ping} {args}

## 📁 Estructura
```
├── bot/index.js       — Bot de Discord
├── web/
│   ├── routes.js      — API REST
│   └── public/        — Panel HTML
├── config/
│   ├── config.js      — Configuración
│   └── commands.json  — Comandos
├── utils/
│   ├── logger.js      — Sistema de logs
│   └── auth.js        — Autenticación JWT
├── logs/              — Archivos de log
├── server.js          — Servidor principal
└── .env               — Variables de entorno
```

## 🌐 Hosting 24/7
Para mantener el bot activo:
- **Railway**: conecta el repo y despliega
- **Render**: free tier con auto-restart
- **VPS**: usa PM2 → `pm2 start server.js --name bot-panel`
