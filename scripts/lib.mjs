// Shared helpers for the dev player, the packer and the tests.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIBRARIES_DIR = path.join(ROOT, '.h5p-libraries');
export const EXAMPLES_MANIFEST = path.join(ROOT, 'examples', 'examples.json');

/** Extensions accepted by the default H5P file whitelist (subset). */
export const ALLOWED_EXTENSIONS = new Set([
  'json', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'tif', 'tiff', 'svg', 'eot', 'ttf',
  'woff', 'woff2', 'otf', 'webm', 'mp4', 'ogg', 'mp3', 'm4a', 'wav', 'txt', 'pdf',
  'xml', 'csv', 'md', 'js', 'css', 'vtt', 'webvtt'
]);

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** library.json of this repository (the component itself). */
export function readOwnLibrary() {
  return readJson(path.join(ROOT, 'library.json'));
}

export function libraryFolderName(library) {
  return `${library.machineName}-${library.majorVersion}.${library.minorVersion}`;
}

export function libraryString(library) {
  return `${library.machineName} ${library.majorVersion}.${library.minorVersion}`;
}

/**
 * Files of this repository that belong to the H5P library, relative to ROOT.
 * Everything else (dev player, examples, scripts...) is excluded.
 */
export function ownLibraryFiles() {
  const library = readOwnLibrary();
  const files = new Set(['library.json', 'semantics.json', 'icon.svg']);
  for (const entry of [...(library.preloadedJs || []), ...(library.preloadedCss || [])]) {
    files.add(entry.path);
  }
  const languageDir = path.join(ROOT, 'language');
  if (existsSync(languageDir)) {
    for (const name of readdirSync(languageDir)) {
      if (name.endsWith('.json')) {
        files.add(`language/${name}`);
      }
    }
  }
  return [...files].filter((file) => existsSync(path.join(ROOT, file)));
}

/** Lists files of a directory recursively, skipping dotfiles and non-whitelisted extensions. */
export function listPackableFiles(dir, base = dir) {
  const result = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name.startsWith('_')) {
      continue;
    }
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      result.push(...listPackableFiles(full, base));
    }
    else if (ALLOWED_EXTENSIONS.has(path.extname(name).slice(1).toLowerCase())) {
      result.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return result;
}

/** Reads library.json of every downloaded dependency, keyed by "Machine.Name-1.0". */
export function readInstalledLibraries() {
  const libraries = new Map();
  if (!existsSync(LIBRARIES_DIR)) {
    return libraries;
  }
  for (const folder of readdirSync(LIBRARIES_DIR)) {
    const file = path.join(LIBRARIES_DIR, folder, 'library.json');
    if (existsSync(file)) {
      libraries.set(folder, readJson(file));
    }
  }
  return libraries;
}

/**
 * Resolves the dependency closure (preloaded + editor) of this library.
 * @returns {{folders: string[], missing: string[]}}
 */
export function resolveDependencies({ includeEditor = false } = {}) {
  const installed = readInstalledLibraries();
  const own = readOwnLibrary();
  const ownFolder = libraryFolderName(own);
  const folders = [];
  const missing = [];
  const visit = (library) => {
    const deps = [...(library.preloadedDependencies || []), ...(library.dynamicDependencies || [])];
    if (includeEditor) {
      deps.push(...(library.editorDependencies || []));
    }
    for (const dep of deps) {
      const folder = libraryFolderName(dep);
      if (folder === ownFolder || folders.includes(folder) || missing.includes(folder)) {
        continue;
      }
      const lib = installed.get(folder);
      if (!lib) {
        missing.push(folder);
        continue;
      }
      folders.push(folder);
      visit(lib);
    }
  };
  visit(own);
  return { folders, missing };
}

/** Emulates PHP htmlspecialchars(ENT_QUOTES, double_encode=true), as expected by CodeMirror.H5P.decode. */
export function encodeH5PText(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#039;')
    .replace(/"/g, '&quot;');
}

/** Deterministic UUID-like id so generated content is stable between requests. */
export function stableUuid(seed) {
  const hex = createHash('sha1').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function readExamplesManifest() {
  return readJson(EXAMPLES_MANIFEST);
}

/**
 * Repository the Codespaces button points to. Inside a codespace GitHub sets
 * GITHUB_REPOSITORY, so forks / repos created from the template point to themselves.
 */
export function resolveRepository(manifest = readExamplesManifest()) {
  return process.env.H5P_CODESPACES_REPOSITORY || process.env.GITHUB_REPOSITORY || manifest.repository;
}

export function findExample(id, manifest = readExamplesManifest()) {
  return manifest.examples.find((example) => example.id === id);
}

/**
 * Builds content/content.json params for an example.
 * @param {object} example Entry of examples/examples.json.
 * @param {{repository: string, l10n?: object}} options
 */
export function buildContentParams(example, { repository, l10n = {} }) {
  const source = readFileSync(path.join(ROOT, example.file), 'utf8');
  return {
    code: {
      library: 'H5P.CodeHighlighter 1.0',
      params: {
        language: example.language,
        code: encodeH5PText(source),
        lineNumbers: true,
        readOnly: true,
        maxHeight: example.maxHeight || 0,
        highlightLines: example.highlightLines || '',
        advancedOptions: {
          lineWrapping: true,
          foldGutter: true,
          matchTags: example.language === 'HTML',
          tabSize: example.tabSize || 2,
          firstLineNumber: 1
        }
      },
      subContentId: stableUuid(`code:${example.id}`),
      metadata: {
        contentType: 'Code Highlighter',
        license: 'U',
        title: example.title
      }
    },
    codespaces: {
      repository,
      branch: example.branch || '',
      devcontainerPath: example.devcontainerPath || '',
      quickstart: example.quickstart !== false,
      command: example.command || '',
      position: example.position || 'below'
    },
    l10n: { ...l10n, ...(example.l10n || {}) }
  };
}

/** Builds h5p.json for an example. */
export function buildH5PJson(example) {
  const own = readOwnLibrary();
  const { folders } = resolveDependencies();
  const installed = readInstalledLibraries();
  return {
    title: example.title,
    language: 'und',
    mainLibrary: own.machineName,
    embedTypes: ['iframe'],
    license: 'U',
    defaultLanguage: 'en',
    preloadedDependencies: [
      { machineName: own.machineName, majorVersion: own.majorVersion, minorVersion: own.minorVersion },
      ...folders.map((folder) => {
        const lib = installed.get(folder);
        return { machineName: lib.machineName, majorVersion: lib.majorVersion, minorVersion: lib.minorVersion };
      })
    ]
  };
}
