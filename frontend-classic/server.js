const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_URL = process.env.API_URL || 'http://localhost:8080/api';

app.use('/api', (req, res, next) => {
  console.log('PROXY REQUEST:', req.method, req.url);
  next();
}, createProxyMiddleware({
  target: API_URL,
  changeOrigin: true,
  logLevel: 'debug',
  onError: (err, req, res) => {
    console.error('PROXY ERROR:', err.message);
    res.status(502).send('Proxy error: ' + err.message);
  }
}));

app.use(express.static(path.join(__dirname)));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Agentic Fabric Classic frontend running on http://localhost:${PORT}`);
  console.log(`Proxying /api to ${API_URL}`);
});
