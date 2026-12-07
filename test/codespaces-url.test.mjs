import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { ROOT, readOwnLibrary } from '../scripts/lib.mjs';

/** Loads the component in a sandbox with a minimal H5P stub. */
function loadComponent() {
  const H5P = { jQuery: function jQuery() {}, EventDispatcher: function EventDispatcher() {} };
  const context = vm.createContext({ H5P });
  const script = readOwnLibrary().preloadedJs[0].path;
  vm.runInContext(readFileSync(path.join(ROOT, script), 'utf8'), context);
  return context.H5P.CodeHighlighterGitHubCodespaces;
}

const { buildCodespacesUrl } = loadComponent();

test('builds the basic URL', () => {
  assert.equal(
    buildCodespacesUrl({ repository: 'jalerson/H5P.CodeHighlighterGitHubCodespaces' }),
    'https://codespaces.new/jalerson/H5P.CodeHighlighterGitHubCodespaces'
  );
});

test('adds quickstart, branch and devcontainer_path', () => {
  assert.equal(
    buildCodespacesUrl({
      repository: ' owner/repo ',
      branch: 'feature/x y',
      quickstart: true,
      devcontainerPath: '.devcontainer/python/devcontainer.json'
    }),
    'https://codespaces.new/owner/repo/tree/feature/x%20y?quickstart=1&devcontainer_path=.devcontainer%2Fpython%2Fdevcontainer.json'
  );
});

test('rejects invalid repositories', () => {
  for (const repository of ['', 'owner', 'owner/repo/extra', 'https://github.com/owner/repo', 'owner/<script>']) {
    assert.equal(buildCodespacesUrl({ repository }), null, repository);
  }
});
