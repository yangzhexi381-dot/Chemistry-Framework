const assert = require('node:assert/strict');
const { test } = require('node:test');

test('translation chunks respect the UTF-8 byte limit and keep unusual symbols', async () => {
  const { splitForTranslation } = await import('../literature/translation.mjs');
  const text = 'Reaction: NO₂⁻ → N₂. '.repeat(90) + '\n\n' + '🧪'.repeat(130);
  const chunks = splitForTranslation(text);
  assert.ok(chunks.every(chunk => Buffer.byteLength(chunk) <= 480));
  assert.equal(chunks.join('').replace(/\s/g, ''), text.replace(/\s/g, ''));
  assert.deepEqual(splitForTranslation(' \n '), []);
});
