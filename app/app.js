const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const page = path.join(__dirname, 'public', 'index.html');

const app = http.createServer((req, res) => {
  if (req.url === '/health') {
    return res.end('OK');
  }

  if (req.url === '/api/info') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({
      version: process.env.APP_VERSION || 'local',
      environment: process.env.APP_ENV || 'dev',
      uptime: Math.floor(process.uptime()),
      server: os.hostname()
    }));
  }

  if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(fs.readFileSync(page));
  }

  res.statusCode = 404;
  res.end('Not Found');
});

module.exports = app;