const test = require('node:test');
const assert = require('node:assert');
const app = require('./app');

test('health check returns OK', async () => {
  await new Promise(resolve => app.listen(0, resolve));
  const res = await fetch(`http://localhost:${app.address().port}/health`);
  assert.strictEqual(await res.text(), 'OK');
  app.close();
});