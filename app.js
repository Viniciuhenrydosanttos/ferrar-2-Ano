const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.set('trust proxy', true);
app.use(express.static(path.join(__dirname, 'public')));

let totalScans = 0;
let recentScans = [];

// Rota chamada quando alguém abre o QR (ex: /scan)
app.get('/scan', (req, res) => {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const ua = req.get('User-Agent') || '';
  const time = new Date().toISOString();

  totalScans += 1;
  recentScans.unshift({ ip, time, ua });
  if (recentScans.length > 50) recentScans.pop();

  io.emit('update', { totalScans, recentScans });

  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width,initial-scale=1"/>
        <title>Scan recebido</title>
        <style>
          body{font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center}
        </style>
      </head>
      <body>
        <h1>Obrigado — seu acesso foi registrado.</h1>
        <p>Você pode fechar esta página.</p>
        <script>
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        </script>
      </body>
    </html>
  `);
});

// Endpoint para monitoramento em JSON (opcional)
app.get('/status.json', (req, res) => {
  res.json({ totalScans, recentScans });
});

// Envia dados iniciais pro monitor quando ele conecta
io.on('connection', (socket) => {
  socket.emit('update', { totalScans, recentScans });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`✅ Servidor rodando em: http://localhost:${PORT}`);
  console.log(`📱 Página de scan: http://localhost:${PORT}/scan`);
  console.log(`💻 Monitor: http://localhost:${PORT}/monitor.html`);
});
