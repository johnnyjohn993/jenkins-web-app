const test = require('node:test');
const assert = require('node:assert');
const { createServer } = require('./server');

// Boots the server on an ephemeral port so tests never collide.
async function startServer() {
    const server = createServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return server;
}

async function stopServer(server) {
    await new Promise((resolve) => server.close(resolve));
}

test('GET /api/health returns 200 and status ok', async () => {
    const server = await startServer();
    try {
        const { port } = server.address();
        const res = await fetch(`http://127.0.0.1:${port}/api/health`);
        const data = await res.json();

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.headers.get('content-type'), 'application/json');
        assert.strictEqual(data.status, 'ok');
        assert.strictEqual(typeof data.environment, 'string');
    } finally {
        await stopServer(server);
    }
});

test('unknown routes return 404 with a JSON error', async () => {
    const server = await startServer();
    try {
        const { port } = server.address();
        const res = await fetch(`http://127.0.0.1:${port}/no/such/route`);
        const data = await res.json();

        assert.strictEqual(res.status, 404);
        assert.strictEqual(data.error, 'Not Found');
    } finally {
        await stopServer(server);
    }
});

test('responses include the CORS allow-origin header', async () => {
    const server = await startServer();
    try {
        const { port } = server.address();
        const res = await fetch(`http://127.0.0.1:${port}/api/health`);

        assert.strictEqual(res.headers.get('access-control-allow-origin'), '*');
    } finally {
        await stopServer(server);
    }
});
