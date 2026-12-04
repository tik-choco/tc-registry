const test = require('node:test');
const assert = require('node:assert/strict');

const { validate } = require('../scripts/validate.js');
const { evaluate, count, load } = require('../scripts/evaluate.js');

const base = {
  id: '00000000-0000-4000-8000-000000000001',
  url: 'https://example.com/',
  title: 'Example',
  hostname: 'example.com',
  addedAt: 0,
};

test('apps.json is valid', () => {
  assert.deepEqual(validate(load('apps.json')), []);
});

test('optional metadata is accepted', () => {
  const app = {
    ...base,
    description: 'Fictional app',
    categories: ['productivity'],
    exampleTasks: ['Do a thing'],
    inputFormats: [{ mimeType: 'application/pdf', extensions: ['.pdf'] }],
    outputFormats: [{ mimeType: 'text/markdown' }],
    integrations: [{ app: 'Other', direction: 'send', method: 'url' }],
    mcp: { provides: false, consumes: false },
    requirements: { pwa: true, offline: 'partial', aiKey: 'optional' },
  };
  assert.deepEqual(validate([base, { ...app, id: '00000000-0000-4000-8000-000000000002' }]), []);
});

test('invalid data is rejected', () => {
  const { title, ...noTitle } = base;
  for (const data of [
    {},
    [noTitle],
    [{ ...base, addedAt: '0' }],
    [{ ...base, categories: 'productivity' }],
    [{ ...base, requirements: { offline: true } }],
    [{ ...base, apiKey: 'x' }],
    [{ ...base, mcp: { provides: false, consumes: false, token: 'x' } }],
    [base, base],
  ]) {
    assert.notDeepEqual(validate(data), [], JSON.stringify(data));
  }
});

test('there are 10 tasks, including ones with no matching app', () => {
  const tasks = load('eval/tasks.json');
  assert.equal(tasks.length, 10);
  assert.ok(tasks.some((t) => t.expected.apps.length === 0));
});

test('recorded results for the current catalog', () => {
  const rows = evaluate(load('apps.json'), load('eval/tasks.json'));
  assert.deepEqual(count(rows, 'metadata'), { correct: 0, wrong: 0, undetermined: 10 });
});

test('complete metadata decides both a match and "no match" (fictional data)', () => {
  const catalog = ['TC Meeting', 'TC Note', 'TC Storage'].map((title) => ({
    ...base,
    title,
    description: title === 'TC Note' ? 'memo' : 'other',
    inputFormats: [{ mimeType: 'text/plain' }],
    outputFormats: [{ mimeType: 'text/markdown' }],
    integrations: [{ app: 'Other', direction: 'send', method: 'url' }],
  }));
  const [hit, none] = evaluate(catalog, [
    { id: 'a', needs: { terms: [['memo']] }, expected: { apps: ['TC Note'], link: null } },
    { id: 'b', needs: { terms: [['train']] }, expected: { apps: [], link: null } },
  ]);
  assert.equal(hit.metadata.result, 'correct');
  assert.equal(none.metadata.result, 'correct');
});
