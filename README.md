# H5P Code Highlighter + GitHub Codespaces

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/jalerson/H5P.CodeHighlighterGitHubCodespaces?quickstart=1)

Tipo de conteúdo H5P (`H5P.CodeHighlighterGitHubCodespaces`) que envolve o
[H5P.CodeHighlighter](https://github.com/DegrangeM/H5P.CodeHighlighter) e acrescenta, ao código com
*syntax highlighting*, um botão **Open in GitHub Codespaces** e o comando para executar o exemplo.

![Player de desenvolvimento exibindo o exemplo HTML](docs/player.png)

Este repositório também é um **template do GitHub Codespaces**: o botão acima abre um ambiente pronto,
com Node.js 24, Python 3.12 e Java 21, que já sobe o player H5P de desenvolvimento.

---

## Como funciona

O componente tem três grupos de campos (veja [`semantics.json`](semantics.json)):

| Campo | Descrição |
|---|---|
| **Código** | Um subconteúdo `H5P.CodeHighlighter 1.0` completo (linguagem, código, destaque de linhas, altura máxima…). |
| **GitHub Codespaces** | Repositório (`dono/nome`), branch, caminho do `devcontainer.json`, `quickstart`, comando de execução e posição do botão. |
| **Textos da interface** | Rótulos do botão e do comando (traduzíveis; há tradução `pt-br`). |

O botão aponta para `https://codespaces.new/<dono>/<repo>[/tree/<branch>]?quickstart=1[&devcontainer_path=…]`
e sempre abre em nova aba, já que o Codespaces não pode ser carregado dentro do iframe do H5P.

> **Dica:** para abrir o arquivo de um exemplo específico, crie um `devcontainer.json` por exemplo
> (ex.: `.devcontainer/python/devcontainer.json`) com `"customizations": { "codespaces": { "openFiles": ["…"] } }`
> e informe esse caminho no campo **Caminho da configuração do dev container**. Cada configuração
> diferente gera um codespace diferente para o estudante.

---

## Testar no navegador

### No GitHub Codespaces

1. Clique no botão **Open in GitHub Codespaces** acima.
2. Aguarde a criação do ambiente (`npm ci && npm run setup`).
3. O player abre automaticamente na porta **8080** (aba *Ports* → *Player H5P*).

Dentro de um codespace, o botão dos exemplos aponta para o repositório do próprio codespace
(variável `GITHUB_REPOSITORY`). Assim, repositórios criados a partir deste template apontam para si mesmos.

### Localmente

Requer Node.js ≥ 22.2.

```bash
git clone https://github.com/jalerson/H5P.CodeHighlighterGitHubCodespaces.git
cd H5P.CodeHighlighterGitHubCodespaces
npm install
npm run setup   # baixa H5P.CodeHighlighter, CodeMirror e H5PEditor.CodeEditor em .h5p-libraries/
npm run dev     # http://127.0.0.1:8080  (use PORT=xxxx para outra porta)
```

O player usa o [h5p-standalone](https://github.com/tunapanda/h5p-standalone), monta o conteúdo de cada
exemplo em tempo real a partir de [`examples/examples.json`](examples/examples.json) e recarrega a página
quando arquivos do componente ou dos exemplos mudam. Use `#todos` na URL para ver todos os exemplos juntos.

---

## Exemplos

| Exemplo | Arquivo | Comando de execução |
|---|---|---|
| Python | [`examples/python/contador_palavras.py`](examples/python/contador_palavras.py) | `python examples/python/contador_palavras.py` |
| HTML | [`examples/html/index.html`](examples/html/index.html) | `python -m http.server 8000 --directory examples` → abra `/html/` |
| CSS | [`examples/css/style.css`](examples/css/style.css) | (usado pelo exemplo HTML) |
| JavaScript | [`examples/javascript/requisicoes.js`](examples/javascript/requisicoes.js) | `node examples/javascript/requisicoes.js` |
| Java | [`examples/java/Main.java`](examples/java/Main.java) | `java examples/java/Main.java` |

Para adicionar um exemplo, crie o arquivo em `examples/` e registre-o em `examples/examples.json`
(`language` deve ser um valor aceito pelo H5P.CodeHighlighter, ex.: `Python`, `Java`, `C++`).

---

## Instalar no Moodle (ou outra plataforma H5P)

```bash
npm run pack                      # gera dist/H5P.CodeHighlighterGitHubCodespaces-<versão>.h5p
npm run pack -- --example=java    # usa outro exemplo como conteúdo do pacote
```

Envie o `.h5p` ao banco de conteúdo do Moodle (ou em *Administração do site → H5P → Gerenciar tipos
de conteúdo H5P*). O pacote inclui o componente e suas dependências (`H5P.CodeHighlighter`,
`CodeMirror` e `H5PEditor.CodeEditor`), que são instaladas automaticamente. Cada tag `v*` publica o
pacote como *release* pelo GitHub Actions.

---

## Scripts

| Comando | O que faz |
|---|---|
| `npm run setup` | Baixa as bibliotecas H5P fixadas em [`scripts/dependencies.json`](scripts/dependencies.json). |
| `npm run dev` | Sobe o player de desenvolvimento com recarga automática. |
| `npm test` | Testes (`node:test`) da URL do Codespaces, do conteúdo gerado, das traduções e do ZIP. |
| `npm run pack` | Gera o pacote `.h5p` instalável em `dist/`. |

---

## Créditos e licença

MIT © Jalerson Lima. Baseado no [H5P.CodeHighlighter](https://github.com/DegrangeM/H5P.CodeHighlighter)
e no [H5P-CodeMirror](https://github.com/DegrangeM/H5P-CodeMirror), de Mathieu Degrange (MIT).
