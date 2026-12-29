// Pruebas del proxy Express (server.js). Ejecutar con: npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { loadConfig, createApp } = require('../server.js');

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}
function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

// Backend simulado: devuelve los headers recibidos para verificar qué reenvía el proxy.
async function startFakeBackend() {
  const received = [];
  const server = http.createServer((req, res) => {
    received.push({ url: req.url, headers: req.headers });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
  });
  const port = await listen(server);
  return { server, port, received };
}

// Metadata server simulado: entrega un ID token y registra la audiencia solicitada.
async function startFakeMetadata() {
  const audiences = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    audiences.push({ audience: url.searchParams.get('audience'), flavor: req.headers['metadata-flavor'] });
    if (req.headers['metadata-flavor'] !== 'Google') {
      res.writeHead(403);
      return res.end();
    }
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('fake-id-token\n');
  });
  const port = await listen(server);
  return { server, port, audiences };
}

async function startFrontend(config) {
  const server = http.createServer(createApp(config));
  const port = await listen(server);
  return { server, port };
}

test('loadConfig: PORT y API_URL por defecto fuera de Cloud Run', () => {
  const config = loadConfig({});
  assert.equal(config.port, 3000);
  assert.equal(config.apiUrl, 'http://localhost:8080/api');
  assert.equal(config.requireIdToken, false);
});

test('loadConfig: PORT inyectado por Cloud Run se respeta', () => {
  const config = loadConfig({ PORT: '8080', API_URL: 'https://backend.run.app/api' });
  assert.equal(config.port, '8080');
});

test('loadConfig: en Cloud Run falla si API_URL no está configurada', () => {
  assert.throws(() => loadConfig({ K_SERVICE: 'agentic-fabric-frontend' }), /API_URL es obligatoria/);
});

test('loadConfig: rechaza una API_URL inválida', () => {
  assert.throws(() => loadConfig({ API_URL: 'no-es-una-url' }));
});

test('loadConfig: en Cloud Run activa el envío de ID token', () => {
  const config = loadConfig({ K_SERVICE: 'agentic-fabric-frontend', API_URL: 'https://backend.run.app/api' });
  assert.equal(config.requireIdToken, true);
});

test('proxy en Cloud Run: envía X-Serverless-Authorization con audiencia = origen del backend', async () => {
  const backend = await startFakeBackend();
  const metadata = await startFakeMetadata();
  const frontend = await startFrontend({
    ...loadConfig({
      K_SERVICE: 'agentic-fabric-frontend',
      API_URL: `http://127.0.0.1:${backend.port}/api`,
      METADATA_IDENTITY_URL: `http://127.0.0.1:${metadata.port}/identity`,
    }),
  });
  try {
    const res = await fetch(`http://127.0.0.1:${frontend.port}/api/initiatives`, {
      headers: { Authorization: 'Bearer identidad-google', 'X-App-Token': 'jwt-app' },
    });
    assert.equal(res.status, 200);

    assert.equal(backend.received.length, 1);
    const sent = backend.received[0];
    // La ruta llega al backend con el context-path /api.
    assert.equal(sent.url, '/api/initiatives');
    // El ID token va en X-Serverless-Authorization y el JWT de la app en X-App-Token.
    assert.equal(sent.headers['x-serverless-authorization'], 'Bearer fake-id-token');
    assert.equal(sent.headers['x-app-token'], 'jwt-app');
    // Authorization del cliente no se reenvía.
    assert.equal(sent.headers.authorization, undefined);

    assert.equal(metadata.audiences[0].audience, `http://127.0.0.1:${backend.port}`);
    assert.equal(metadata.audiences[0].flavor, 'Google');
  } finally {
    await close(frontend.server);
    await close(backend.server);
    await close(metadata.server);
  }
});

test('proxy en Cloud Run: el ID token se cachea entre solicitudes', async () => {
  const backend = await startFakeBackend();
  const metadata = await startFakeMetadata();
  const frontend = await startFrontend(loadConfig({
    K_SERVICE: 'agentic-fabric-frontend',
    API_URL: `http://127.0.0.1:${backend.port}/api`,
    METADATA_IDENTITY_URL: `http://127.0.0.1:${metadata.port}/identity`,
  }));
  try {
    await fetch(`http://127.0.0.1:${frontend.port}/api/a`);
    await fetch(`http://127.0.0.1:${frontend.port}/api/b`);
    assert.equal(metadata.audiences.length, 1);
    assert.equal(backend.received.length, 2);
  } finally {
    await close(frontend.server);
    await close(backend.server);
    await close(metadata.server);
  }
});

test('proxy en Cloud Run: si el metadata server falla responde 502 sin llamar al backend', async () => {
  const backend = await startFakeBackend();
  const frontend = await startFrontend(loadConfig({
    K_SERVICE: 'agentic-fabric-frontend',
    API_URL: `http://127.0.0.1:${backend.port}/api`,
    METADATA_IDENTITY_URL: 'http://127.0.0.1:9/identity', // puerto cerrado
  }));
  try {
    const res = await fetch(`http://127.0.0.1:${frontend.port}/api/initiatives`);
    assert.equal(res.status, 502);
    assert.equal(backend.received.length, 0);
  } finally {
    await close(frontend.server);
    await close(backend.server);
  }
});

test('proxy fuera de Cloud Run: no agrega ID token pero reenvía X-App-Token', async () => {
  const backend = await startFakeBackend();
  const frontend = await startFrontend(loadConfig({ API_URL: `http://127.0.0.1:${backend.port}/api` }));
  try {
    const res = await fetch(`http://127.0.0.1:${frontend.port}/api/initiatives`, {
      headers: { 'X-App-Token': 'jwt-app' },
    });
    assert.equal(res.status, 200);
    const sent = backend.received[0];
    assert.equal(sent.headers['x-serverless-authorization'], undefined);
    assert.equal(sent.headers['x-app-token'], 'jwt-app');
  } finally {
    await close(frontend.server);
    await close(backend.server);
  }
});

test('sirve los archivos estáticos del frontend sin pasar por el proxy', async () => {
  const backend = await startFakeBackend();
  const frontend = await startFrontend(loadConfig({ API_URL: `http://127.0.0.1:${backend.port}/api` }));
  try {
    const res = await fetch(`http://127.0.0.1:${frontend.port}/index.html`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<html/i);
    assert.equal(backend.received.length, 0);
  } finally {
    await close(frontend.server);
    await close(backend.server);
  }
});
