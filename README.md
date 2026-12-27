# pleb-vscode

VS Code, Cursor, and OpenVSX extension for the [Pleb programming language](https://github.com/pleblang/pleb).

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

- [pleb](https://github.com/pleblang/pleb) — self-hosted compiler, `pleb lsp`, and standard library
- [tree-sitter-pleb](https://github.com/pleblang/tree-sitter-pleb) — Tree-sitter grammar and editor queries
- [pleb-mcp](https://github.com/pleblang/pleb-mcp) — official MCP server and coding-agent skill
- [pleb-playground](https://github.com/pleblang/pleb-playground) — containerized interactive playground

## License

MIT — see [LICENSE](LICENSE).
