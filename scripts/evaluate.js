#!/usr/bin/env node
// Offline evaluation: can an app be chosen for a task from the catalog alone?
//
// Rules:
// - An app matches only if the catalog states everything the task needs.
// - "No matching app" is concluded only if every candidate describes the needed
//   kinds of information. Missing information is "undetermined", not "no".

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const CANDIDATES = ['TC Meeting', 'TC Note', 'TC Storage'];

const includesTerm = (text, group) =>
  group.some((term) => text.toLowerCase().includes(term.toLowerCase()));

function textOf(app) {
  return [app.title, app.description, ...(app.categories ?? []), ...(app.exampleTasks ?? [])]
    .filter(Boolean)
    .join('\n');
}

function missingFields(app, needs) {
  const missing = [];
  if (!app.description && !app.exampleTasks) missing.push('description/exampleTasks');
  if (needs.input && !app.inputFormats) missing.push('inputFormats');
  if (needs.output && !app.outputFormats) missing.push('outputFormats');
  if (needs.sendTo && !app.integrations) missing.push('integrations');
  return missing;
}

function matches(app, needs) {
  const has = (formats, mime) => (formats ?? []).some((f) => f.mimeType === mime);
  return (
    needs.terms.every((group) => includesTerm(textOf(app), group)) &&
    (!needs.input || has(app.inputFormats, needs.input)) &&
    (!needs.output || has(app.outputFormats, needs.output)) &&
    (!needs.sendTo ||
      (app.integrations ?? []).some((l) => l.app === needs.sendTo && l.direction === 'send'))
  );
}

function selectByMetadata(apps, needs) {
  const found = apps.filter((app) => matches(app, needs));
  const reasons = apps.flatMap((app) => {
    const missing = missingFields(app, needs);
    return missing.length ? [`${app.title}: ${missing.join(', ')} 未記入`] : [];
  });
  if (found.length) {
    const links = needs.sendTo
      ? found.flatMap((app) =>
          app.integrations
            .filter((l) => l.app === needs.sendTo && l.direction === 'send')
            .map((l) => ({ to: l.app, method: l.method })),
        )
      : [];
    return { apps: found.map((a) => a.title), link: links[0] ?? null, reasons: [] };
  }
  if (reasons.length) return { apps: null, link: null, reasons };
  return { apps: [], link: null, reasons: [] };
}

// Current behaviour: only the name is known. A name can suggest an app, but can
// never show that no app fits, nor how apps are linked.
function selectByName(apps, needs) {
  const found = apps.filter((app) => needs.terms.some((group) => includesTerm(app.title, group)));
  return { apps: found.length ? found.map((a) => a.title) : null, link: null };
}

function judge(selected, expected) {
  if (selected.apps === null) return 'undetermined';
  const sameApps =
    JSON.stringify([...selected.apps].sort()) === JSON.stringify([...expected.apps].sort());
  const sameLink = (selected.link?.to ?? null) === (expected.link?.to ?? null);
  return sameApps && sameLink ? 'correct' : 'wrong';
}

function evaluate(catalog, tasks) {
  const apps = CANDIDATES.map((title) => {
    const app = catalog.find((a) => a.title === title);
    if (!app) throw new Error(`Not in catalog: ${title}`);
    return app;
  });
  return tasks.map(({ id, task, needs, expected }) => {
    const metadata = selectByMetadata(apps, needs);
    const name = selectByName(apps, needs);
    return {
      id,
      task,
      expected,
      metadata: { ...metadata, result: judge(metadata, expected) },
      name: { ...name, result: judge(name, expected) },
    };
  });
}

const count = (rows, key) =>
  rows.reduce((acc, r) => ({ ...acc, [r[key].result]: acc[r[key].result] + 1 }), {
    correct: 0,
    wrong: 0,
    undetermined: 0,
  });

const load = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

if (require.main === module) {
  const rows = evaluate(load('apps.json'), load('eval/tasks.json'));
  const show = (apps) => (apps === null ? '?' : apps.join('+') || 'none');
  for (const r of rows) {
    console.log(
      `${r.id} expected=${show(r.expected.apps)} ` +
        `metadata=${show(r.metadata.apps)}(${r.metadata.result}) ` +
        `name=${show(r.name.apps)}(${r.name.result})`,
    );
    for (const reason of r.metadata.reasons) console.log(`    ${reason}`);
  }
  console.log('metadata', JSON.stringify(count(rows, 'metadata')));
  console.log('name    ', JSON.stringify(count(rows, 'name')));
}

module.exports = { evaluate, count, load };
