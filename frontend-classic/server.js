const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const DEFAULT_METADATA_IDENTITY_URL =
  'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity';
const TOKEN_TTL_MS = 50 * 60 * 1000; // los ID tokens duran 1 hora

// Configuración desde variables de entorno.
// - PORT: Cloud Run la inyecta automáticamente (por defecto 3000 en local).
// - API_URL: URL del backend incluyendo el context-path, p. ej. https://<backend>.run.app/api.
//   Obligatoria en Cloud Run; en local por defecto http://localhost:8080/api.
// - BACKEND_ID_TOKEN=true fuerza el envío de ID token fuera de Cloud Run (útil para pruebas).
function loadConfig(env = process.env) {
  const onCloudRun = !!env.K_SERVICE;
  const apiUrl = env.API_URL || (onCloudRun ? '' : 'http://localhost:8080/api');
  if (!apiUrl) {
    throw new Error('API_URL es obligatoria en Cloud Run (p. ej. https://<backend>.run.app/api)');
  }
  new URL(apiUrl); // falla rápido si la URL es inválida
  return {
    port: env.PORT || 3000,
    apiUrl,
    requireIdToken: env.BACKEND_ID_TOKEN === 'true' || onCloudRun,
    metadataIdentityUrl: env.METADATA_IDENTITY_URL || DEFAULT_METADATA_IDENTITY_URL,
  };
}

// En Cloud Run el backend es privado (IAM). El frontend adjunta un ID token de su
// cuenta de servicio en X-Serverless-Authorization; Cloud Run valida ese header contra IAM
// y reenvía Authorization intacto al contenedor. El JWT de la aplicación viaja en X-App-Token.
function createIdTokenProvider({ apiUrl, metadataIdentityUrl }) {
  const audience = new URL(apiUrl).origin;
  let cachedToken = null;
  let cachedTokenExpiresAt = 0;

  return async function getBackendIdToken() {
    const now = Date.now();
    if (cachedToken && now < cachedTokenExpiresAt) return cachedToken;
    const url = `${metadataIdentityUrl}?audience=${encodeURIComponent(audience)}&format=full`;
    const response = await fetch(url, { headers: { 'Metadata-Flavor': 'Google' } });
    if (!response.ok) throw new Error(`metadata server respondió ${response.status}`);
    cachedToken = (await response.text()).trim();
    cachedTokenExpiresAt = now + TOKEN_TTL_MS;
    return cachedToken;
  };
}

function createApp(config) {
  const app = express();
  const getBackendIdToken = config.requireIdToken ? createIdTokenProvider(config) : null;

  app.use('/api', async (req, res, next) => {
    // Authorization lo puede sobrescribir gcloud proxy con la identidad de Google: no se reenvía.
    delete req.headers.authorization;
    if (!getBackendIdToken) return next();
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
    target: config.apiUrl,
    changeOrigin: true,
    logLevel: 'debug',
    onError: (err, req, res) => {
      console.error('PROXY ERROR:', err.message);
      res.status(502).send('Proxy error: ' + err.message);
    }
  }));

  app.use(express.static(path.join(__dirname)));
  return app;
}

module.exports = { loadConfig, createApp };

if (require.main === module) {
  const config = loadConfig();
  createApp(config).listen(config.port, '0.0.0.0', () => {
    console.log(`Agentic Fabric Classic frontend running on http://localhost:${config.port}`);
    console.log(`Proxying /api to ${config.apiUrl}`);
  });
}
