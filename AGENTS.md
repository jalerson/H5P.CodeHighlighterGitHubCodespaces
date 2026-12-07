# AGENTS.md

Guia para agentes de IA que trabalham neste repositório.

## O que é

Uma **biblioteca H5P** (`H5P.CodeHighlighterGitHubCodespaces`) que envolve o `H5P.CodeHighlighter 1.0`
(subconteúdo via campo `library`) e acrescenta um botão "Open in GitHub Codespaces" (`https://codespaces.new/...`)
e, opcionalmente, o comando para executar o exemplo. O repositório também é um template do GitHub
Codespaces com um player H5P de desenvolvimento e exemplos de código.

## Estrutura

```
library.json, semantics.json, icon.svg      ← a biblioteca H5P fica na RAIZ do repositório
h5p-code-highlighter-github-codespaces.js   ← componente (IIFE em H5P.CodeHighlighterGitHubCodespaces)
h5p-code-highlighter-github-codespaces.css
language/.en.json, language/pt-br.json      ← traduções de semantics.json
dev/server.mjs, dev/public/                 ← player de desenvolvimento (h5p-standalone)
examples/examples.json + examples/<linguagem>/
scripts/lib.mjs                             ← helpers compartilhados (servidor, pack, testes)
scripts/fetch-libraries.mjs                 ← baixa dependências H5P para .h5p-libraries/
scripts/dependencies.json                   ← dependências fixadas por commit
scripts/pack.mjs, scripts/zip.mjs           ← gera dist/*.h5p (sem dependências npm)
test/*.test.mjs                             ← node:test
.devcontainer/devcontainer.json             ← Python 3.12 + Node 24 + Java 21
.github/workflows/ci.yml                    ← testes, execução dos exemplos, pack e release em tags v*
```

Só entram no pacote/biblioteca os arquivos devolvidos por `ownLibraryFiles()` em `scripts/lib.mjs`
(`library.json`, `semantics.json`, `icon.svg`, `language/*.json` e os `preloadedJs`/`preloadedCss`).
Arquivos novos da biblioteca precisam constar em `library.json` ou nessa função.

## Comandos

```bash
npm install          # instala h5p-standalone (única dependência)
npm run setup        # baixa H5P.CodeHighlighter, CodeMirror e H5PEditor.CodeEditor
npm run dev          # player em http://127.0.0.1:8080 (PORT/HOST configuráveis); recarga automática
npm test             # obrigatório antes de concluir qualquer mudança
npm run pack         # dist/H5P.CodeHighlighterGitHubCodespaces-<versão>.h5p
```

Node.js ≥ 22.2 (usa `zlib.crc32`). Sem bundler, sem transpilação: o JS da biblioteca roda direto no navegador.

## Convenções

- **Idioma:** código, identificadores, `semantics.json` e `.en.json` em inglês. README, exemplos,
  mensagens de scripts e textos do player em português (pt-BR).
- **JS da biblioteca:** ES2015+ sem módulos (IIFE recebendo `H5P.jQuery` e `H5P.EventDispatcher`),
  `'use strict'`, classes CSS com prefixo `h5p-chgc-`. Não usar dependências externas além das do H5P core.
- **Semantics:** ao adicionar/remover/reordenar campos em `semantics.json`, atualize
  `language/.en.json` e `language/pt-br.json` com a mesma estrutura (há teste para isso) e os
  `DEFAULTS` no JS.
- **Versionamento H5P:** mudanças compatíveis → `patchVersion`; novos campos → `minorVersion`
  (o nome da pasta `Machine.Name-major.minor` muda; o player e o pack já derivam isso de `library.json`).
  Mantenha `package.json#version` igual a `major.minor.patch`.
- **Código no `content.json`:** o texto do CodeHighlighter deve estar codificado com `encodeH5PText`
  (equivalente ao `htmlspecialchars` com *double encode*), pois o CodeHighlighter chama
  `CodeMirror.H5P.decode`.
- **Exemplos:** um arquivo por exemplo em `examples/<linguagem>/`, registrado em `examples/examples.json`
  com `id`, `title`, `file`, `language` (valor aceito pelo `semantics.json` do H5P.CodeHighlighter),
  `command` e, opcionalmente, `highlightLines`, `maxHeight`, `tabSize`, `position`, `devcontainerPath`.
  Exemplos devem rodar sem dependências extras; o CI executa Python, JavaScript e Java.
  Ao adicionar um exemplo executável, acrescente-o ao passo "Executar exemplos" do CI.

## Pontos de atenção

- O link do Codespaces deve continuar com `target="_blank"`: o Codespaces não carrega em iframe.
- O badge vem de `https://github.com/codespaces/badge.svg`; se falhar, o JS troca por um botão de texto.
- O repositório do botão nos exemplos vem de `H5P_CODESPACES_REPOSITORY` → `GITHUB_REPOSITORY`
  (definida dentro de codespaces) → `examples.json#repository`.
- `H5PStandalone` deixa de existir como global depois que o primeiro player carrega; por isso
  `dev/public/player.js` guarda a referência antes.
- Não edite `.h5p-libraries/` (gerado e ignorado pelo git). Para atualizar uma dependência, mude o
  `ref` em `scripts/dependencies.json` e rode `npm run setup -- --force`.
- O pack exclui dotfiles (exceto `language/.en.json`, que é da própria biblioteca) e arquivos com
  extensões fora da whitelist padrão do H5P (ex.: `LICENSE`).

## Verificação visual

Para conferir a renderização sem abrir um navegador manualmente: `npm run dev` e capture a página com
Playwright/Chrome headless. Use `waitUntil: 'load'` (o endpoint `/events` de recarga mantém uma conexão
aberta, então `networkidle` nunca ocorre). O conteúdo H5P fica dentro de iframes: inspecione
`page.frames()` para checar `.h5p-chgc-button` e `.CodeMirror`.
