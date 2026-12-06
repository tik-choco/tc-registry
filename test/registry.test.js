const test = require('node:test');
const assert = require('node:assert/strict');

const catalog = require('../apps.json');
const { validate } = require('../scripts/validate.js');

const base = {
  id: '00000000-0000-4000-8000-000000000001',
  url: 'https://example.com/',
  title: 'Example',
  hostname: 'example.com',
  addedAt: 0,
};

test('apps.json is valid', () => {
  assert.deepEqual(validate(catalog), []);
});

test('legacy entries and entries with metadata can coexist', () => {
  const app = {
    ...base,
    id: '00000000-0000-4000-8000-000000000002',
    description: { en: 'Write notes', ja: 'ノートを書く' },
    categories: ['productivity'],
    formats: ['text/markdown', '.md'],
    integrations: ['Example Documents'],
    mcp: false,
    requirements: ['Browser with local storage'],
  };
  assert.deepEqual(validate([base, app]), []);
  assert.deepEqual(validate([{ ...base, description: 'Write notes' }]), []);
  assert.deepEqual(validate([{ ...base, mcp: true }]), []);
});

test('invalid catalog structure and required fields are rejected', () => {
  const { title, ...noTitle } = base;
  for (const data of [
    {},
    [noTitle],
    [{ ...base, addedAt: '0' }],
    [base, base],
  ]) {
    assert.notDeepEqual(validate(data), [], JSON.stringify(data));
  }
});

test('IDs are unique regardless of letter case', () => {
  const app = { ...base, id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
  assert.deepEqual(validate([app, { ...app, id: app.id.toUpperCase() }]), [
    'apps[1].id: duplicate id',
  ]);
});

test('hostname must match the URL hostname', () => {
  assert.deepEqual(validate([{ ...base, url: 'https://EXAMPLE.com:8443/' }]), []);
  assert.deepEqual(validate([{ ...base, hostname: 'example.org' }]), [
    'apps[0].hostname: does not match URL hostname',
  ]);
});

test('invalid metadata types and empty values are rejected', () => {
  for (const metadata of [
    { description: {} },
    { description: ' ' },
    { description: { ja: ' ' } },
    { description: { fr: 'Écrire' } },
    { categories: 'productivity' },
    { formats: [] },
    { formats: ['.md', '.md'] },
    { formats: [{ mimeType: 'text/markdown' }] },
    { integrations: [{ app: 'Example Documents' }] },
    { mcp: { provides: false, consumes: false } },
    { requirements: { offline: 'partial' } },
  ]) {
    assert.notDeepEqual(validate([{ ...base, ...metadata }]), [], JSON.stringify(metadata));
  }
});

test('separate credential and permission fields are rejected', () => {
  const errors = validate([{
    ...base,
    apiKey: 'example',
    permissions: ['example'],
    description: { en: 'Write notes', token: 'example' },
  }]);
  assert.deepEqual(errors, [
    'apps[0].apiKey: unknown field',
    'apps[0].permissions: unknown field',
    'apps[0].description.token: unknown field',
  ]);
});
