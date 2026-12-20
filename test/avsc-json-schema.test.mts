import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { suite, test } from 'node:test';

import { Ajv } from 'ajv';

const repoRoot = resolve(import.meta.dirname, '..');

const ajv = new Ajv();
ajv.addMetaSchema(readJson('node_modules/ajv/dist/refs/json-schema-draft-06.json'));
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

suite('rejects mistakes', () => {
  const mistakes = {
    'an unknown primitive type': { type: 'text' },
    'a record without fields': { type: 'record', name: 'A' },
    'an error without a name': { type: 'error', fields: [] },
    'a field without a type': { type: 'record', name: 'A', fields: [{ name: 'a' }] },
    'a field name with a dot': { type: 'record', name: 'A', fields: [{ name: 'a.b', type: 'int' }] },
    'a record name with a dash': { type: 'record', name: 'A-B', fields: [] },
    'a record name that ends with a dot': { type: 'record', name: 'org.example.', fields: [] },
    'a logical type that is not a string': { type: 'int', logicalType: 1 },
  };

  for (const [mistake, schema] of Object.entries(mistakes)) {
    test(mistake, () => {
      assert.equal(validate(schema), false);
    });
  }
});

function readJson(file: string) {
  return JSON.parse(readFileSync(resolve(repoRoot, file), 'utf8'));
}
