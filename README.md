# pleb-vscode

VS Code, Cursor, and OpenVSX extension for the [Pleb programming language](https://github.com/pleblang/pleb).

## Install

Download `pleb-vscode-1.0.0.vsix` from [GitHub Releases](https://github.com/pleblang/pleb-vscode/releases) and install in VS Code or Cursor:

```sh
code --install-extension pleb-vscode-1.0.0.vsix
# or for Cursor:
cursor --install-extension pleb-vscode-1.0.0.vsix
```

Ensure `pleb` is on your `PATH` (or set `"pleb.path"` in editor settings).

## Features

- TextMate syntax highlighting (`syntaxes/pleb.tmLanguage.json`) and `#` comment / bracket / folding rules (`language-configuration.json`)
- Automatic wiring to the in-binary `pleb lsp` language server (diagnostics, hover with verified law badges, go-to-definition, document symbols, formatting, quick-fix code actions for `E005`, `E038`, `E302`)
- Graceful fallback to `pleb check --format json` and `pleb fmt` when `pleb lsp` is disabled or unavailable
- **Run `pleb test`** CodeLens above every `law` and `func test_*` declaration

## Development

```sh
bun install
bun run compile
bun test
bun run package
```

## Ecosystem

- [pleblang.org](https://pleblang.org) — official documentation, `/pkg/` portal, and `/llms.txt`
- [play.pleblang.org](https://play.pleblang.org) — interactive browser playground
- [pleb](https://github.com/pleblang/pleb) — self-hosted compiler, `pleb lsp`, and standard library
- [pleb-examples](https://github.com/pleblang/pleb-examples) — 6 runnable example tracks with Lean `4.34.0` replay CI
- [tree-sitter-pleb](https://github.com/pleblang/tree-sitter-pleb) — Tree-sitter grammar and editor queries
- [pleb-mcp](https://github.com/pleblang/pleb-mcp) — official MCP server and coding-agent skill

## License

MIT — see [LICENSE](LICENSE).
