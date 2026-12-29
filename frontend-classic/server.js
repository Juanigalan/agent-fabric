const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_URL = process.env.API_URL || 'http://localhost:8080/api';

// En Cloud Run el backend es privado (IAM). El frontend adjunta un ID token de su
// cuenta de servicio en X-Serverless-Authorization; el header Authorization queda
// libre para el JWT de la aplicación. Fuera de Cloud Run no se agrega nada.
const REQUIRE_ID_TOKEN = process.env.BACKEND_ID_TOKEN === 'true' || !!process.env.K_SERVICE;
const METADATA_IDENTITY_URL = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity';
let cachedToken = null;
let cachedTokenExpiresAt = 0;

async function getBackendIdToken() {
  const now = Date.now();
  if (cachedToken && now < cachedTokenExpiresAt) return cachedToken;
  const audience = new URL(API_URL).origin;
  const url = `${METADATA_IDENTITY_URL}?audience=${encodeURIComponent(audience)}&format=full`;
  const response = await fetch(url, { headers: { 'Metadata-Flavor': 'Google' } });
  if (!response.ok) throw new Error(`metadata server respondió ${response.status}`);
  cachedToken = (await response.text()).trim();
  cachedTokenExpiresAt = now + 50 * 60 * 1000; // los ID tokens duran 1 hora
  return cachedToken;
}

app.use('/api', async (req, res, next) => {
  // Authorization lo puede sobrescribir gcloud proxy con la identidad de Google: no se reenvía.
  delete req.headers.authorization;
  if (!REQUIRE_ID_TOKEN) return next();
  try {
    req.headers['x-serverless-authorization'] = `Bearer ${await getBackendIdToken()}`;
    next();
  } catch (err) {
    console.error('ID TOKEN ERROR:', err.message);
    res.status(502).send('Proxy error: no se pudo obtener el token para el backend');
  }
}, (req, res, next) => {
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
