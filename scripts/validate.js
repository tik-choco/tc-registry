#!/usr/bin/env node
// Offline validation of apps.json against schema/apps.schema.json (no dependencies).

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const schemaPath = path.join(root, 'schema', 'apps.schema.json');

// Reject unsupported keywords when visiting a subschema.
const KEYWORDS = new Set([
  '$schema', '$id', '$defs', '$ref', 'title', 'description', 'type', 'required',
  'properties', 'additionalProperties', 'minProperties', 'items', 'minItems',
  'uniqueItems', 'format', 'pattern', 'minimum',
]);

const FORMATS = {
  uuid: (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
  uri: (v) => URL.canParse(v),
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const TYPES = {
  array: Array.isArray,
  object: isObject,
  string: (v) => typeof v === 'string',
  integer: Number.isInteger,
  boolean: (v) => typeof v === 'boolean',
};

function check(schema, value, at, rootSchema, errors) {
  for (const key of Object.keys(schema)) {
    if (!KEYWORDS.has(key)) throw new Error(`Unsupported schema keyword: ${key}`);
  }
  if (schema.$ref) {
    const target = rootSchema.$defs[schema.$ref.replace('#/$defs/', '')];
    if (!target) throw new Error(`Unknown $ref: ${schema.$ref}`);
    check(target, value, at, rootSchema, errors);
  }
  if (schema.type) {
    const types = [schema.type].flat();
    for (const type of types) {
      if (!Object.hasOwn(TYPES, type)) throw new Error(`Unsupported type: ${type}`);
    }
    if (!types.some((type) => TYPES[type](value))) {
      errors.push(`${at}: expected ${types.join(' or ')}`);
      return;
    }
  }
  if (typeof value === 'string') {
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(`${at}: does not match ${schema.pattern}`);
    }
    if (schema.format) {
      if (!FORMATS[schema.format]) throw new Error(`Unsupported format: ${schema.format}`);
      if (!FORMATS[schema.format](value)) errors.push(`${at}: invalid ${schema.format}`);
    }
  }
  if (typeof value === 'number' && value < (schema.minimum ?? -Infinity)) {
    errors.push(`${at}: below minimum`);
  }
  if (Array.isArray(value)) {
    if (value.length < (schema.minItems ?? 0)) errors.push(`${at}: too few items`);
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) {
      errors.push(`${at}: duplicate items`);
    }
    if (schema.items) {
      value.forEach((v, i) => check(schema.items, v, `${at}[${i}]`, rootSchema, errors));
    }
  }
  if (isObject(value)) {
    const props = schema.properties ?? {};
    if (Object.keys(value).length < (schema.minProperties ?? 0)) errors.push(`${at}: is empty`);
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) errors.push(`${at}.${key}: is required`);
    }
    for (const [key, v] of Object.entries(value)) {
      if (Object.hasOwn(props, key)) check(props[key], v, `${at}.${key}`, rootSchema, errors);
      else if (schema.additionalProperties === false) errors.push(`${at}.${key}: unknown field`);
    }
  }
}

/** Returns a list of error messages. An empty list means the data is valid. */
function validate(data, schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'))) {
  const errors = [];
  check(schema, data, 'apps', schema, errors);
  if (!Array.isArray(data)) return errors;

  const ids = new Set();
  data.forEach((app, i) => {
    if (!isObject(app)) return;

    if (typeof app.id === 'string') {
      const id = app.id.toLowerCase();
      if (ids.has(id)) errors.push(`apps[${i}].id: duplicate id`);
      ids.add(id);
    }

    if (typeof app.url === 'string' && typeof app.hostname === 'string' && URL.canParse(app.url)) {
      const { hostname } = new URL(app.url);
      if (app.hostname !== hostname) {
        errors.push(`apps[${i}].hostname: does not match URL hostname`);
      }
    }
  });
  return errors;
}

if (require.main === module) {
  const file = process.argv[2] ?? path.join(root, 'apps.json');
  let errors;
  try {
    errors = validate(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch (err) {
    errors = [err.message];
  }
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('apps.json is valid');
}

module.exports = { validate };
