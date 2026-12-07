import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  LIBRARIES_DIR,
  ROOT,
  buildContentParams,
  encodeH5PText,
  readExamplesManifest,
  readJson,
  readOwnLibrary
} from '../scripts/lib.mjs';

const manifest = readExamplesManifest();

/** Same algorithm as CodeMirror.H5P.decode (H5P-CodeMirror/codemirror.js). */
function decode(str) {
  return str.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#0*39;/g, '\'')
    .replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

test('encodeH5PText round-trips through CodeMirror.H5P.decode', () => {
  const samples = ['<a href="x">\'&amp;\'</a>', 'x > 0 && y < 1', '"&lt;" literal'];
  for (const sample of samples) {
    assert.equal(decode(encodeH5PText(sample)), sample);
  }
});

test('every example has a unique id, an existing file and a command', () => {
  const ids = new Set();
  for (const example of manifest.examples) {
    assert.ok(!ids.has(example.id), `id duplicado: ${example.id}`);
    ids.add(example.id);
    assert.match(example.id, /^[\w-]+$/);
    assert.ok(existsSync(path.join(ROOT, example.file)), example.file);
    assert.ok(example.command, `${example.id} sem comando`);
  }
});

test('example languages are supported by H5P.CodeHighlighter', { skip: !existsSync(LIBRARIES_DIR) && 'execute npm run setup' }, () => {
  const semantics = readJson(path.join(LIBRARIES_DIR, 'H5P.CodeHighlighter-1.0', 'semantics.json'));
  const languages = semantics.find((field) => field.name === 'language').options.map((option) => option.value);
  for (const example of manifest.examples) {
    assert.ok(languages.includes(example.language), `${example.id}: ${example.language}`);
  }
});

test('content params decode back to the original source', () => {
  for (const example of manifest.examples) {
    const params = buildContentParams(example, { repository: 'owner/repo', l10n: manifest.l10n });
    assert.equal(decode(params.code.params.code), readFileSync(path.join(ROOT, example.file), 'utf8'));
    assert.equal(params.code.library, 'H5P.CodeHighlighter 1.0');
    assert.equal(params.codespaces.repository, 'owner/repo');
    assert.equal(params.l10n.openLabel, manifest.l10n.openLabel);
  }
});

test('manifest repository points to this repository', () => {
  const pkg = readJson(path.join(ROOT, 'package.json'));
  assert.ok(pkg.repository.url.includes(`github.com/${manifest.repository}.git`));
});

test('translations mirror semantics.json', () => {
  // Library fields list options as strings (not translated); select fields as objects.
  const shape = (fields) => fields.map((field) => (field.fields
    ? shape(field.fields)
    : (field.options || []).filter((option) => typeof option === 'object').length));
  const semantics = readJson(path.join(ROOT, 'semantics.json'));
  for (const file of ['.en.json', 'pt-br.json']) {
    const translation = readJson(path.join(ROOT, 'language', file)).semantics;
    assert.deepEqual(shape(translation), shape(semantics), file);
  }
});

test('library.json references existing files', () => {
  const library = readOwnLibrary();
  for (const entry of [...library.preloadedJs, ...library.preloadedCss]) {
    assert.ok(existsSync(path.join(ROOT, entry.path)), entry.path);
  }
});
