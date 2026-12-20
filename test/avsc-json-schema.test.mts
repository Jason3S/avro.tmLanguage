import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { suite, test } from 'node:test';

import { Ajv } from 'ajv';
import draft06MetaSchema from 'ajv/dist/refs/json-schema-draft-06.json' with { type: 'json' };

const repoRoot = resolve(import.meta.dirname, '..');

const ajv = new Ajv();
ajv.addMetaSchema(draft06MetaSchema);
const validate = ajv.compile(readJson('avro-avsc-json-schema.json'));

suite('accepts the samples', () => {
  const samples = globSync('samples/**/*.avsc', { cwd: repoRoot });
  assert(samples.length > 0);

  for (const sample of samples) {
    test(sample, () => {
      assert(validate(readJson(sample)), ajv.errorsText(validate.errors));
    });
  }
});

suite('accepts what Avro allows', () => {
  const allowed = {
    'an alias that is not a valid name': { type: 'record', name: 'A', fields: [], aliases: ['a-b'] },
    'an array with its own metadata': { type: 'array', items: 'int', name: 'a.b' },
    'a map with its own metadata': { type: 'map', values: 'int', name: 'my-map' },
    'an unknown logical type': { type: 'int', logicalType: 'unknown' },
    'an empty namespace': { type: 'record', name: 'A', namespace: '', fields: [] },
    'a namespace with several parts': { type: 'record', name: 'A', namespace: 'org.example.a_1', fields: [] },
  };

  for (const [name, schema] of Object.entries(allowed)) {
    test(name, () => {
      assert(validate(schema), ajv.errorsText(validate.errors));
    });
  }
});

suite('rejects mistakes', () => {
  const mistakes = {
    'an unknown primitive type': { type: 'text' },
    'a record without fields': { type: 'record', name: 'A' },
    'an error without a name': { type: 'error', fields: [] },
    'a field without a type': { type: 'record', name: 'A', fields: [{ name: 'a' }] },
    'a field name with a dot': { type: 'record', name: 'A', fields: [{ name: 'a.b', type: 'int' }] },
    'a record name with a dash': { type: 'record', name: 'A-B', fields: [] },
    'a namespace that ends with a dot': { type: 'record', name: 'A', namespace: 'org.example.', fields: [] },
    'a record name that ends with a dot': { type: 'record', name: 'org.example.', fields: [] },
    'an enum symbol with a dot': { type: 'enum', name: 'A', symbols: ['a.b'] },
    'an alias that is not a string': { type: 'record', name: 'A', fields: [], aliases: [1] },
    'a logical type that is not a string, on a primitive': { type: 'int', logicalType: 1 },
    'a logical type that is not a string, on a record': { type: 'record', name: 'A', fields: [], logicalType: 1 },
    'a logical type that is not a string, on an enum': { type: 'enum', name: 'A', symbols: [], logicalType: 1 },
    'a logical type that is not a string, on an array': { type: 'array', items: 'int', logicalType: 1 },
    'a logical type that is not a string, on a map': { type: 'map', values: 'int', logicalType: 1 },
    'a logical type that is not a string, on a fixed': { type: 'fixed', name: 'A', size: 1, logicalType: 1 },
  };

  for (const [mistake, schema] of Object.entries(mistakes)) {
    test(mistake, () => {
      assert.equal(validate(schema), false);
    });
  }
});

test('rejects a long invalid namespace quickly', () => {
  const namespace = 'a'.repeat(30) + '-';
  const start = performance.now();
  assert.equal(validate({ type: 'record', name: 'A', namespace, fields: [] }), false);
  assert(performance.now() - start < 1000);
});

function readJson(file: string) {
  return JSON.parse(readFileSync(resolve(repoRoot, file), 'utf8'));
}
